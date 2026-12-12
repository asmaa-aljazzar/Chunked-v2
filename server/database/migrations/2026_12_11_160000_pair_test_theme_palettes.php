<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $defaultDark = ['primary' => '#C5AB73', 'background' => '#17241E', 'surface' => '#22332A', 'text' => '#F3F0E7', 'accent' => '#D7BD85'];
        $defaultLight = ['primary' => '#294638', 'background' => '#F6F2E9', 'surface' => '#FFFDF8', 'text' => '#243B30', 'accent' => '#C5AB73'];

        $this->replacePlaceholder('Sea Glass', 'dark_colors', $defaultDark,
            ['primary' => '#7BC9BC', 'background' => '#102522', 'surface' => '#1D3834', 'text' => '#E4F5F0', 'accent' => '#A7D7C6']);
        $this->replacePlaceholder('Blue Hour Notes', 'dark_colors', $defaultDark,
            ['primary' => '#8AB9E4', 'background' => '#111E2E', 'surface' => '#1E3146', 'text' => '#EAF3FD', 'accent' => '#B0C9EF']);
        $this->replacePlaceholder('Amber Hearth', 'light_colors', $defaultLight,
            ['primary' => '#8C4E2A', 'background' => '#F9EEE1', 'surface' => '#FFF8EE', 'text' => '#432C20', 'accent' => '#C88756']);
    }

    private function replacePlaceholder(string $name, string $column, array $placeholder, array $palette): void
    {
        $themes = DB::table('themes')->whereNull('user_id')->where('name', $name)->get(['id', $column]);

        foreach ($themes as $theme) {
            if (json_decode($theme->$column ?? 'null', true) == $placeholder) {
                DB::table('themes')->where('id', $theme->id)->update([$column => json_encode($palette)]);
            }
        }
    }

    public function down(): void
    {
        // Preserve the saved palettes when rolling back this data migration.
    }
};
