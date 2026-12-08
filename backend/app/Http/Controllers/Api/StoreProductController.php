<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\StoreProduct;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class StoreProductController extends Controller
{
    public function index()
    {
        $products = StoreProduct::where('is_active', true)
            ->where('stock', '>', 0)
            ->where(function ($query) {
                $query->whereNull('category_id')
                    ->orWhereHas('storeCategory', fn ($category) => $category->where('is_active', true));
            })
            ->with('storeCategory:id,name')
            ->orderBy('name')
            ->get();

        return response()->json(['products' => $products, 'currency' => 'EGP']);
    }

    public function adminIndex()
    {
        return response()->json([
            'products' => StoreProduct::with('storeCategory:id,name')->latest()->get(),
            'currency' => 'EGP',
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $image = $data['image'] ?? null;
        unset($data['image']);

        if ($image) {
            $data['image_url'] = $this->storeImage($image);
        }

        $product = StoreProduct::create($data);

        AdminAction::record($request->user(), 'store_product.created', $product);

        return response()->json(['product' => $product], 201);
    }

    public function update(Request $request, StoreProduct $product)
    {
        $data = $request->validate($this->rules(partial: true));
        $image = $data['image'] ?? null;
        unset($data['image']);

        if ($image) {
            $oldImageUrl = $product->image_url;
            $data['image_url'] = $this->storeImage($image);
        }

        $product->update($data);

        if ($image) {
            $this->deleteStoredImage($oldImageUrl);
        }

        AdminAction::record($request->user(), 'store_product.updated', $product);

        return response()->json(['product' => $product]);
    }

    public function destroy(Request $request, StoreProduct $product)
    {
        AdminAction::record($request->user(), 'store_product.deleted', $product);
        $imageUrl = $product->image_url;
        $product->delete();
        $this->deleteStoredImage($imageUrl);

        return response()->json(['message' => 'Product deleted.']);
    }

    private function storeImage(UploadedFile $image): string
    {
        $path = $image->storePublicly('store/products', 'public');

        if (! $path) {
            throw new \RuntimeException('Could not store the product image.');
        }

        return url(Storage::disk('public')->url($path));
    }

    private function deleteStoredImage(?string $imageUrl): void
    {
        if (! $imageUrl || parse_url($imageUrl, PHP_URL_HOST) !== parse_url(config('app.url'), PHP_URL_HOST)) {
            return;
        }

        $imagePath = parse_url($imageUrl, PHP_URL_PATH);
        $storagePath = parse_url(Storage::disk('public')->url(''), PHP_URL_PATH);

        if (! $imagePath || ! $storagePath) {
            return;
        }

        $storagePrefix = rtrim($storagePath, '/').'/';

        if (str_starts_with($imagePath, $storagePrefix)) {
            Storage::disk('public')->delete(substr($imagePath, strlen($storagePrefix)));
        }
    }

    private function rules(bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return [
            'name' => [$required, 'string', 'max:180'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'category_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('store_categories', 'id')->where('is_active', true),
            ],
            'image_url' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'image' => ['sometimes', 'required', 'image', 'max:5120'],
            'price' => [$required, 'numeric', 'gt:0', 'max:99999999.99', 'regex:/^\d{1,8}(\.\d{1,2})?$/'],
            'stock' => [$required, 'integer', 'min:0', 'max:1000000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
