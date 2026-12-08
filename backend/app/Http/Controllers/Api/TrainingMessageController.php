<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrainingMessage;
use App\Models\TrainingRequest;
use App\Models\User;
use Illuminate\Http\Request;

class TrainingMessageController extends Controller
{
    private function authorizeConversation(Request $request, User $participant): void
    {
        $user = $request->user();
        $accepted = $user->role === 'member' && $participant->role === 'trainer'
            ? TrainingRequest::where('member_id', $user->id)
                ->where('trainer_id', $participant->id)
                ->where('status', 'accepted')
                ->exists()
            : ($user->role === 'trainer' && $participant->role === 'member'
                ? TrainingRequest::where('trainer_id', $user->id)
                    ->where('member_id', $participant->id)
                    ->where('status', 'accepted')
                    ->exists()
                : false);

        abort_unless($accepted, 404);
    }

    public function index(Request $request, User $participant)
    {
        $this->authorizeConversation($request, $participant);

        $filters = $request->validate([
            'after_id' => ['sometimes', 'integer', 'min:0'],
        ]);
        $userId = $request->user()->id;
        $query = TrainingMessage::where(function ($messages) use ($userId, $participant): void {
            $messages->where(function ($direction) use ($userId, $participant): void {
                $direction->where('sender_id', $userId)->where('recipient_id', $participant->id);
            })->orWhere(function ($direction) use ($userId, $participant): void {
                $direction->where('sender_id', $participant->id)->where('recipient_id', $userId);
            });
        });

        if (isset($filters['after_id'])) {
            $query->where('id', '>', $filters['after_id']);
        } else {
            $query->orderByDesc('id')->limit(100);
        }

        $messages = isset($filters['after_id'])
            ? $query->orderBy('id')->limit(100)->get()
            : $query->get()->reverse()->values();

        return response()->json([
            'messages' => $messages->map(fn (TrainingMessage $message): array => $this->serializeMessage($message, $userId)),
        ]);
    }

    public function store(Request $request, User $participant)
    {
        $this->authorizeConversation($request, $participant);

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $message = TrainingMessage::create([
            'sender_id' => $request->user()->id,
            'recipient_id' => $participant->id,
            'body' => trim($data['body']),
        ]);

        return response()->json([
            'message' => $this->serializeMessage($message, $request->user()->id),
        ], 201);
    }

    private function serializeMessage(TrainingMessage $message, int $userId): array
    {
        return [
            'id' => $message->id,
            'body' => $message->body,
            'created_at' => $message->created_at,
            'is_mine' => $message->sender_id === $userId,
        ];
    }
}
