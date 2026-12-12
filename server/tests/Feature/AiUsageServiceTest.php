<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AiUsageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Exceptions\HttpResponseException;
use Tests\TestCase;

class AiUsageServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_ai_usage_is_unlimited_and_does_not_consume_quota(): void
    {
        config(['services.gemini.daily_limit' => 1]);
        $admin = User::factory()->create(['role' => 'admin']);
        $usage = app(AiUsageService::class);

        $this->actingAs($admin)->getJson('/api/ai/usage')
            ->assertOk()->assertJsonPath('usage.unlimited', true)->assertJsonPath('usage.remaining', null);

        $usage->consume($admin);
        $usage->consume($admin);

        $this->assertDatabaseCount('ai_daily_usages', 0);
    }

    public function test_non_admin_daily_ai_limit_is_unchanged(): void
    {
        config(['services.gemini.daily_limit' => 1]);
        $user = User::factory()->create(['role' => 'user']);
        $usage = app(AiUsageService::class);

        $this->assertFalse($usage->consume($user)['unlimited']);
        try {
            $usage->consume($user);
            $this->fail('The second AI request should be rate limited.');
        } catch (HttpResponseException $exception) {
            $this->assertSame(429, $exception->getResponse()->getStatusCode());
        }
    }
}
