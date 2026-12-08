<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('invoices') && ! Schema::hasColumn('invoices', 'session_limit')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->unsignedSmallInteger('session_limit')->nullable()->after('duration_days');
            });
        }

        if (Schema::hasTable('subscriptions') && ! Schema::hasColumn('subscriptions', 'session_limit')) {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->unsignedSmallInteger('session_limit')->nullable()->after('ends_at');
            });
        }

        if (! Schema::hasTable('subscription_attendances')) {
            Schema::create('subscription_attendances', function (Blueprint $table) {
                $table->id();
                $table->foreignId('subscription_id')->constrained()->cascadeOnDelete();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->date('check_in_date');
                $table->timestamp('checked_in_at');
                $table->string('method', 16);
                $table->timestamps();
                $table->unique(['subscription_id', 'check_in_date']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('subscription_attendances');

        if (Schema::hasTable('subscriptions') && Schema::hasColumn('subscriptions', 'session_limit')) {
            Schema::table('subscriptions', function (Blueprint $table) {
                $table->dropColumn('session_limit');
            });
        }

        if (Schema::hasTable('invoices') && Schema::hasColumn('invoices', 'session_limit')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->dropColumn('session_limit');
            });
        }
    }
};
