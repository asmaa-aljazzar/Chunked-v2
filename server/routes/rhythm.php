<?php

use App\Http\Controllers\Rhythm\DayStructureController;
use Illuminate\Support\Facades\Route;

Route::get('/day-structures/templates', [DayStructureController::class, 'templates']);
Route::get('/day-structures/active', [DayStructureController::class, 'active']);

Route::post('/day-structures/from-template', [
    DayStructureController::class,
    'storeFromTemplate',
]);

Route::patch('/day-structures/{day_structure}/activate', [
    DayStructureController::class,
    'activate',
]);

Route::apiResource('day-structures', DayStructureController::class)
    ->only(['index', 'show', 'store', 'update', 'destroy']);
