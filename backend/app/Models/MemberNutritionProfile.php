<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MemberNutritionProfile extends Model
{
    protected $fillable = [
        'age',
        'gender',
        'goal_type',
        'activity_level',
        'meals_per_day',
        'goal',
        'health_conditions',
        'activity_notes',
        'favorite_foods',
        'disliked_foods',
    ];

    protected function casts(): array
    {
        return [
            'age' => 'integer',
            'activity_level' => 'integer',
            'meals_per_day' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
