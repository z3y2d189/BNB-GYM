<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\SubscriptionAttendance;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AttendanceController extends Controller
{
    public function members()
    {
        $subscriptions = Subscription::with('user:id,name,email,phone')
            ->withCount('attendances')
            ->where('status', 'active')
            ->where('starts_at', '<=', now())
            ->where('ends_at', '>', now())
            ->where('session_limit', '>', 0)
            ->whereHas('user', fn ($query) => $query->where('role', 'member')->where('status', 'approved'))
            ->orderByDesc('ends_at')
            ->get()
            ->unique('user_id')
            ->values()
            ->map(function (Subscription $subscription): array {
                return [
                    'user' => $subscription->user,
                    'subscription_id' => $subscription->id,
                    'session_limit' => $subscription->session_limit,
                    'sessions_used' => $subscription->attendances_count,
                    'sessions_remaining' => max(0, $subscription->session_limit - $subscription->attendances_count),
                    'checked_in_today' => $subscription->attendances()
                        ->whereDate('check_in_date', today())
                        ->exists(),
                ];
            });

        return response()->json(['members' => $subscriptions]);
    }

    public function issueQrToken()
    {
        $expiresAt = now()->addMinutes(2)->timestamp;
        $nonce = Str::random(32);
        $payload = $expiresAt.'.'.$nonce;
        $signature = hash_hmac('sha256', 'gym-check-in:'.$payload, (string) config('app.key'));
        $token = rtrim(strtr(base64_encode($payload.'.'.$signature), '+/', '-_'), '=');

        return response()->json([
            'token' => $token,
            'expires_at' => now()->setTimestamp($expiresAt)->toIso8601String(),
        ]);
    }

    public function checkInWithQr(Request $request)
    {
        $data = $request->validate(['qr_token' => ['required', 'string', 'max:512']]);

        if (! $this->isValidQrToken($data['qr_token'])) {
            return response()->json(['message' => 'This gym check-in QR code is invalid or has expired.'], 422);
        }

        return $this->recordCheckIn($request->user(), 'qr', null);
    }

    public function manualCheckIn(Request $request, User $member)
    {
        abort_unless($member->role === 'member', 404);

        return $this->recordCheckIn($member, 'admin', $request->user()->id);
    }

    private function isValidQrToken(string $token): bool
    {
        $encoded = strtr($token, '-_', '+/');
        $encoded .= str_repeat('=', (4 - strlen($encoded) % 4) % 4);
        $decoded = base64_decode($encoded, true);

        if (! is_string($decoded)) {
            return false;
        }

        $parts = explode('.', $decoded);
        if (count($parts) !== 3 || ! ctype_digit($parts[0]) || ! preg_match('/^[A-Za-z0-9]{32}$/D', $parts[1])) {
            return false;
        }

        [$expiresAt, $nonce, $signature] = $parts;
        if ((int) $expiresAt < now()->timestamp) {
            return false;
        }

        $payload = $expiresAt.'.'.$nonce;
        $expected = hash_hmac('sha256', 'gym-check-in:'.$payload, (string) config('app.key'));

        return hash_equals($expected, $signature);
    }

    private function recordCheckIn(User $member, string $method, ?int $recordedBy)
    {
        try {
            $result = DB::transaction(function () use ($member, $method, $recordedBy): array {
                $subscription = Subscription::query()
                    ->where('user_id', $member->id)
                    ->where('status', 'active')
                    ->where('starts_at', '<=', now())
                    ->where('ends_at', '>', now())
                    ->where('session_limit', '>', 0)
                    ->orderByDesc('ends_at')
                    ->lockForUpdate()
                    ->first();

                if (! $subscription) {
                    return ['error' => 'No active 15-session membership was found.', 'status' => 409];
                }

                $today = today()->toDateString();

                if ($subscription->attendances()->whereDate('check_in_date', $today)->exists()) {
                    return ['error' => 'Only one attendance can be recorded per day.', 'status' => 409];
                }

                $used = $subscription->attendances()->count();
                if ($used >= $subscription->session_limit) {
                    return ['error' => 'All sessions in this membership have been used.', 'status' => 409];
                }

                $attendance = SubscriptionAttendance::create([
                    'subscription_id' => $subscription->id,
                    'recorded_by' => $recordedBy,
                    'check_in_date' => $today,
                    'checked_in_at' => now(),
                    'method' => $method,
                ]);

                return [
                    'attendance' => $attendance,
                    'sessions_used' => $used + 1,
                    'sessions_remaining' => $subscription->session_limit - $used - 1,
                ];
            });
        } catch (UniqueConstraintViolationException $exception) {
            return response()->json(['message' => 'Only one attendance can be recorded per day.'], 409);
        }

        if (isset($result['error'])) {
            return response()->json(['message' => $result['error']], $result['status']);
        }

        return response()->json([
            'message' => 'Attendance recorded.',
            'attendance' => $result['attendance'],
            'sessions_used' => $result['sessions_used'],
            'sessions_remaining' => $result['sessions_remaining'],
        ], 201);
    }
}
