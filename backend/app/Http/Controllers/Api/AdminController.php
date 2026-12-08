<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function users(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['pending', 'approved', 'rejected', 'suspended'])],
            'role' => ['nullable', Rule::in(['member', 'trainer'])],
        ]);

        $users = User::where('role', $filters['role'] ?? 'member')
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->get();

        return response()->json(['users' => $users]);
    }

    public function changeRole(Request $request, User $user)
    {
        $data = $request->validate([
            'role' => ['required', Rule::in(['member', 'trainer'])],
        ]);

        abort_if($user->role === 'admin', 404);
        abort_if($user->id === $request->user()->id, 409);

        $user->update([
            'role' => $data['role'],
            'status' => 'approved',
        ]);
        $user->tokens()->delete();

        AdminAction::record(
            $request->user(),
            'user.role.changed',
            $user,
            'Role changed to '.$data['role']
        );

        return response()->json([
            'message' => 'User role updated.',
            'user' => $user,
        ]);
    }

    public function deleteUser(Request $request, User $user)
    {
        abort_if($user->role === 'admin', 404);
        abort_if($user->id === $request->user()->id, 409);

        DB::transaction(function () use ($request, $user): void {
            AdminAction::record($request->user(), 'user.deleted', $user);
            $user->anonymizeAndDelete();
        });

        return response()->json(['message' => 'User deleted.']);
    }

    // Changes a member's account status and records the action in the audit log.
    private function changeUserStatus(Request $request, User $user, string $status, string $action, string $message)
    {
        abort_unless(in_array($user->role, ['member', 'trainer'], true), 404);

        $user->update(['status' => $status]);

        // A member who is no longer approved loses every active sign-in at once.
        if ($status !== 'approved') {
            $user->tokens()->delete();
        }

        AdminAction::record($request->user(), $action, $user);

        return response()->json(['message' => $message, 'user' => $user]);
    }

    public function approveUser(Request $request, User $user)
    {
        return $this->changeUserStatus($request, $user, 'approved', 'user.approved', 'User approved.');
    }

    public function rejectUser(Request $request, User $user)
    {
        return $this->changeUserStatus($request, $user, 'rejected', 'user.rejected', 'User rejected.');
    }

    public function suspendUser(Request $request, User $user)
    {
        return $this->changeUserStatus($request, $user, 'suspended', 'user.suspended', 'User suspended.');
    }

    public function reactivateUser(Request $request, User $user)
    {
        return $this->changeUserStatus($request, $user, 'approved', 'user.reactivated', 'User reactivated.');
    }

    public function invoices(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['awaiting_payment', 'under_review', 'approved', 'rejected'])],
        ]);

        $invoices = Invoice::with('user:id,name,email')
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->get();

        return response()->json(['invoices' => $invoices]);
    }

    public function subscriptions()
    {
        $subscriptions = Subscription::with(['user:id,name,email,phone', 'invoice:id,plan_key,plan_name,amount'])
            ->where('status', 'active')
            ->where('ends_at', '>', now())
            ->whereHas('user', fn ($query) => $query->where('role', 'member'))
            ->withCount('attendances')
            ->orderBy('starts_at')
            ->get();

        $subscriptions->each(function (Subscription $subscription): void {
            $subscription->setAttribute('is_scheduled', $subscription->starts_at->isFuture());
        });

        return response()->json(['subscriptions' => $subscriptions]);
    }

    public function terminateSubscription(Request $request, Subscription $subscription)
    {
        $terminated = DB::transaction(function () use ($request, $subscription): bool {
            $locked = Subscription::whereKey($subscription->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== 'active'
                || $locked->starts_at->isFuture()
                || ! $locked->ends_at->isFuture()) {
                return false;
            }

            $terminatedAt = now();
            $locked->update([
                'status' => 'cancelled',
                'ends_at' => $terminatedAt,
            ]);

            $nextStartsAt = $terminatedAt->copy();
            $queuedSubscriptions = Subscription::with('invoice:id,duration_days')
                ->where('user_id', $locked->user_id)
                ->where('status', 'active')
                ->where('starts_at', '>', $terminatedAt)
                ->orderBy('starts_at')
                ->lockForUpdate()
                ->get();

            foreach ($queuedSubscriptions as $queuedSubscription) {
                $nextEndsAt = $nextStartsAt->copy()->addDays($queuedSubscription->invoice->duration_days);
                $queuedSubscription->update([
                    'starts_at' => $nextStartsAt,
                    'ends_at' => $nextEndsAt,
                ]);
                $nextStartsAt = $nextEndsAt;
            }

            AdminAction::record(
                $request->user(),
                'subscription.terminated',
                $locked,
                'Subscription ended early by administrator; paid renewals were moved forward.'
            );

            return true;
        });

        if (! $terminated) {
            return response()->json(['message' => 'Only a currently active subscription can be terminated.'], 409);
        }

        return response()->json([
            'message' => 'Subscription terminated.',
            'subscription' => $subscription->fresh(),
        ]);
    }

    public function actions()
    {
        return response()->json([
            'actions' => AdminAction::with('admin:id,name')
                ->latest()
                ->paginate(25),
        ]);
    }

    public function receipt(Invoice $invoice)
    {
        abort_unless($invoice->receipt_path && Storage::disk('local')->exists($invoice->receipt_path), 404);

        return response()->file(Storage::disk('local')->path($invoice->receipt_path), [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function approveInvoice(Request $request, Invoice $invoice)
    {
        $subscription = DB::transaction(function () use ($request, $invoice) {
            // Lock the row so two administrators (or a double click) cannot approve the same invoice twice.
            $locked = Invoice::whereKey($invoice->id)->lockForUpdate()->first();

            if ($locked->status !== 'under_review' || ! $locked->receipt_path) {
                return null;
            }

            $locked->update(['status' => 'approved', 'admin_note' => null]);

            // A renewal starts when the member's current subscription ends.
            $currentEnd = Subscription::where('user_id', $locked->user_id)
                ->where('status', 'active')
                ->where('ends_at', '>', now())
                ->max('ends_at');
            $startsAt = $currentEnd ? Carbon::parse($currentEnd) : now();

            $subscription = Subscription::create([
                'user_id' => $locked->user_id,
                'invoice_id' => $locked->id,
                'starts_at' => $startsAt,
                'ends_at' => $startsAt->copy()->addDays($locked->duration_days),
                'session_limit' => $locked->session_limit,
                'status' => 'active',
            ]);

            AdminAction::record($request->user(), 'invoice.approved', $locked);

            return $subscription;
        });

        if (! $subscription) {
            return response()->json(['message' => 'Only an invoice under review that has a receipt can be approved.'], 409);
        }

        return response()->json(['message' => 'Payment approved and subscription activated.', 'subscription' => $subscription]);
    }

    public function rejectInvoice(Request $request, Invoice $invoice)
    {
        $data = $request->validate(['note' => ['required', 'string', 'max:1000']]);

        if ($invoice->status !== 'under_review') {
            return response()->json(['message' => 'Only an invoice under review can be rejected.'], 409);
        }

        $invoice->update(['status' => 'rejected', 'admin_note' => $data['note']]);

        AdminAction::record($request->user(), 'invoice.rejected', $invoice, $data['note']);

        return response()->json(['message' => 'Invoice rejected.', 'invoice' => $invoice]);
    }
}
