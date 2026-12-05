<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): Response | JsonResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $intended = $request->session()->get('url.intended');
        $verificationPrefix = rtrim(config('app.url'), '/') . '/verify-email/';

        if (is_string($intended) && str_starts_with($intended, $verificationPrefix)) {
            // Removing it lets the verification controller’s redirect()->intended() fall back to DAY
            // instead of sending the browser back to the verification link.
            $request->session()->forget('url.intended');

            return response()->json(['verification_url' => $intended]);
        }

        return response()->noContent();
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
