<?php

namespace Tests\Feature;

use App\Models\StoreOrder;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StoreOrderLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_confirming_an_order_deducts_stock_once_and_can_be_fulfilled(): void
    {
        $admin = $this->admin();
        $product = $this->product(stock: 5);
        $order = $this->orderWithProduct($product, quantity: 2);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'confirmed'])
            ->assertOk()
            ->assertJsonPath('order.status', 'confirmed');

        $this->assertSame(3, $product->fresh()->stock);
        $this->assertNotNull($order->fresh()->stock_deducted_at);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'confirmed'])
            ->assertOk();
        $this->assertSame(3, $product->fresh()->stock);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'fulfilled'])
            ->assertOk()
            ->assertJsonPath('order.status', 'fulfilled');
        $this->assertSame(3, $product->fresh()->stock);
    }

    public function test_cancelling_confirmed_order_restores_stock_once(): void
    {
        $admin = $this->admin();
        $product = $this->product(stock: 5);
        $order = $this->orderWithProduct($product, quantity: 2);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'confirmed'])
            ->assertOk();
        $this->assertSame(3, $product->fresh()->stock);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'cancelled'])
            ->assertOk()
            ->assertJsonPath('order.status', 'cancelled');

        $this->assertSame(5, $product->fresh()->stock);
        $this->assertNull($order->fresh()->stock_deducted_at);
    }

    public function test_confirmation_fails_without_enough_stock_and_leaves_order_unchanged(): void
    {
        $admin = $this->admin();
        $product = $this->product(stock: 1);
        $order = $this->orderWithProduct($product, quantity: 2);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'confirmed'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->assertSame(1, $product->fresh()->stock);
        $this->assertSame('awaiting_whatsapp', $order->fresh()->status);
        $this->assertNull($order->fresh()->stock_deducted_at);
    }

    public function test_order_status_transitions_are_restricted_and_cancel_unconfirmed_order_without_stock_change(): void
    {
        $admin = $this->admin();
        $product = $this->product(stock: 5);
        $order = $this->orderWithProduct($product, quantity: 2);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'fulfilled'])
            ->assertStatus(409);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/store/orders/'.$order->id.'/status', ['status' => 'cancelled'])
            ->assertOk();

        $this->assertSame(5, $product->fresh()->stock);
        $this->assertSame('cancelled', $order->fresh()->status);
    }

    private function admin(): User
    {
        return User::create([
            'name' => 'Store Admin',
            'email' => 'store-order-admin@example.com',
            'password' => 'password-123',
            'role' => 'admin',
            'status' => 'approved',
        ]);
    }

    private function product(int $stock): StoreProduct
    {
        return StoreProduct::create([
            'name' => 'Protein',
            'price' => '50.00',
            'stock' => $stock,
            'is_active' => true,
        ]);
    }

    private function orderWithProduct(StoreProduct $product, int $quantity): StoreOrder
    {
        $order = StoreOrder::create([
            'order_number' => 'TEST-'.uniqid(),
            'buyer_name' => 'Test Buyer',
            'buyer_phone' => '01012345678',
            'subtotal' => 50 * $quantity,
            'total' => 50 * $quantity,
            'status' => 'awaiting_whatsapp',
        ]);

        $order->items()->create([
            'store_product_id' => $product->id,
            'product_name' => $product->name,
            'quantity' => $quantity,
            'unit_price' => '50.00',
            'line_total' => 50 * $quantity,
        ]);

        return $order;
    }
}
