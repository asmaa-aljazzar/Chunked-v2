<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FocusSession extends Model
{
    protected function casts(): array
    {
        return [
            'planned_date' => 'date',
            'started_at' => 'datetime',
            'last_resumed_at' => 'datetime',
            'ended_at' => 'datetime',
            'counted_at' => 'datetime',
        ];
    }

    public function plan(): BelongsTo { return $this->belongsTo(FocusPlan::class, 'focus_plan_id'); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function chunk(): BelongsTo { return $this->belongsTo(Chunk::class); }
}
