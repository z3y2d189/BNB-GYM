<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MemberNutritionProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class NutritionProfileController extends Controller
{
    public function show(Request $request)
    {
        return response()->json([
            'user' => $request->user()->only(['id', 'name', 'email', 'phone', 'height', 'weight']),
            'nutrition_profile' => $request->user()->nutritionProfile,
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'height' => ['sometimes', 'required', 'numeric', 'min:50', 'max:300'],
            'weight' => ['sometimes', 'required', 'numeric', 'min:20', 'max:500'],
            'age' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:120'],
            'gender' => ['sometimes', 'nullable', Rule::in(['m', 'f'])],
            'goal_type' => ['sometimes', 'nullable', Rule::in(['lose', 'keep', 'gain'])],
            'activity_level' => ['sometimes', 'nullable', 'integer', 'between:0,4'],
            'meals_per_day' => ['sometimes', 'nullable', Rule::in([3, 4, 5, 6])],
            'goal' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'health_conditions' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'activity_notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'favorite_foods' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'disliked_foods' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ]);

        if ($data === []) {
            throw ValidationException::withMessages([
                'nutrition_profile' => ['Provide at least one nutrition profile field to update.'],
            ]);
        }

        $user = $request->user();
        $userData = Arr::only($data, ['name', 'height', 'weight']);
        $profileData = Arr::except($data, ['name', 'height', 'weight']);

        $profile = DB::transaction(function () use ($user, $userData, $profileData): ?MemberNutritionProfile {
            if ($userData !== []) {
                $user->update($userData);
            }

            if ($profileData === []) {
                return $user->nutritionProfile;
            }

            $profile = $user->nutritionProfile()->firstOrNew();
            $profile->fill($profileData);
            $profile->save();

            return $profile->fresh();
        });

        return response()->json([
            'user' => $user->fresh()->only(['id', 'name', 'email', 'phone', 'height', 'weight']),
            'nutrition_profile' => $profile,
        ]);
    }
}
