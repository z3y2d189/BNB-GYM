<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrainingSessionNote extends Model
{
    protected $fillable = ['trainer_id', 'member_id', 'body'];

    public function trainer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'trainer_id')->withTrashed();
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(User::class, 'member_id')->withTrashed();
    }
}
