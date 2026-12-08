<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:30'],
            'height' => ['required', 'numeric', 'min:50', 'max:300'],
            'weight' => ['required', 'numeric', 'min:20', 'max:500'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => Str::lower($data['email']),
            'phone' => $data['phone'],
            'height' => $data['height'],
            'weight' => $data['weight'],
            'password' => Hash::make($data['password']),
            'role' => 'member',
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Registration submitted. Waiting for admin approval.',
            'user' => $user,
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', Str::lower($data['email']))->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['Invalid credentials.']]);
        }

        // The "status" value tells the frontend which account screen to show.
        if ($user->status !== 'approved') {
            return response()->json([
                'message' => match ($user->status) {
                    'pending' => 'Your account is waiting for admin approval.',
                    'rejected' => 'Your registration was rejected.',
                    'suspended' => 'Your account is suspended.',
                    default => 'Your account is not active.',
                },
                'status' => $user->status,
            ], 403);
        }

        // The token expires after 7 days.
        $token = $user->createToken('bnb-gym-web', ['*'], now()->addDays(7))->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function forgotPassword(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
        ]);

        $status = Password::sendResetLink([
            'email' => Str::lower($data['email']),
        ]);

        if ($status === Password::RESET_THROTTLED) {
            return response()->json([
                'message' => 'Please wait before requesting another password reset.',
            ], 429);
        }

        return response()->json([
            'message' => 'If an account exists for this email, a reset link has been sent.',
        ]);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:190'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $status = Password::reset(
            [
                'email' => Str::lower($data['email']),
                'token' => $data['token'],
                'password' => $data['password'],
            ],
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();
                $user->tokens()->delete();
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'This password reset link is invalid or has expired.',
            ], 422);
        }

        return response()->json(['message' => 'Password reset successfully.']);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $request->user()]);
    }

    public function updateProfile(Request $request)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'height' => ['sometimes', 'required', 'numeric', 'min:50', 'max:300'],
            'weight' => ['sometimes', 'required', 'numeric', 'min:20', 'max:500'],
            'profile_photo' => ['sometimes', 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($data === []) {
            throw ValidationException::withMessages([
                'profile' => ['Provide at least one profile field to update.'],
            ]);
        }

        $user = $request->user();
        $photo = $data['profile_photo'] ?? null;
        $oldPhotoPath = null;
        unset($data['profile_photo']);

        if ($photo) {
            $temporaryPath = $photo->getPathname();
            if (! $photo->isValid()
                || ! is_string($temporaryPath)
                || $temporaryPath === ''
                || ! is_readable($temporaryPath)) {
                throw ValidationException::withMessages([
                    'profile_photo' => ['The uploaded image could not be read. Please choose it again and retry.'],
                ]);
            }

            $extension = $photo->guessExtension();
            if (! in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                throw ValidationException::withMessages([
                    'profile_photo' => ['The uploaded image format is not supported.'],
                ]);
            }

            $newPhotoPath = Storage::disk('public')->putFileAs(
                'trainers',
                $temporaryPath,
                Str::random(40).'.'.$extension,
                ['visibility' => 'public']
            );
            if (! $newPhotoPath) {
                throw new \RuntimeException('Could not store the profile photo.');
            }

            $oldPhotoPath = $user->profile_photo_path;
            $user->forceFill(['profile_photo_path' => $newPhotoPath]);
        }

        $user->fill($data);
        $user->save();
        $user = $user->fresh();

        if ($photo
            && $oldPhotoPath
            && Storage::disk('public')->exists($oldPhotoPath)
            && ! Storage::disk('public')->delete($oldPhotoPath)) {
            throw new \RuntimeException('Could not replace the previous profile photo.');
        }

        return response()->json(['user' => $user]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    public function deleteAccount(Request $request)
    {
        $user = $request->user();
        abort_if($user->role === 'admin', 403, 'Administrators cannot delete their own account.');
        DB::transaction(fn () => $user->anonymizeAndDelete());

        return response()->json(['message' => 'Account deleted successfully.']);
    }
}
