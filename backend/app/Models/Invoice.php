<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    protected $fillable = [
        'user_id', 'plan_key', 'plan_name', 'amount', 'duration_days', 'session_limit',
        'status', 'receipt_path', 'admin_note', 'invoice_number',
    ];

    // The storage path of the receipt is internal and is never sent to the client.
    protected $hidden = ['receipt_path'];

    protected $appends = ['has_receipt'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'session_limit' => 'integer'];
    }

    public function getHasReceiptAttribute(): bool
    {
        return ! empty($this->attributes['receipt_path']);
    }

    public function user()
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
