<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Support\Facades\Storage;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'name', 'email', 'phone', 'height', 'weight', 'password', 'role', 'status',
    ];

    protected $appends = ['profile_photo_url'];

    protected $hidden = ['password', 'remember_token', 'profile_photo_path'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'height' => 'decimal:2',
            'weight' => 'decimal:2',
            'password' => 'hashed',
        ];
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }

    public function subscriptions()
    {
        return $this->hasMany(Subscription::class);
    }

    public function availabilities(): HasMany
    {
        return $this->hasMany(TrainerAvailability::class, 'trainer_id');
    }

    public function nutritionProfile(): HasOne
    {
        return $this->hasOne(MemberNutritionProfile::class);
    }

    public function hasCompleteProfile(): bool
    {
        return filled($this->name)
            && filled($this->phone)
            && filled($this->height)
            && filled($this->weight);
    }

    public function getProfilePhotoUrlAttribute(): ?string
    {
        return $this->profile_photo_path
            ? Storage::disk('public')->url($this->profile_photo_path)
            : null;
    }

    public function anonymizeAndDelete(): void
    {
        $photoPath = $this->profile_photo_path;
        $this->forceFill([
            'name' => 'Deleted account',
            'email' => 'deleted+'.$this->getKey().'+'.Str::lower(Str::random(16)).'@deleted.invalid',
            'phone' => null,
            'height' => null,
            'weight' => null,
            'profile_photo_path' => null,
            'password' => Str::random(64),
            'remember_token' => Str::random(60),
        ])->save();

        $this->tokens()->delete();
        $this->delete();

        if ($photoPath
            && Storage::disk('public')->exists($photoPath)
            && ! Storage::disk('public')->delete($photoPath)) {
            throw new \RuntimeException('Could not delete the account profile photo.');
        }
    }
}
