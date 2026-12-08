<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('store_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80)->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('store_products', function (Blueprint $table) {
            $table->foreignId('category_id')
                ->nullable()
                ->after('description')
                ->constrained('store_categories')
                ->nullOnDelete();
        });

        $categoryNames = DB::table('store_products')
            ->whereNotNull('category')
            ->where('category', '<>', '')
            ->distinct()
            ->pluck('category');

        foreach ($categoryNames as $name) {
            $categoryId = DB::table('store_categories')->insertGetId([
                'name' => $name,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('store_products')
                ->where('category', $name)
                ->update(['category_id' => $categoryId]);
        }

        Schema::table('store_products', function (Blueprint $table) {
            $table->dropIndex('store_products_category_index');
            $table->dropColumn('category');
        });
    }

    public function down(): void
    {
        Schema::table('store_products', function (Blueprint $table) {
            $table->string('category', 80)->nullable();
        });

        $products = DB::table('store_products')
            ->join('store_categories', 'store_products.category_id', '=', 'store_categories.id')
            ->select('store_products.id', 'store_categories.name')
            ->get();

        foreach ($products as $product) {
            DB::table('store_products')
                ->where('id', $product->id)
                ->update(['category' => $product->name]);
        }

        Schema::table('store_products', function (Blueprint $table) {
            $table->dropConstrainedForeignId('category_id');
            $table->index('category');
        });

        Schema::dropIfExists('store_categories');
    }
};
