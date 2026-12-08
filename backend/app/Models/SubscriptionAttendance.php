<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionAttendance extends Model
{
    protected $fillable = [
        'subscription_id',
        'recorded_by',
        'check_in_date',
        'checked_in_at',
        'method',
    ];

    protected function casts(): array
    {
        return [
            'check_in_date' => 'date',
            'checked_in_at' => 'datetime',
        ];
    }

    public function subscription()
    {
        return $this->belongsTo(Subscription::class);
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
