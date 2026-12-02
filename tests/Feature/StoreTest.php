<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StoreTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    public function test_storefront_and_information_pages_are_public(): void
    {
        $this->withoutVite();
        $this->get('/')->assertOk()->assertSee('Brudi Design');
        $this->get('/about')->assertOk();
        $this->get('/contact')->assertOk();
        $this->getJson('/api/products')->assertOk()->assertJsonCount(4)->assertJsonFragment(['name' => 'Fluid Blouse']);
    }

    public function test_non_admins_cannot_sign_in_or_access_inventory(): void
    {
        $customer = User::factory()->create();
        $this->get('/admin')->assertRedirect('/login');
        $this->patchJson('/api/admin/variants/1', ['stock' => 3, 'version' => 0])->assertUnauthorized();
        $this->postJson('/api/login', ['email' => $customer->email, 'password' => 'password'])
            ->assertUnprocessable();
        $this->assertGuest();
        $this->actingAs($customer)->get('/admin')->assertForbidden();
        $this->patchJson('/api/admin/variants/1', ['stock' => 3, 'version' => 0])->assertForbidden();
    }

    public function test_admin_can_sign_in_and_update_stock_with_conflict_protection(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->postJson('/api/login', ['email' => $admin->email, 'password' => 'password'])->assertNoContent();
        $this->assertAuthenticatedAs($admin);
        $this->patchJson('/api/admin/variants/1', ['stock' => -1, 'version' => 0])->assertUnprocessable();
        $this->patchJson('/api/admin/variants/1', ['stock' => 3, 'version' => 0])->assertOk()
            ->assertJsonPath('stock', 3)->assertJsonPath('version', 1);
        $this->patchJson('/api/admin/variants/1', ['stock' => 7, 'version' => 0])->assertConflict();
        $this->assertDatabaseHas('product_variants', ['id' => 1, 'stock' => 3]);
        $this->postJson('/api/logout')->assertNoContent();
        $this->assertGuest();
    }

    public function test_cart_rejects_excess_quantity_and_checkout_consumes_stock_once(): void
    {
        $stock = DB::table('product_variants')->where('id', 1)->value('stock');
        $this->putJson('/api/cart/1', ['quantity' => $stock + 1])->assertUnprocessable();
        $cart = $this->putJson('/api/cart/1', ['quantity' => 2])->assertOk()
            ->assertJsonPath('count', 2)->assertJsonPath('subtotal', 7800)->json();
        $order = [
            'reference' => $cart['reference'],
            'name' => 'Sam Taylor',
            'email' => 'sam@example.com',
            'address' => '1 Example Street, Bucharest',
        ];
        $this->postJson('/api/orders', $order)->assertCreated()->assertJsonPath('reference', $cart['reference']);
        $this->postJson('/api/orders', $order)->assertCreated()->assertJsonPath('reference', $cart['reference']);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseHas('product_variants', ['id' => 1, 'stock' => $stock - 2, 'version' => 1]);
        $this->getJson('/api/cart')->assertJsonPath('count', 0);
    }

    public function test_checkout_reports_stock_changes_without_placing_an_order(): void
    {
        $cart = $this->putJson('/api/cart/1', ['quantity' => 2])->assertOk()->json();
        DB::table('product_variants')->where('id', 1)->update(['stock' => 1]);
        $this->postJson('/api/orders', [
            'reference' => $cart['reference'],
            'name' => 'Sam Taylor',
            'email' => 'sam@example.com',
            'address' => '1 Example Street, Bucharest',
        ])->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
        $this->getJson('/api/cart')->assertJsonPath('count', 2);
    }

    public function test_contact_form_stores_a_valid_message(): void
    {
        $this->postJson('/api/contact', ['email' => 'bad'])->assertUnprocessable();
        $this->postJson('/api/contact', [
            'name' => 'Sam Taylor',
            'email' => 'sam@example.com',
            'message' => 'Can you help me choose a size?',
        ])->assertCreated();
        $this->assertDatabaseHas('contact_messages', ['email' => 'sam@example.com']);
    }
}
