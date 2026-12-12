<?php

namespace App\Http\Controllers\Admin;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Services\AiUsageService;

class ThemePaletteController extends Controller
{
    /**
     * Handle the incoming request.
     */
    // __invoke() is a special PHP method that runs when you call an object like a function.
    //  In Laravel, it’s useful for a controller that handles one action, like suggesting a palette.
    public function __invoke(Request $request)
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:255', 'required_without:description'],
            'description' => ['nullable', 'string', 'max:500', 'required_without:name'],
            'mode' => ['required', 'in:light,dark,both'],
        ]);

        $key = config('services.gemini.key');
        $model = config('services.gemini.model');

        if (blank($key)) {
            return response()->json(['message' => 'Gemini is not configured.'], 503);
        }

        $modePrompt = $data['mode'] === 'both'
            ? 'Suggest complementary light and dark color palettes for the Chunked app.'
            : "Suggest a {$data['mode']} color palette for the Chunked app.";
        $prompt = $modePrompt."\n"
            . (filled($data['name'] ?? null) ? "Theme name: {$data['name']}\n" : '')
            . (filled($data['description'] ?? null) ? "Theme description: {$data['description']}\n" : '')
            . ($data['mode'] === 'both'
                ? 'Return a JSON object with exactly these keys: light and dark. Each value must be an object with exactly these keys: primary, background, surface, text, accent. '
                : 'Return a JSON object with exactly these keys: primary, background, surface, text, accent. ')
            . 'Use six-digit hex colors like #245747. Make text easy to read on both background and surface.';

        $usage = app(AiUsageService::class)->consume($request->user());
        try {
            $response = Http::timeout(20)
                ->withHeaders(['x-goog-api-key' => $key])
                ->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent", [
                    'contents' => [
                        ['parts' => [['text' => $prompt]]],
                    ],
                    'generationConfig' => ['responseMimeType' => 'application/json'],
                ]);
        } catch (ConnectionException) {
            return response()->json(['message' => 'Could not reach Gemini. Try again.'], 503);
        }

        if ($response->failed()) {
            logger()->warning('Gemini palette request failed', [
                'reason' => $response->json('error.details.0.reason'),
                'message' => $response->json('error.message'),
            ]);

            return response()->json([
                'message' => 'Gemini could not generate a palette.',
                'provider_status' => $response->status(),
            ], 502);
        }
        $colors = json_decode((string) $response->json('candidates.0.content.parts.0.text'), true);
        $inputKey = $data['mode'] === 'both' ? 'palettes' : 'colors';
        $validator = Validator::make([$inputKey => $colors], $data['mode'] === 'both'
            ? [
                'palettes' => ['required', 'array:light,dark', 'required_array_keys:light,dark'],
                'palettes.light' => ['required', 'array:primary,background,surface,text,accent', 'required_array_keys:primary,background,surface,text,accent'],
                'palettes.dark' => ['required', 'array:primary,background,surface,text,accent', 'required_array_keys:primary,background,surface,text,accent'],
                'palettes.*.*' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/D'],
            ]
            : [
                'colors' => [
                    'required',
                    'array:primary,background,surface,text,accent',
                    'required_array_keys:primary,background,surface,text,accent',
                ],
                'colors.*' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/D'],
            ]);

        if ($validator->fails()) {
            return response()->json(['message' => 'Gemini returned an invalid palette. Try again.'], 502);
        }


        return response()->json(['colors' => $colors, 'usage' => $usage]);
    }
}
