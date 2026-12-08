<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrainingRequest;
use App\Models\TrainingSessionNote;
use App\Models\User;
use Illuminate\Http\Request;

class TrainingSessionNoteController extends Controller
{
    public function memberIndex(Request $request)
    {
        abort_unless($request->user()->role === 'member', 403);

        $notes = TrainingSessionNote::with('trainer:id,name')
            ->where('member_id', $request->user()->id)
            ->whereHas('trainer', fn ($query) => $query->where('role', 'trainer'))
            ->latest('id')
            ->limit(100)
            ->get();

        return response()->json(['notes' => $notes]);
    }

    public function trainerIndex(Request $request, User $member)
    {
        $this->authorizeAcceptedPair($request, $member);

        return response()->json([
            'notes' => TrainingSessionNote::where('trainer_id', $request->user()->id)
                ->where('member_id', $member->id)
                ->latest('id')
                ->limit(100)
                ->get(),
        ]);
    }

    public function store(Request $request, User $member)
    {
        $this->authorizeAcceptedPair($request, $member);
        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $body = trim($data['body']);
        if ($body === '') {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'body' => ['A note cannot be empty.'],
            ]);
        }

        $note = TrainingSessionNote::create([
            'trainer_id' => $request->user()->id,
            'member_id' => $member->id,
            'body' => $body,
        ]);

        return response()->json(['note' => $note], 201);
    }

    private function authorizeAcceptedPair(Request $request, User $member): void
    {
        $accepted = $member->role === 'member' && TrainingRequest::where('trainer_id', $request->user()->id)
            ->where('member_id', $member->id)
            ->where('status', 'accepted')
            ->exists();

        abort_unless($accepted, 404);
    }
}
