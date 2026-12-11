<?php

use App\Http\Controllers\Rhythm\DayStructureController;
use App\Http\Controllers\Rhythm\ChunkController;
use App\Http\Controllers\Rhythm\ChunkSuggestionController;
use Illuminate\Support\Facades\Route;

// List available rhythm templates and load the user's currently active rhythm.
Route::get('/day-structures/templates', [DayStructureController::class, 'templates']);
Route::get('/day-structures/active', [DayStructureController::class, 'active']);
Route::post('/day-structures/suggestions', [ChunkSuggestionController::class, 'forNewRhythm'])->middleware('throttle:10,1');

// Create a rhythm from a template or activate one the user already owns.
Route::post('/day-structures/from-template', [
    DayStructureController::class,
    'storeFromTemplate',
]);

Route::patch('/day-structures/{day_structure}/activate', [
    DayStructureController::class,
    'activate',
]);

// Save the user's chosen chunk order for this rhythm.
Route::patch('/day-structures/{day_structure}/chunks/reorder', [
    ChunkController::class,
    'reorder',
]);

// Manage chunks within a specific rhythm owned by the signed-in user.
Route::post('/day-structures/{day_structure}/chunks/suggestions', ChunkSuggestionController::class)->middleware('throttle:10,1');
Route::patch('/day-structures/{day_structure}/chunks', [ChunkController::class, 'saveAll']);
Route::apiResource('day-structures.chunks', ChunkController::class)
    ->only(['index', 'store', 'show', 'update', 'destroy']);

// List, create, view, rename, or delete the user's day rhythms.
Route::apiResource('day-structures', DayStructureController::class)
    ->only(['index', 'show', 'store', 'update', 'destroy']);
