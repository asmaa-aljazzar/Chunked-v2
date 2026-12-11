<?php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AiUsageController;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/ai/usage', AiUsageController::class);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
});

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'adminOnly'])
    ->group(function () {
        require __DIR__.'/admin.php';
    });

Route::middleware(['auth:sanctum', 'userOnly', 'verified'])->group(function () {
    Route::post('/activity/visit', \App\Http\Controllers\ActivityStreakController::class);
    require __DIR__ . '/rhythm.php';
    require __DIR__ . '/tasks.php';
    require __DIR__ . '/goals.php';
    require __DIR__ . '/habits.php';
});
