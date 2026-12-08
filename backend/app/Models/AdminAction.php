<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Audit log: one row for every action an administrator takes.
class AdminAction extends Model
{
    protected $fillable = ['admin_id', 'action', 'target_type', 'target_id', 'note'];

    public static function record(User $admin, string $action, Model $target, ?string $note = null): self
    {
        return static::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target_type' => $target::class,
            'target_id' => $target->getKey(),
            'note' => $note,
        ]);
    }

    public function admin()
    {
        return $this->belongsTo(User::class, 'admin_id')->withTrashed();
    }
}
