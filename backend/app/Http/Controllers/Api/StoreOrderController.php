<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\StoreOrder;
use App\Models\StoreProduct;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class StoreOrderController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'buyer_name' => ['required', 'string', 'max:120'],
            'buyer_phone' => ['required', 'string', 'max:30'],
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $order = DB::transaction(function () use ($data, $request) {
            $quantities = collect($data['items'])->keyBy('product_id');
            $products = StoreProduct::whereIn('id', $quantities->keys())
                ->where('is_active', true)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== $quantities->count()) {
                throw ValidationException::withMessages([
                    'items' => ['One or more selected products are unavailable.'],
                ]);
            }

            $totalCents = 0;
            $orderItems = [];

            foreach ($quantities as $productId => $item) {
                $product = $products->get($productId);
                $quantity = (int) $item['quantity'];

                if ($quantity > $product->stock) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for {$product->name}."],
                    ]);
                }

                $unitPriceCents = $this->toCents($product->price);
                $lineTotalCents = $unitPriceCents * $quantity;
                $totalCents += $lineTotalCents;

                $orderItems[] = [
                    'store_product_id' => $product->id,
                    'product_name' => $product->name,
                    'quantity' => $quantity,
                    'unit_price' => $this->fromCents($unitPriceCents),
                    'line_total' => $this->fromCents($lineTotalCents),
                ];
            }

            $order = StoreOrder::create([
                'order_number' => 'BNB-'.now()->format('ymd').'-'.Str::upper(Str::random(8)),
                'user_id' => $request->user()?->id,
                'buyer_name' => $data['buyer_name'],
                'buyer_phone' => $data['buyer_phone'],
                'note' => $data['note'] ?? null,
                'subtotal' => $this->fromCents($totalCents),
                'total' => $this->fromCents($totalCents),
                'status' => 'awaiting_whatsapp',
            ]);

            $order->items()->createMany($orderItems);

            return $order->load('items');
        });

        $whatsappNumber = preg_replace('/\D+/', '', (string) config('services.store.whatsapp_number'));
        if (! $whatsappNumber) {
            throw new \RuntimeException('STORE_WHATSAPP_NUMBER is not configured.');
        }

        $message = $this->whatsappMessage($order);
        $whatsappUrl = 'https://wa.me/'.$whatsappNumber.'?text='.rawurlencode($message);

        return response()->json([
            'message' => 'Order created. Continue in WhatsApp to send it to the store.',
            'order' => $order,
            'whatsapp_url' => $whatsappUrl,
        ], 201);
    }

    public function adminIndex()
    {
        $orders = StoreOrder::with('items')
            ->latest()
            ->paginate(25);

        return response()->json(['orders' => $orders]);
    }

    public function updateStatus(Request $request, StoreOrder $order)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['confirmed', 'fulfilled', 'cancelled'])],
        ]);

        $result = DB::transaction(function () use ($request, $order, $data): array {
            $lockedOrder = StoreOrder::with('items')
                ->whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedOrder->status === $data['status']) {
                return ['order' => $lockedOrder, 'conflict' => false];
            }

            $transitions = [
                'awaiting_whatsapp' => ['confirmed', 'cancelled'],
                'confirmed' => ['fulfilled', 'cancelled'],
                'fulfilled' => [],
                'cancelled' => [],
            ];

            if (! in_array($data['status'], $transitions[$lockedOrder->status] ?? [], true)) {
                return ['order' => $lockedOrder, 'conflict' => true];
            }

            if ($data['status'] === 'confirmed') {
                $productIds = $lockedOrder->items->pluck('store_product_id')->filter()->unique()->sort()->values();
                $products = StoreProduct::whereIn('id', $productIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                if ($products->count() !== $productIds->count() || $productIds->count() !== $lockedOrder->items->count()) {
                    throw ValidationException::withMessages([
                        'status' => ['One or more products no longer exist; this order cannot be confirmed.'],
                    ]);
                }

                foreach ($lockedOrder->items as $item) {
                    $product = $products->get($item->store_product_id);

                    if ($product->stock < $item->quantity) {
                        throw ValidationException::withMessages([
                            'status' => ["Insufficient stock for {$product->name}."],
                        ]);
                    }
                }

                foreach ($lockedOrder->items as $item) {
                    $products->get($item->store_product_id)->decrement('stock', $item->quantity);
                }

                $lockedOrder->stock_deducted_at = now();
            } elseif ($data['status'] === 'cancelled' && $lockedOrder->stock_deducted_at !== null) {
                $productIds = $lockedOrder->items->pluck('store_product_id')->filter()->unique()->sort()->values();
                $products = StoreProduct::whereIn('id', $productIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                foreach ($lockedOrder->items as $item) {
                    $product = $products->get($item->store_product_id);
                    if ($product) {
                        $product->increment('stock', $item->quantity);
                    }
                }

                $lockedOrder->stock_deducted_at = null;
            }

            $lockedOrder->status = $data['status'];
            $lockedOrder->save();
            AdminAction::record($request->user(), 'store_order.status_changed', $lockedOrder, $data['status']);

            return ['order' => $lockedOrder->load('items'), 'conflict' => false];
        });

        if ($result['conflict']) {
            return response()->json([
                'message' => 'This order cannot transition from '.$result['order']->status.' to '.$data['status'].'.',
                'order' => $result['order'],
            ], 409);
        }

        return response()->json([
            'message' => 'Order status updated.',
            'order' => $result['order'],
        ]);
    }

    private function whatsappMessage(StoreOrder $order): string
    {
        $lines = [
            'طلب جديد من متجر BNB GYM',
            'رقم الطلب: '.$order->order_number,
            'الاسم: '.$order->buyer_name,
            'رقم العميل: '.$order->buyer_phone,
            '',
            'المنتجات:',
        ];

        foreach ($order->items as $item) {
            $lines[] = '- '.$item->product_name
                .' | العدد: '.$item->quantity
                .' | سعر القطعة: '.$item->unit_price.' جنيه'
                .' | الإجمالي: '.$item->line_total.' جنيه';
        }

        $lines[] = '';
        $lines[] = 'الإجمالي الكلي: '.$order->total.' جنيه';

        if ($order->note) {
            $lines[] = 'ملاحظات: '.$order->note;
        }

        return implode("\n", $lines);
    }

    private function toCents(string $amount): int
    {
        [$whole, $fraction] = array_pad(explode('.', $amount, 2), 2, '0');

        return ((int) $whole * 100) + (int) str_pad(substr($fraction, 0, 2), 2, '0');
    }

    private function fromCents(int $amount): string
    {
        return number_format($amount / 100, 2, '.', '');
    }
}
