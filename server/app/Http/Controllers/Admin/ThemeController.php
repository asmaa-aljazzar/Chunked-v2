<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Theme;
use App\Models\Plan;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ThemeController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'tier' => ['nullable', 'string', 'regex:/^(all|premium|plan:[1-9][0-9]*)$/D'],
            'status' => ['nullable', 'in:enabled,disabled'],
        ]);

        $search = trim($filters['search'] ?? '');

        $query = Theme::query()->with('plan:id,name')->whereNull('user_id');

        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        if (($filters['tier'] ?? null) === 'all') {
            $query->whereIn('access_tier', ['free', 'all']);
        } elseif (($filters['tier'] ?? null) === 'premium') {
            $query->where('access_tier', 'premium');
        } elseif (isset($filters['tier']) && str_starts_with($filters['tier'], 'plan:')) {
            $query->where('access_tier', 'plan')
                ->where('plan_id', substr($filters['tier'], 5));
        }

        $status = $filters['status'] ?? null;

        if ($status !== null) {
            $query->where('is_active', $status === 'enabled');
        }

        return $query
            ->orderByDesc('id')
            ->paginate(16)
            ->withQueryString();
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data = $this->applyAccessTier($data);
        $data = $this->withLegacyPalette($data);
        $theme = Theme::create($data);

        return response()->json($theme->refresh()->load('plan:id,name'), 201);
    }

    public function show(Theme $theme)
    {
        abort_unless($theme->user_id === null, 404);

        return response()->json($theme->load('plan:id,name'));
    }

    public function update(Request $request, Theme $theme)
    {
        abort_unless($theme->user_id === null, 404);

        $data = $request->validate($this->rules(partial: true));
        $data = $this->applyAccessTier($data);
        if (isset($data['colors']) && !array_key_exists('light_colors', $data) && !array_key_exists('dark_colors', $data)) {
            $paletteMode = $data['mode'] ?? $theme->mode;
            $data[$paletteMode === 'dark' ? 'dark_colors' : 'light_colors'] = $data['colors'];
        }
        if (array_key_exists('light_colors', $data) || array_key_exists('dark_colors', $data)) {
            $data = $this->withLegacyPalette($data + [
                'light_colors' => $theme->light_colors,
                'dark_colors' => $theme->dark_colors,
                'mode' => $theme->mode,
            ]);
        }
        $theme->update($data);

        return response()->json($theme->refresh()->load('plan:id,name'));
    }

    public function bulk(Request $request)
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['required', 'integer', 'distinct', 'min:1'],
            'action' => ['required', 'in:enable,disable'],
        ]);
        $themes = Theme::query()->whereNull('user_id')->whereIn('id', $data['ids'])->get();
        abort_unless($themes->count() === count($data['ids']), 404);

        DB::transaction(function () use ($themes, $data) {
            $themes->each->update(['is_active' => $data['action'] === 'enable']);
        });

        return response()->json(['updated_ids' => $data['ids'], 'action' => $data['action']]);
    }

    private function withLegacyPalette(array $data): array
    {
        if ($data['light_colors'] === null || $data['dark_colors'] === null) {
            throw ValidationException::withMessages(['palettes' => 'Both light and dark palettes are required.']);
        }

        if ($data[$data['mode'].'_colors'] === null) {
            $data['mode'] = $data['light_colors'] === null ? 'dark' : 'light';
        }
        $data['colors'] = $data[$data['mode'].'_colors'];

        return $data;
    }

    private function applyAccessTier(array $data): array
    {
        if (isset($data['access_tier'])) {
            if ($data['access_tier'] === 'plan') {
                if (! Plan::query()->whereKey($data['plan_id'])->where('price', '>', 0)->exists()) {
                    throw ValidationException::withMessages(['plan_id' => 'Choose a paid plan.']);
                }
                $data['is_premium'] = true;
            } else {
                $data['plan_id'] = null;
                $data['is_premium'] = $data['access_tier'] === 'premium';
            }
        } elseif (isset($data['is_premium'])) {
            $data['access_tier'] = $data['is_premium'] ? 'premium' : 'all';
            $data['plan_id'] = null;
        }

        return $data;
    }

    private function rules(bool $partial = false): array
    {
        $presence = $partial ? ['sometimes', 'required'] : ['required'];
        $hexColor = ['string', 'regex:/^#[0-9A-Fa-f]{6}$/D'];
        $legacyColor = [...$hexColor, 'required_with:colors'];
        $lightColor = [...$hexColor, 'required_with:light_colors'];
        $darkColor = [...$hexColor, 'required_with:dark_colors'];

        return [
            'name' => [...$presence, 'string', 'max:255'],
            'mode' => [...$presence, 'in:light,dark'],
            'colors' => [...$presence, 'array:primary,background,surface,text,accent'],
            'light_colors' => [...($partial ? ['sometimes'] : ['required']), 'array:primary,background,surface,text,accent'],
            'dark_colors' => [...($partial ? ['sometimes'] : ['required']), 'array:primary,background,surface,text,accent'],
            'colors.primary' => $legacyColor,
            'colors.background' => $legacyColor,
            'colors.surface' => $legacyColor,
            'colors.text' => $legacyColor,
            'colors.accent' => $legacyColor,
            'light_colors.primary' => $lightColor,
            'light_colors.background' => $lightColor,
            'light_colors.surface' => $lightColor,
            'light_colors.text' => $lightColor,
            'light_colors.accent' => $lightColor,
            'dark_colors.primary' => $darkColor,
            'dark_colors.background' => $darkColor,
            'dark_colors.surface' => $darkColor,
            'dark_colors.text' => $darkColor,
            'dark_colors.accent' => $darkColor,
            'is_active' => ['sometimes', 'required', 'boolean'],
            'is_premium' => ['sometimes', 'required', 'boolean'],
            'access_tier' => [...$presence, 'in:all,premium,plan'],
            'plan_id' => ['nullable', 'integer', 'exists:plans,id', 'required_if:access_tier,plan'],
        ];
    }
}
