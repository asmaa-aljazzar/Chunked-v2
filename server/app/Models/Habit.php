<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Habit extends Model
{
    protected function casts(): array
    {
        return ['weekdays' => 'array', 'add_to_day' => 'boolean', 'archived_at' => 'datetime',
            'animated' => 'boolean', 'daily_target' => 'float', 'monthly_goal' => 'integer', 'weekly_goal' => 'integer'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function chunk(): BelongsTo { return $this->belongsTo(Chunk::class); }
    public function completions(): HasMany { return $this->hasMany(HabitCompletion::class); }
}
