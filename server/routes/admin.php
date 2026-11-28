<?php

use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\PlanController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/overview', [OverviewController::class, 'index']);
Route::get('/users', [UserController::class, 'index']);
Route::apiResource('plans', PlanController::class)
    ->only(['index', 'store', 'show', 'update']);