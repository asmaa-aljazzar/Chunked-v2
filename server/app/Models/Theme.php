<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Theme extends Model
{
    protected $fillable = ['name', 'mode', 'colors', 'decorations', 'is_active'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    protected function casts(): array
    {
        return [
            'colors' => 'array',
            'decorations' => 'array',
            // makes it easy to use theme.is_active directly for a React toggle.
            'is_active' => 'boolean',
        ];
    }
}
