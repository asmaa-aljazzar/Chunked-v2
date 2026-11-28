<?php

return [
    'time_of_day' => [
        'name' => 'A gentle day',
        'chunks' => [
            ['name' => 'Morning'],
            ['name' => 'Afternoon'],
            ['name' => 'Evening'],
        ],
    ],

    'prayer' => [
        'name' => 'Prayer periods',
        'chunks' => [
            ['name' => 'Fajr'],
            ['name' => 'Dhuhr'],
            ['name' => 'Asr'],
            ['name' => 'Maghrib'],
            ['name' => 'Isha'],
        ],
    ],

    'school' => [
        'name' => 'School day',
        'chunks' => [
            ['name' => 'Before school'],
            ['name' => 'Classes'],
            ['name' => 'After school'],
            ['name' => 'Evening'],
        ],
    ],

    'university' => [
        'name' => 'University',
        'chunks' => [
            ['name' => 'Morning'],
            ['name' => 'Campus'],
            ['name' => 'Study time'],
            ['name' => 'Evening'],
        ],
    ],

    'work' => [
        'name' => 'Work blocks',
        'chunks' => [
            ['name' => 'Morning block', 'start_time' => '08:00', 'end_time' => '12:00'],
            ['name' => 'Midday break', 'start_time' => '12:00', 'end_time' => '13:00'],
            ['name' => 'Afternoon block', 'start_time' => '13:00', 'end_time' => '17:00'],
            ['name' => 'Evening', 'start_time' => '17:00', 'end_time' => '22:00'],
        ],
    ],
];