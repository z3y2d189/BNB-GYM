<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\StoreCategory;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StoreCategoryController extends Controller
{
    public function index()
    {
        return response()->json([
            'categories' => StoreCategory::where('is_active', true)->orderBy('name')->get(),
        ]);
    }

    public function adminIndex()
    {
        return response()->json([
            'categories' => StoreCategory::orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:store_categories,name'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $category = StoreCategory::create($data);
        AdminAction::record($request->user(), 'store_category.created', $category);

        return response()->json(['category' => $category], 201);
    }

    public function update(Request $request, StoreCategory $category)
    {
        $data = $request->validate([
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:80',
                Rule::unique('store_categories', 'name')->ignore($category->id),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $category->update($data);
        AdminAction::record($request->user(), 'store_category.updated', $category);

        return response()->json(['category' => $category]);
    }

    public function destroy(Request $request, StoreCategory $category)
    {
        AdminAction::record($request->user(), 'store_category.deleted', $category);
        $category->delete();

        return response()->json(['message' => 'Category deleted.']);
    }
}
