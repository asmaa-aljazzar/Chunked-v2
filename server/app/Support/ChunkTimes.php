<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

class ChunkTimes
{
    public static function validate(array $chunks, string $prefix = 'chunks'): void
    {
        $errors = [];
        $ranges = [];
        $field = fn ($index, $name) => $prefix === '' ? $name : "$prefix.$index.$name";
        foreach (array_values($chunks) as $index => $chunk) {
            $start = $chunk['start_time'] ?? null;
            $end = $chunk['end_time'] ?? null;
            if (! $start && ! $end) continue;
            if (! $start || ! $end) {
                $errors[$field($index, $start ? 'end_time' : 'start_time')] = 'Set both start and end, or leave both empty.';
                continue;
            }
            $start = self::minutes($start);
            $end = self::minutes($end);
            if ($start === $end) {
                $errors[$field($index, 'end_time')] = 'Start and end must be different.';
                continue;
            }
            $ranges[$index] = $end > $start ? [[$start, $end]] : [[$start, 1440], [0, $end]];
        }
        foreach ($ranges as $index => $parts) {
            foreach ($ranges as $other => $otherParts) {
                if ($other <= $index) continue;
                foreach ($parts as [$start, $end]) {
                    foreach ($otherParts as [$otherStart, $otherEnd]) {
                        if ($start < $otherEnd && $otherStart < $end) {
                            $name = $chunks[$other]['name'] ?? 'another chunk';
                            $otherName = $chunks[$index]['name'] ?? 'another chunk';
                            $errors[$field($index, 'start_time')] = "Overlaps with $name.";
                            $errors[$field($other, 'start_time')] = "Overlaps with $otherName.";
                        }
                    }
                }
            }
        }
        if ($errors) throw ValidationException::withMessages($errors);
    }

    private static function minutes(string $time): int
    {
        return ((int) substr($time, 0, 2)) * 60 + (int) substr($time, 3, 2);
    }
}
