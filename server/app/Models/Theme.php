<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Theme extends Model
{
    protected $fillable = ['name', 'mode', 'colors', 'is_active'];

    protected function casts(): array
    {
        return [
            'colors' => 'array',
            // makes it easy to use theme.is_active directly for a React toggle.
            'is_active' => 'boolean',
        ];
    }
}
