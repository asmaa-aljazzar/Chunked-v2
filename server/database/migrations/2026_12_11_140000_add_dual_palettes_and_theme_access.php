<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('themes', function (Blueprint $table) {
            $table->json('light_colors')->nullable();
            $table->json('dark_colors')->nullable();
            $table->boolean('is_premium')->default(false);
        });

        Schema::table('user_settings', function (Blueprint $table) {
            $table->string('theme_mode', 8)->default('light');
        });

        $lightDefaults = [
            'primary' => '#294638',
            'background' => '#F6F2E9',
            'surface' => '#FFFDF8',
            'text' => '#243B30',
            'accent' => '#C5AB73',
        ];
        $darkDefaults = [
            'primary' => '#C5AB73',
            'background' => '#17241E',
            'surface' => '#22332A',
            'text' => '#F3F0E7',
            'accent' => '#D7BD85',
        ];

        DB::table('themes')->orderBy('id')->get(['id', 'mode', 'colors'])->each(function ($theme) use ($lightDefaults, $darkDefaults) {
            $legacyColors = is_array($theme->colors) ? $theme->colors : json_decode($theme->colors, true);
            $legacyColors = is_array($legacyColors) ? $legacyColors : [];
            $light = $theme->mode === 'light' ? array_merge($lightDefaults, $legacyColors) : $lightDefaults;
            $dark = $theme->mode === 'dark' ? array_merge($darkDefaults, $legacyColors) : $darkDefaults;

            DB::table('themes')->where('id', $theme->id)->update([
                'light_colors' => json_encode($light),
                'dark_colors' => json_encode($dark),
            ]);
        });

        DB::table('user_settings')->whereNotNull('theme_id')->orderBy('id')->get(['id', 'theme_id'])->each(function ($settings) {
            $mode = DB::table('themes')->where('id', $settings->theme_id)->value('mode');
            if ($mode !== null) {
                DB::table('user_settings')->where('id', $settings->id)->update(['theme_mode' => $mode]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('user_settings', function (Blueprint $table) {
            $table->dropColumn('theme_mode');
        });

        Schema::table('themes', function (Blueprint $table) {
            $table->dropColumn(['light_colors', 'dark_colors', 'is_premium']);
        });
    }
};
