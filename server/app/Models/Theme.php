<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Theme extends Model
{
    public function scopeSelectable(Builder $query, User $user): Builder
    {
        $planIds = $user->activePaidPlanIds();

        return $query->whereNull('user_id')->where('is_active', true)
            ->where(function (Builder $access) use ($planIds) {
                $access->whereIn('access_tier', ['free', 'all'])
                    ->orWhere(function (Builder $specificPlan) use ($planIds) {
                        $specificPlan->where('access_tier', 'plan')->whereIn('plan_id', $planIds);
                    });

                if ($planIds !== []) {
                    $access->orWhere('access_tier', 'premium');
                }
            });
    }

    protected $fillable = [
        'name',
        'mode',
        'colors',
        'light_colors',
        'dark_colors',
        'decorations',
        'is_active',
        'is_premium',
        'access_tier',
        'plan_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function userSettings(): HasMany
    {
        return $this->hasMany(UserSetting::class);
    }

    protected function casts(): array
    {
        return [
            'colors' => 'array',
            'light_colors' => 'array',
            'dark_colors' => 'array',
            'decorations' => 'array',
            'is_active' => 'boolean',
            'is_premium' => 'boolean',
        ];
    }
}
