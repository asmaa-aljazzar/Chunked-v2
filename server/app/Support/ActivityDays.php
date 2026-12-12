<?php

namespace App\Support;

use App\Models\User;
use Carbon\CarbonImmutable;

class ActivityDays
{
    public static function today(User $user): CarbonImmutable
    {
        $timezone = $user->settings?->timezone;

        return CarbonImmutable::now($timezone && in_array($timezone, timezone_identifiers_list(), true) ? $timezone : 'Asia/Amman')->startOfDay();
    }

    public static function streak(CarbonImmutable $today, array $completedDays, array $weekdays = [0, 1, 2, 3, 4, 5, 6], array $frozenDays = []): int
    {
        if ($completedDays === [] || $weekdays === []) {
            return 0;
        }

        $completed = array_fill_keys($completedDays, true);
        $frozen = array_fill_keys($frozenDays, true);
        $day = isset($completed[$today->toDateString()]) ? $today : $today->subDay();
        $count = 0;
        while (true) {
            if (in_array($day->dayOfWeek, $weekdays, true)) {
                $date = $day->toDateString();
                if (! isset($completed[$date]) && ! isset($frozen[$date])) {
                    return $count;
                }
                $count += (int) isset($completed[$date]);
            }
            $day = $day->subDay();
        }
    }
}
