<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TrainingMessage extends Model
{
    protected $fillable = ['sender_id', 'recipient_id', 'body'];
}
