<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TrainingRequest extends Model
{
    protected $fillable = ['member_id', 'trainer_id', 'status'];

    public function member()
    {
        return $this->belongsTo(User::class, 'member_id')->withTrashed();
    }

    public function trainer()
    {
        return $this->belongsTo(User::class, 'trainer_id')->withTrashed();
    }
}
