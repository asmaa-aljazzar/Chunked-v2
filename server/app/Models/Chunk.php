<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Chunk extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'start_time', 'end_time', 'sort_order'];

    public function dayStructure(): BelongsTo
    {
        return $this->belongsTo(DayStructure::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function habits(): HasMany
    {
        return $this->hasMany(Habit::class);
    }

    public function focusPlans(): HasMany
    {
        return $this->hasMany(FocusPlan::class, 'current_chunk_id');
    }

    public function focusSessions(): HasMany
    {
        return $this->hasMany(FocusSession::class);
    }
}
