<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['Laravel' => app()->version()];
});

Route::get('/api/health', function () {
    return response()->json([
        'message' => 'Hello from Laravel!'
    ]);
});

require __DIR__.'/auth.php';
