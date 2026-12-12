<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    protected $fillable = ['name', 'price', 'currency', 'billing_interval', 'is_active'];

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }
}
