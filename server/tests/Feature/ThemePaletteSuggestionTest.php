<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ThemePaletteSuggestionTest extends TestCase
{
    use RefreshDatabase;

    public function test_palette_suggestion_generates_both_modes_from_the_theme_name(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'email_verified_at' => now()]);
        $light = ['primary' => '#294638', 'background' => '#F6F2E9', 'surface' => '#FFFDF8', 'text' => '#243B30', 'accent' => '#C5AB73'];
        $dark = ['primary' => '#C5AB73', 'background' => '#17241E', 'surface' => '#22332A', 'text' => '#F3F0E7', 'accent' => '#D7BD85'];

        config([
            'services.gemini.key' => 'test-key',
            'services.gemini.model' => 'test-model',
        ]);
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [[
                    'content' => [
                        'parts' => [[
                            'text' => json_encode(['light' => $light, 'dark' => $dark]),
                        ]],
                    ],
                ]],
            ]),
        ]);

        $this->actingAs($admin)->postJson('/api/admin/themes/suggest-palette', [
            'name' => 'Forest at dusk',
            'mode' => 'both',
        ])
            ->assertOk()
            ->assertJsonPath('colors.light.primary', $light['primary'])
            ->assertJsonPath('colors.dark.background', $dark['background']);

        Http::assertSent(fn (ClientRequest $request) =>
            str_contains($request->body(), 'Theme name: Forest at dusk')
            && str_contains($request->body(), 'complementary light and dark color palettes')
        );
    }
}
