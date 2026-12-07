<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Theme;
use Illuminate\Http\Request;

class ThemeController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'mode' => ['nullable', 'in:light,dark'],
            'status' => ['nullable', 'in:enabled,disabled'],
        ]);

        $search = trim($filters['search'] ?? '');
        $mode = $filters['mode'] ?? null;

        $query = Theme::query()->whereNull('user_id');

        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        if ($mode !== null) {
            $query->where('mode', $mode);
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
        $theme = Theme::create($data);

        return response()->json($theme->refresh(), 201); // Reads it back and returns it
    }

    public function show(Theme $theme)
    {
        abort_unless($theme->user_id === null, 404);

        return response()->json($theme);
    }

    public function update(Request $request, Theme $theme)
    {
        abort_unless($theme->user_id === null, 404);

        $data = $request->validate($this->rules(partial: true));
        $theme->update($data);

        return response()->json($theme->refresh());
    }

    private function rules(bool $partial = false): array
    {
        $presence = $partial ? ['sometimes', 'required'] : ['required'];
        $hexColor = ['required_with:colors', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/D'];

        return [
            'name' => [...$presence, 'string', 'max:255'],
            'mode' => [...$presence, 'in:light,dark'],
            'colors' => [...$presence, 'array:primary,background,surface,text,accent'],
            'colors.primary' => $hexColor,
            'colors.background' => $hexColor,
            'colors.surface' => $hexColor,
            'colors.text' => $hexColor,
            'colors.accent' => $hexColor,
            'is_active' => ['sometimes', 'required', 'boolean'],
        ];
    }
}
