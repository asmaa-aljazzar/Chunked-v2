<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PremiumEntitlementTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_an_active_paid_subscription_is_exposed_as_premium(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $freePlan = Plan::query()->create([
            'name' => 'Free', 'price' => 0, 'currency' => 'USD', 'billing_interval' => 'none', 'is_active' => true,
        ]);
        $paidPlan = Plan::query()->create([
            'name' => 'Premium', 'price' => 9.99, 'currency' => 'USD', 'billing_interval' => 'month', 'is_active' => true,
        ]);

        $this->actingAs($user)->getJson('/api/user')->assertOk()->assertJsonPath('is_premium', false);
        DB::table('subscriptions')->insert([
            'user_id' => $user->id, 'plan_id' => $freePlan->id, 'status' => 'active',
            'starts_at' => now()->subDay(), 'ends_at' => now()->addMonth(), 'created_at' => now(), 'updated_at' => now(),
        ]);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('is_premium', false);
        DB::table('subscriptions')->insert([
            'user_id' => $user->id, 'plan_id' => $paidPlan->id, 'status' => 'active',
            'starts_at' => now()->subDay(), 'ends_at' => now()->addMonth(), 'created_at' => now(), 'updated_at' => now(),
        ]);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('is_premium', true);

        DB::table('subscriptions')->where('plan_id', $paidPlan->id)->update(['ends_at' => now()->subSecond()]);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('is_premium', false);
    }
}
