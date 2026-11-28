<?php

use App\Http\Controllers\Admin\OverviewController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/overview', [OverviewController::class, 'index']);
Route::get('/users', [UserController::class, 'index']);