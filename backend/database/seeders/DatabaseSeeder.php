<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('BNB_ADMIN_EMAIL');
        $password = env('BNB_ADMIN_PASSWORD');

        if (!$email || !$password || strlen($password) < 12) {
            throw new RuntimeException('Set BNB_ADMIN_EMAIL and BNB_ADMIN_PASSWORD (at least 12 characters) in .env before seeding.');
        }

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => env('BNB_ADMIN_NAME', 'BNB GYM Admin'),
                'password' => Hash::make($password),
                'role' => 'admin',
                'status' => 'approved',
            ]
        );
    }
}
