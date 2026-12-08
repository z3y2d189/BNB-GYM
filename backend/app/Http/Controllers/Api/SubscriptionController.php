<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function index(Request $request)
    {
        $subscriptions = Subscription::with('invoice:id,invoice_number,plan_name,amount')
            ->where('user_id', $request->user()->id)
            ->latest('starts_at')
            ->get();

        $subscriptions->each(function (Subscription $subscription): void {
            $subscription->setAttribute(
                'is_scheduled',
                $subscription->status === 'active' && $subscription->starts_at->isFuture()
            );
        });

        return response()->json(['subscriptions' => $subscriptions]);
    }

    // Returns the signed-in member's own current subscription (or null).
    public function current(Request $request)
    {
        $subscription = Subscription::with('invoice:id,invoice_number,plan_key,plan_name,amount,receipt_path')
            ->where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->where('starts_at', '<=', now())
            ->where('ends_at', '>', now())
            ->withCount('attendances')
            ->orderByDesc('ends_at')
            ->first();

        $upcomingSubscription = Subscription::with('invoice:id,invoice_number,plan_key,plan_name,amount')
            ->where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->where('starts_at', '>', now())
            ->where('ends_at', '>', now())
            ->withCount('attendances')
            ->orderBy('starts_at')
            ->first();

        $daysRemaining = $subscription
            ? max(0, (int) ceil(($subscription->ends_at->timestamp - now()->timestamp) / 86400))
            : 0;

        return response()->json([
            'subscription' => $subscription,
            'upcoming_subscription' => $upcomingSubscription,
            'days_remaining' => $daysRemaining,
            'sessions_used' => $subscription?->attendances_count ?? 0,
            'sessions_remaining' => $subscription?->session_limit === null
                ? null
                : max(0, $subscription->session_limit - $subscription->attendances_count),
            'checked_in_today' => $subscription
                ? $subscription->attendances()->whereDate('check_in_date', today())->exists()
                : false,
        ]);
    }
}
