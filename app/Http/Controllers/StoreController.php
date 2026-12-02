<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoreController extends Controller
{
    public function products(): JsonResponse
    {
        return response()->json(Product::query()
            ->select(['id', 'slug', 'name', 'category', 'color', 'description', 'price'])
            ->with('variants:id,product_id,size,stock')
            ->orderBy('id')->get());
    }

    public function contact(Request $request): JsonResponse
    {
        $message = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:254'],
            'message' => ['required', 'string', 'max:3000'],
        ]);

        DB::table('contact_messages')->insert([...$message, 'created_at' => now()]);

        return response()->json(['message' => 'Your message has been received.'], 201);
    }
}
