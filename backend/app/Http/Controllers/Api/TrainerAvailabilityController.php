<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrainerAvailability;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TrainerAvailabilityController extends Controller
{
    public function public(User $trainer)
    {
        abort_unless($trainer->role === 'trainer' && $trainer->status === 'approved', 404);

        return response()->json([
            'availability' => TrainerAvailability::where('trainer_id', $trainer->id)
                ->orderBy('weekday')
                ->orderBy('start_time')
                ->get(['id', 'weekday', 'start_time', 'end_time']),
        ]);
    }

    public function index(Request $request)
    {
        return response()->json([
            'availability' => TrainerAvailability::where('trainer_id', $request->user()->id)
                ->orderBy('weekday')
                ->orderBy('start_time')
                ->get(['id', 'weekday', 'start_time', 'end_time']),
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'slots' => ['required', 'array', 'max:28'],
            'slots.*.weekday' => ['required', 'integer', 'between:0,6'],
            'slots.*.start_time' => ['required', 'date_format:H:i'],
            'slots.*.end_time' => ['required', 'date_format:H:i'],
        ]);

        $slots = collect($data['slots']);
        foreach ($slots as $index => $slot) {
            if ($slot['end_time'] <= $slot['start_time']) {
                throw ValidationException::withMessages([
                    "slots.{$index}.end_time" => ['The end time must be later than the start time.'],
                ]);
            }

            $overlaps = $slots->except($index)->contains(function (array $other) use ($slot): bool {
                return $other['weekday'] === $slot['weekday']
                    && $slot['start_time'] < $other['end_time']
                    && $slot['end_time'] > $other['start_time'];
            });
            if ($overlaps) {
                throw ValidationException::withMessages([
                    "slots.{$index}.start_time" => ['Availability times on the same day cannot overlap.'],
                ]);
            }
        }

        $availability = DB::transaction(function () use ($request, $slots) {
            TrainerAvailability::where('trainer_id', $request->user()->id)->delete();
            $now = now();
            $rows = $slots->map(fn (array $slot): array => [
                'trainer_id' => $request->user()->id,
                'weekday' => $slot['weekday'],
                'start_time' => $slot['start_time'],
                'end_time' => $slot['end_time'],
                'created_at' => $now,
                'updated_at' => $now,
            ])->all();

            if ($rows !== []) {
                TrainerAvailability::insert($rows);
            }

            return TrainerAvailability::where('trainer_id', $request->user()->id)
                ->orderBy('weekday')
                ->orderBy('start_time')
                ->get(['id', 'weekday', 'start_time', 'end_time']);
        });

        return response()->json(['availability' => $availability]);
    }
}
