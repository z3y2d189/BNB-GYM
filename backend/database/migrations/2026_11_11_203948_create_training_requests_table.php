<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('training_requests')) {
            Schema::create('training_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('member_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('trainer_id')->constrained('users')->cascadeOnDelete();
                $table->string('status')->default('pending'); // pending | accepted | rejected
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('training_requests');
    }
};
