<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrainingRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TrainingRequestController extends Controller
{
    // Public directory: expose only the approved trainers' names and identifiers.
    public function trainers()
    {
        $trainers = User::where('role', 'trainer')
            ->where('status', 'approved')
            ->with(['availabilities' => fn ($query) => $query
                ->orderBy('weekday')
                ->orderBy('start_time')
                ->select('id', 'trainer_id', 'weekday', 'start_time', 'end_time')])
            ->orderBy('name')
            ->get(['id', 'name', 'profile_photo_path']);

        return response()->json(['trainers' => $trainers]);
    }

    // The signed-in member's own training requests, so the dashboard can show their status
    // without re-sending a request just to find out.
    public function mine(Request $request)
    {
        $requests = TrainingRequest::with('trainer:id,name,email')
            ->where('member_id', $request->user()->id)
            ->latest()
            ->get();

        return response()->json(['requests' => $requests]);
    }

    // The signed-in member sends a request to train with a specific trainer.
    public function store(Request $request, User $trainer)
    {
        if (! $request->user()->hasCompleteProfile()) {
            throw ValidationException::withMessages([
                'profile' => ['Complete your name, phone, height, and weight before requesting training.'],
            ]);
        }

        abort_unless($trainer->role === 'trainer' && $trainer->status === 'approved', 404);

        // If a pending or already-accepted request exists, return it instead of creating a duplicate.
        $existing = TrainingRequest::where('member_id', $request->user()->id)
            ->where('trainer_id', $trainer->id)
            ->whereIn('status', ['pending', 'accepted'])
            ->first();

        if ($existing) {
            return response()->json(['training_request' => $existing]);
        }

        $trainingRequest = TrainingRequest::create([
            'member_id' => $request->user()->id,
            'trainer_id' => $trainer->id,
            'status' => 'pending',
        ]);

        return response()->json(['training_request' => $trainingRequest], 201);
    }

    public function cancel(Request $request, TrainingRequest $trainingRequest)
    {
        abort_unless($trainingRequest->member_id === $request->user()->id, 404);

        $cancelled = DB::transaction(function () use ($trainingRequest): bool {
            $lockedRequest = TrainingRequest::whereKey($trainingRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedRequest->status !== 'pending') {
                return false;
            }

            $lockedRequest->update(['status' => 'cancelled']);

            return true;
        });

        if (! $cancelled) {
            return response()->json(['message' => 'Only a pending training request can be cancelled.'], 409);
        }

        return response()->json([
            'message' => 'Training request cancelled.',
            'training_request' => $trainingRequest->fresh(),
        ]);
    }
}
