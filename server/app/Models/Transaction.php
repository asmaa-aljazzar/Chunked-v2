<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    protected function casts(): array
    {
        return ['paid_at' => 'datetime'];
    }

    public function subscription(): BelongsTo { return $this->belongsTo(Subscription::class); }
}
