<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertNoContent();
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }

    public function test_json_login_returns_the_signed_in_user_and_saved_mode(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $settings = $user->settings()->firstOrNew([]);
        $settings->theme_mode = 'dark';
        $settings->save();

        $this->postJson('/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonPath('appearance.mode', 'dark');
        $this->assertAuthenticatedAs($user);
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertNoContent();
    }

    public function test_unverified_users_cannot_sign_in(): void
    {
        $user = User::factory()->unverified()->create();

        $this->postJson('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Verify your email before signing in.');

        $this->assertGuest();
    }

    public function test_unverified_admins_can_sign_in_without_email_verification(): void
    {
        $admin = User::factory()->unverified()->create(['role' => 'admin']);

        $this->postJson('/login', [
            'email' => $admin->email,
            'password' => 'password',
        ])->assertOk()
            ->assertJsonPath('id', $admin->id)
            ->assertJsonPath('role', 'admin')
            ->assertJsonPath('email_verified_at', null);

        $this->assertAuthenticatedAs($admin);
    }
}
