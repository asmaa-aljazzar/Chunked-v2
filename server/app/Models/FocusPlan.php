<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FocusPlan extends Model
{
    protected function casts(): array
    {
        return [
            'planned_date' => 'date',
            'phase_started_at' => 'datetime',
            'phase_ends_at' => 'datetime',
            'chunk_ends_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function currentChunk(): BelongsTo { return $this->belongsTo(Chunk::class, 'current_chunk_id'); }
    public function sessions(): HasMany { return $this->hasMany(FocusSession::class); }
    public function currentSession(): BelongsTo { return $this->belongsTo(FocusSession::class, 'current_session_id'); }
}
