<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class EmailVerificationNotificationController extends Controller
{
    public function resend(Request $request): Response
    {
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:255']]);

        $user = User::where('email', Str::lower($data['email']))->first();

        if ($user && ! $user->hasVerifiedEmail()) {
            RateLimiter::attempt(
                'verification-resend:'.$user->getKey(),
                1,
                fn () => $user->sendEmailVerificationNotification(),
                60,
            );
        }

        return response()->noContent();
    }

    /**
     * Send a new email verification notification.
     */
    public function store(Request $request): JsonResponse|RedirectResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['status' => 'already-verified']);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['status' => 'verification-link-sent']);
    }
}
