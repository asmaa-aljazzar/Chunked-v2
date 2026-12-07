<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use SoftDeletes;

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function chunk(): BelongsTo { return $this->belongsTo(Chunk::class); }
    public function goal(): BelongsTo { return $this->belongsTo(Goal::class); }
    public function checklistItems(): HasMany { return $this->hasMany(TaskChecklistItem::class); }
}
