<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $defaultDark = [
        'primary' => '#C5AB73',
        'background' => '#17241E',
        'surface' => '#22332A',
        'text' => '#F3F0E7',
        'accent' => '#D7BD85',
    ];

    private array $defaultLight = [
        'primary' => '#294638',
        'background' => '#F6F2E9',
        'surface' => '#FFFDF8',
        'text' => '#243B30',
        'accent' => '#C5AB73',
    ];

    public function up(): void
    {
        DB::table('themes')->whereNull('user_id')->orderBy('id')->chunkById(100, function ($themes) {
            foreach ($themes as $theme) {
                $colors = $this->decode($theme->colors);
                $light = $this->decode($theme->light_colors);
                $dark = $this->decode($theme->dark_colors);

                if (is_array($colors) && is_array($dark) && $theme->mode === 'dark' && $dark === $colors && $light === $this->defaultLight) {
                    DB::table('themes')->where('id', $theme->id)->update([
                        'light_colors' => json_encode($this->makeLightPalette($dark)),
                    ]);
                } elseif (is_array($colors) && is_array($light) && $theme->mode === 'light' && $light === $colors && $dark === $this->defaultDark) {
                    DB::table('themes')->where('id', $theme->id)->update([
                        'dark_colors' => json_encode($this->makeDarkPalette($light)),
                    ]);
                }
            }
        });
    }

    public function down(): void
    {
        // Keep generated palettes so a rollback does not discard user-visible theme data.
    }

    private function decode(?string $json): ?array
    {
        if ($json === null) return null;
        $value = json_decode($json, true);
        return is_array($value) ? $value : null;
    }

    private function makeLightPalette(array $dark): array
    {
        return [
            'primary' => $this->blend($dark['primary'], '#000000', 0.42),
            'background' => $this->blend($dark['background'], '#FFFFFF', 0.92),
            'surface' => $this->blend($dark['surface'], '#FFFFFF', 0.96),
            'text' => $this->blend($dark['text'], '#000000', 0.78),
            'accent' => $this->blend($dark['accent'], '#000000', 0.42),
        ];
    }

    private function makeDarkPalette(array $light): array
    {
        return [
            'primary' => $this->blend($light['primary'], '#FFFFFF', 0.58),
            'background' => $this->blend($light['background'], '#17241E', 0.88),
            'surface' => $this->blend($light['surface'], '#22332A', 0.86),
            'text' => $this->blend($light['text'], '#F3F0E7', 0.9),
            'accent' => $this->blend($light['accent'], '#FFFFFF', 0.4),
        ];
    }

    private function blend(string $color, string $target, float $weight): string
    {
        $sourceChannels = $this->channels($color);
        $targetChannels = $this->channels($target);
        $channels = array_map(
            fn ($source, $destination) => (int) round($source * (1 - $weight) + $destination * $weight),
            $sourceChannels,
            $targetChannels,
        );

        return sprintf('#%02X%02X%02X', ...$channels);
    }

    private function channels(string $color): array
    {
        return array_map('hexdec', str_split(substr($color, 1), 2));
    }
};
