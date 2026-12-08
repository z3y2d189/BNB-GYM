<?php

namespace Tests\Feature;

use App\Models\StoreOrder;
use App\Models\StoreCategory;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_storefront_only_lists_active_products_that_are_in_stock(): void
    {
        StoreProduct::create([
            'name' => 'Protein',
            'price' => '125.50',
            'stock' => 3,
            'is_active' => true,
        ]);
        StoreProduct::create([
            'name' => 'Hidden product',
            'price' => '20.00',
            'stock' => 3,
            'is_active' => false,
        ]);
        StoreProduct::create([
            'name' => 'Out of stock',
            'price' => '30.00',
            'stock' => 0,
            'is_active' => true,
        ]);

        $this->getJson('/api/store/products')
            ->assertOk()
            ->assertJsonPath('currency', 'EGP')
            ->assertJsonCount(1, 'products')
            ->assertJsonPath('products.0.name', 'Protein');
    }

    public function test_checkout_calculates_prices_and_returns_whatsapp_message_url(): void
    {
        config()->set('services.store.whatsapp_number', '+20 12 10021752');

        $protein = StoreProduct::create([
            'name' => 'Protein',
            'price' => '125.50',
            'stock' => 5,
            'is_active' => true,
        ]);
        $shaker = StoreProduct::create([
            'name' => 'Shaker',
            'price' => '20.00',
            'stock' => 2,
            'is_active' => true,
        ]);

        $response = $this->postJson('/api/store/orders', [
            'buyer_name' => 'Test Buyer',
            'buyer_phone' => '01012345678',
            'items' => [
                ['product_id' => $protein->id, 'quantity' => 2, 'price' => 1],
                ['product_id' => $shaker->id, 'quantity' => 1],
            ],
        ])->assertCreated()
            ->assertJsonPath('order.subtotal', '271.00')
            ->assertJsonPath('order.total', '271.00')
            ->assertJsonPath('order.items.0.line_total', '251.00')
            ->assertJsonPath('order.items.1.line_total', '20.00');

        $url = $response->json('whatsapp_url');
        $this->assertStringStartsWith('https://wa.me/201210021752?text=', $url);

        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $this->assertStringContainsString('الإجمالي الكلي: 271.00 جنيه', $query['text']);
        $this->assertStringContainsString('سعر القطعة: 125.50 جنيه', $query['text']);

        $this->assertDatabaseHas('store_orders', [
            'order_number' => $response->json('order.order_number'),
            'status' => 'awaiting_whatsapp',
            'total' => '271.00',
        ]);
        $this->assertDatabaseCount('store_order_items', 2);
        $this->assertSame(5, $protein->fresh()->stock);
        $this->assertSame(2, $shaker->fresh()->stock);
    }

    public function test_checkout_rejects_unavailable_quantities_without_creating_an_order(): void
    {
        config()->set('services.store.whatsapp_number', '201210021752');
        $product = StoreProduct::create([
            'name' => 'Limited item',
            'price' => '50.00',
            'stock' => 1,
            'is_active' => true,
        ]);

        $this->postJson('/api/store/orders', [
            'buyer_name' => 'Test Buyer',
            'buyer_phone' => '01012345678',
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ])->assertUnprocessable();

        $this->assertSame(0, StoreOrder::count());
    }

    public function test_only_an_administrator_can_manage_store_products(): void
    {
        $this->getJson('/api/admin/store/products')->assertUnauthorized();

        $admin = User::create([
            'name' => 'Store Admin',
            'email' => 'store-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/store/products', [
                'name' => 'New product',
                'price' => '75.00',
                'stock' => 4,
            ])
            ->assertCreated()
            ->assertJsonPath('product.name', 'New product');

        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'store_product.created',
        ]);
    }

    public function test_administrator_can_upload_a_product_image(): void
    {
        Storage::fake('public');
        $admin = User::create([
            'name' => 'Store Image Admin',
            'email' => 'store-image-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->post('/api/admin/store/products', [
                'name' => 'Gym bottle',
                'description' => 'Reusable bottle',
                'price' => '50.00',
                'stock' => 4,
                'is_active' => true,
                'image' => UploadedFile::fake()->image('bottle.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('product.name', 'Gym bottle')
            ->assertJsonPath('product.price', '50.00');

        $imagePath = str(parse_url($response->json('product.image_url'), PHP_URL_PATH))
            ->after('/storage/')
            ->toString();

        $this->assertStringStartsWith('store/products/', $imagePath);
        Storage::disk('public')->assertExists($imagePath);
    }

    public function test_administrator_can_manage_categories_and_assign_them_to_products(): void
    {
        $this->getJson('/api/store/categories')->assertOk()->assertJsonCount(0, 'categories');
        $this->postJson('/api/admin/store/categories', ['name' => 'Supplements'])
            ->assertUnauthorized();

        $admin = User::create([
            'name' => 'Store Admin',
            'email' => 'categories-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum');

        $category = $this->postJson('/api/admin/store/categories', ['name' => 'Supplements'])
            ->assertCreated()
            ->assertJsonPath('category.name', 'Supplements')
            ->json('category');

        $this->postJson('/api/admin/store/products', [
            'name' => 'Protein',
            'category_id' => $category['id'],
            'price' => '125.50',
            'stock' => 3,
        ])->assertCreated()
            ->assertJsonPath('product.category_id', $category['id'])
            ->assertJsonPath('product.category', 'Supplements');

        $this->getJson('/api/store/categories')
            ->assertOk()
            ->assertJsonCount(1, 'categories')
            ->assertJsonPath('categories.0.name', 'Supplements');

        $this->patchJson('/api/admin/store/categories/'.$category['id'], ['is_active' => false])
            ->assertOk();

        $this->getJson('/api/store/categories')->assertJsonCount(0, 'categories');
        $this->getJson('/api/store/products')->assertJsonCount(0, 'products');

        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'action' => 'store_category.created',
        ]);
    }

    public function test_duplicate_category_names_are_rejected(): void
    {
        StoreCategory::create(['name' => 'Supplements']);

        $admin = User::create([
            'name' => 'Store Admin',
            'email' => 'duplicate-category-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/store/categories', ['name' => 'Supplements'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }
}
