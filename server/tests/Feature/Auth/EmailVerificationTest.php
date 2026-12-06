<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_can_be_verified(): void
    {
        $user = User::factory()->unverified()->create();

        Event::fake();

        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $response = $this->get($verificationUrl);

        Event::assertDispatched(Verified::class);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $response->assertRedirect(config('app.frontend_url').'/login?verified=1');
        $this->assertGuest();
    }

    public function test_email_is_not_verified_with_invalid_hash(): void
    {
        $user = User::factory()->unverified()->create();

        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1('wrong-email')]
        );

        $this->get($verificationUrl)
            ->assertRedirect(config('app.frontend_url').'/verification-link-invalid');

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_expired_verification_link_shows_an_error(): void
    {
        $user = User::factory()->unverified()->create();
        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->subMinute(),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $this->get($verificationUrl)
            ->assertRedirect(config('app.frontend_url').'/verification-link-invalid');

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        $this->assertGuest();
    }

    public function test_verification_link_for_a_deleted_account_shows_an_error(): void
    {
        $user = User::factory()->unverified()->create();
        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addHour(),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );
        $user->delete();

        $this->get($verificationUrl)
            ->assertRedirect(config('app.frontend_url').'/verification-link-invalid');
        $this->assertGuest();
    }

    public function test_signed_out_user_can_request_and_use_a_fresh_verification_link(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create();

        $this->postJson('/email/verification-resend', ['email' => $user->email])->assertNoContent();
        $this->postJson('/email/verification-resend', ['email' => $user->email])->assertNoContent();
        Notification::assertSentToTimes($user, VerifyEmail::class, 1);

        $notification = Notification::sent($user, VerifyEmail::class)->sole();
        $this->get($notification->toMail($user)->actionUrl)
            ->assertRedirect(config('app.frontend_url').'/login?verified=1');

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $this->assertGuest();
    }

    public function test_resend_returns_the_same_response_for_verified_and_unknown_addresses(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->postJson('/email/verification-resend', ['email' => $user->email])->assertNoContent();
        $this->postJson('/email/verification-resend', ['email' => 'unknown@example.com'])->assertNoContent();

        Notification::assertNothingSent();
    }
}
