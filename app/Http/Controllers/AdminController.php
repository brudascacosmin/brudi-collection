<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    public function showLogin(): View|RedirectResponse
    {
        return Gate::allows('manage-stock') ? redirect('/admin') : view('store');
    }

    public function login(Request $request): Response
    {
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string', 'max:72'],
        ]);

        if (! Auth::attempt([...$credentials, 'is_admin' => true])) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        $request->session()->regenerate();

        return response()->noContent();
    }

    public function logout(Request $request): Response
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }

    public function stock(): JsonResponse
    {
        return response()->json(Product::query()
            ->select(['id', 'slug', 'name', 'category'])
            ->with('variants')->orderBy('id')->get());
    }

    public function update(Request $request, ProductVariant $variant): JsonResponse
    {
        $data = $request->validate([
            'stock' => ['required', 'integer', 'between:0,999999'],
            'version' => ['required', 'integer', 'min:0'],
        ]);

        $updated = ProductVariant::query()->whereKey($variant->id)
            ->where('version', $data['version'])
            ->increment('version', 1, ['stock' => $data['stock']]);

        if (! $updated) {
            return response()->json([
                'message' => 'Stock changed since you opened this page. Review the current quantity and try again.',
                'variant' => $variant->refresh()->only(['id', 'stock', 'version']),
            ], 409);
        }

        return response()->json($variant->refresh()->only(['id', 'stock', 'version']));
    }
}
