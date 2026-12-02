<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\StoreController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'store');
Route::view('/about', 'store');
Route::view('/contact', 'store');
Route::get('/login', [AdminController::class, 'showLogin'])->name('login');
Route::view('/admin', 'store')->middleware(['auth', 'can:manage-stock']);

Route::prefix('api')->group(function (): void {
    Route::get('/products', [StoreController::class, 'products']);
    Route::post('/contact', [StoreController::class, 'contact'])->middleware('throttle:5,1');
    Route::post('/login', [AdminController::class, 'login'])->middleware('throttle:8,1')->block();
    Route::get('/cart', [CartController::class, 'show'])->block();
    Route::put('/cart/{variant}', [CartController::class, 'update'])->whereNumber('variant')->block();
    Route::post('/orders', [CartController::class, 'checkout'])->middleware('throttle:10,1')->block();

    Route::middleware(['auth', 'can:manage-stock'])->group(function (): void {
        Route::post('/logout', [AdminController::class, 'logout'])->block();
        Route::get('/admin/stock', [AdminController::class, 'stock']);
        Route::patch('/admin/variants/{variant}', [AdminController::class, 'update'])->whereNumber('variant');
    });
});
