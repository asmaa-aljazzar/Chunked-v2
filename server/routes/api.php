<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AiUsageController;
use App\Http\Controllers\Auth\SessionUserController;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/ai/usage', AiUsageController::class);
    Route::get('/user', SessionUserController::class);
});

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'adminOnly'])
    ->group(function () {
        require __DIR__.'/admin.php';
    });

Route::middleware(['auth:sanctum', 'userOnly', 'verified'])->group(function () {
    Route::post('/activity/visit', \App\Http\Controllers\ActivityStreakController::class);
    Route::get('/user/themes', [\App\Http\Controllers\Settings\UserSettingController::class, 'themes']);
    Route::patch('/user/settings/theme', [\App\Http\Controllers\Settings\UserSettingController::class, 'updateTheme']);
    Route::patch('/user/settings/navigation', [\App\Http\Controllers\Settings\UserSettingController::class, 'updateNavigation']);
    require __DIR__ . '/rhythm.php';
    require __DIR__ . '/tasks.php';
    require __DIR__ . '/goals.php';
    require __DIR__ . '/habits.php';
});
