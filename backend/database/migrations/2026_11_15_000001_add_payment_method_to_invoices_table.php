<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Records how the member paid (Vodafone Cash or InstaPay) so the administrator knows where to check the transfer.
return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasColumn('invoices', 'payment_method')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->string('payment_method', 20)->nullable()->after('status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('invoices', 'payment_method')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->dropColumn('payment_method');
            });
        }
    }
};
