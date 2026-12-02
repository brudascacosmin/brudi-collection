<?php

namespace App\Http\Controllers;

use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json($this->cart($request));
    }

    public function update(Request $request, ProductVariant $variant): JsonResponse
    {
        $quantity = (int) $request->validate([
            'quantity' => ['required', 'integer', 'between:0,99'],
        ])['quantity'];

        if ($quantity > $variant->stock) {
            throw ValidationException::withMessages(['quantity' => "Only {$variant->stock} available in size {$variant->size}."]);
        }

        $quantities = $request->session()->get('cart.quantities', []);
        if ($quantity === 0) {
            unset($quantities[$variant->id]);
        } else {
            $quantities[$variant->id] = $quantity;
        }

        $request->session()->put('cart.quantities', $quantities);

        return $this->show($request);
    }

    public function checkout(Request $request): JsonResponse
    {
        $details = $request->validate([
            'reference' => ['required', 'uuid'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:254'],
            'address' => ['required', 'string', 'max:800'],
        ]);

        $lastOrder = $request->session()->get('last_order');
        if (($lastOrder['reference'] ?? null) === $details['reference']) {
            return response()->json($lastOrder, 201);
        }

        if ($request->session()->get('cart.reference') !== $details['reference']) {
            throw ValidationException::withMessages(['cart' => 'Your cart changed. Open it again before placing your order.']);
        }

        $quantities = $request->session()->get('cart.quantities', []);
        if ($quantities === []) {
            throw ValidationException::withMessages(['cart' => 'Add an item before placing an order.']);
        }

        $order = DB::transaction(function () use ($details, $quantities): array {
            $existing = DB::table('orders')->where('reference', $details['reference'])->first();
            if ($existing) {
                return ['reference' => $existing->reference, 'total' => $existing->total];
            }

            $variants = ProductVariant::query()->with('product')->whereKey(array_keys($quantities))
                ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            $total = 0;
            $items = [];

            foreach ($quantities as $id => $quantity) {
                $variant = $variants->get($id);
                if (! $variant || $quantity > $variant->stock) {
                    throw ValidationException::withMessages([
                        'cart' => $variant
                            ? "Only {$variant->stock} of {$variant->product->name} in size {$variant->size} available. Update your cart and try again."
                            : 'An item is no longer available. Review your cart and try again.',
                    ]);
                }

                $product = $variant->product;
                $total += $quantity * $product->price;
                $items[] = [
                    'product_variant_id' => $id,
                    'name' => $product->name,
                    'size' => $variant->size,
                    'price' => $product->price,
                    'quantity' => $quantity,
                ];
            }

            $orderId = DB::table('orders')->insertGetId([...$details, 'total' => $total, 'created_at' => now()]);
            DB::table('order_items')->insert(array_map(fn (array $item): array => [...$item, 'order_id' => $orderId], $items));

            foreach ($items as $item) {
                DB::table('product_variants')->where('id', $item['product_variant_id'])
                    ->update([
                        'stock' => DB::raw('stock - '.(int) $item['quantity']),
                        'version' => DB::raw('version + 1'),
                    ]);
            }

            return ['reference' => $details['reference'], 'total' => $total];
        }, 3);

        $request->session()->forget('cart');
        $request->session()->put('last_order', $order);

        return response()->json($order, 201);
    }

    private function cart(Request $request): array
    {
        $session = $request->session();
        $reference = $session->get('cart.reference');
        if ($reference === null) {
            $reference = (string) Str::uuid();
            $session->put('cart.reference', $reference);
        }

        $quantities = $session->get('cart.quantities', []);
        $items = ProductVariant::query()->with('product')->whereKey(array_keys($quantities))->orderBy('id')->get()
            ->map(static function (ProductVariant $variant) use ($quantities): array {
                return [
                    'id' => $variant->id,
                    'name' => $variant->product->name,
                    'slug' => $variant->product->slug,
                    'size' => $variant->size,
                    'price' => $variant->product->price,
                    'stock' => $variant->stock,
                    'quantity' => $quantities[$variant->id],
                ];
            });

        if ($items->count() !== count($quantities)) {
            $session->put('cart.quantities', $items->pluck('quantity', 'id')->all());
        }

        return [
            'reference' => $reference,
            'items' => $items,
            'count' => $items->sum('quantity'),
            'subtotal' => $items->sum(fn (array $item): int => $item['price'] * $item['quantity']),
        ];
    }
}
