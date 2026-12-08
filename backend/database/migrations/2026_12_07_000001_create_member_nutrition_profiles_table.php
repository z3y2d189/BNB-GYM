<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('member_nutrition_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('age')->nullable();
            $table->string('gender', 1)->nullable();
            $table->string('goal_type', 10)->nullable();
            $table->unsignedTinyInteger('activity_level')->nullable();
            $table->unsignedTinyInteger('meals_per_day')->nullable();
            $table->text('goal')->nullable();
            $table->text('health_conditions')->nullable();
            $table->text('activity_notes')->nullable();
            $table->text('favorite_foods')->nullable();
            $table->text('disliked_foods')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_nutrition_profiles');
    }
};
