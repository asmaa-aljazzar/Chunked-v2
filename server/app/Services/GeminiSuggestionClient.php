<?php

namespace App\Services;

use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

class GeminiSuggestionClient
{
    public function generate(string $key, string $model, array $payload): Response
    {
        $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/';
        $client = Http::withHeaders(['x-goog-api-key' => $key])->acceptJson()->connectTimeout(5);
        $started = hrtime(true);
        $response = (clone $client)->timeout(35)->post($baseUrl.rawurlencode($model).':generateContent', $payload);
        $fallback = config('services.gemini.fallback_model');
        $remaining = 35 - ((hrtime(true) - $started) / 1_000_000_000);
        if ($response->status() !== 503 || ! $fallback || $remaining < 1) {
            return $response;
        }

        $schema = json_encode($payload['generationConfig']['responseSchema'], JSON_THROW_ON_ERROR);
        $payload['systemInstruction']['parts'][0]['text'] .= "\nReturn only valid JSON matching this schema, without Markdown fences: ".$schema;
        unset($payload['generationConfig']['responseSchema'], $payload['generationConfig']['responseMimeType']);

        return (clone $client)->timeout($remaining)->post($baseUrl.rawurlencode($fallback).':generateContent', $payload);
    }
}
