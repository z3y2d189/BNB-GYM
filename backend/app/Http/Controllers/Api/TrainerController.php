<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\TrainingRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TrainerController extends Controller
{
    // The signed-in trainer's own incoming requests.
    public function requests(Request $request)
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['pending', 'accepted', 'rejected'])],
        ]);

        $requests = TrainingRequest::with('member:id,name,email')
            ->where('trainer_id', $request->user()->id)
            ->whereIn('status', ['pending', 'accepted', 'rejected'])
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest()
            ->get();

        $requests->each(function (TrainingRequest $trainingRequest): void {
            if ($trainingRequest->status !== 'accepted') {
                $trainingRequest->unsetRelation('member');
            }
        });

        return response()->json(['requests' => $requests]);
    }

    private function changeRequestStatus(Request $request, TrainingRequest $trainingRequest, string $status, string $message)
    {
        // A trainer can only answer requests addressed to them.
        abort_unless($trainingRequest->trainer_id === $request->user()->id, 403);

        if ($trainingRequest->status !== 'pending') {
            return response()->json(['message' => 'Only a pending request can be answered.'], 409);
        }

        $trainingRequest->update(['status' => $status]);

        return response()->json(['message' => $message, 'training_request' => $trainingRequest]);
    }

    public function accept(Request $request, TrainingRequest $trainingRequest)
    {
        return $this->changeRequestStatus($request, $trainingRequest, 'accepted', 'Request accepted.');
    }

    public function reject(Request $request, TrainingRequest $trainingRequest)
    {
        return $this->changeRequestStatus($request, $trainingRequest, 'rejected', 'Request rejected.');
    }

    // Read-only: the members currently accepted by this trainer, with their current subscription status.
    public function members(Request $request)
    {
        $memberIds = TrainingRequest::where('trainer_id', $request->user()->id)
            ->where('status', 'accepted')
            ->pluck('member_id');

        $members = User::whereIn('id', $memberIds)
            ->get(['id', 'name', 'email', 'phone', 'height', 'weight', 'status']);

        $members->each(function (User $member) {
            $member->current_subscription = Subscription::where('user_id', $member->id)
                ->where('status', 'active')
                ->where('starts_at', '<=', now())
                ->where('ends_at', '>', now())
                ->orderByDesc('ends_at')
                ->first(['id', 'ends_at']);
        });

        return response()->json(['members' => $members]);
    }

    public function member(Request $request, User $member)
    {
        $accepted = TrainingRequest::where('trainer_id', $request->user()->id)
            ->where('member_id', $member->id)
            ->where('status', 'accepted')
            ->exists();

        abort_unless($accepted && $member->role === 'member', 404);

        $subscription = Subscription::where('user_id', $member->id)
            ->where('status', 'active')
            ->where('starts_at', '<=', now())
            ->where('ends_at', '>', now())
            ->orderByDesc('ends_at')
            ->first(['id', 'starts_at', 'ends_at', 'status']);

        return response()->json([
            'member' => [
                'id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
                'phone' => $member->phone,
                'height' => $member->height,
                'weight' => $member->weight,
                'status' => $member->status,
                'current_subscription' => $subscription,
            ],
        ]);
    }

    public function memberNutritionProfile(Request $request, User $member)
    {
        $accepted = TrainingRequest::where('trainer_id', $request->user()->id)
            ->where('member_id', $member->id)
            ->where('status', 'accepted')
            ->exists();

        abort_unless($accepted && $member->role === 'member', 404);

        return response()->json([
            'member' => $member->only(['id', 'name', 'email', 'phone', 'height', 'weight']),
            'nutrition_profile' => $member->nutritionProfile,
        ]);
    }
}
