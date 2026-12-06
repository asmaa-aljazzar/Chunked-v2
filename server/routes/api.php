<?php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    require __DIR__.'/rhythm.php';
});

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'adminOnly'])
    ->group(function () {
        require __DIR__.'/admin.php';
    });

Route::prefix('user')
->middleware((['auth:sanctum', 'userOnly', 'verified']))
->group(function () {
    require __DIR__ . '/rhythm.php';
    
});
