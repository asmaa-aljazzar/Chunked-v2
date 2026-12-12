<?php

use App\Http\Controllers\Goals\GoalController;
use Illuminate\Support\Facades\Route;

Route::apiResource('goals', GoalController::class)->only(['index', 'store', 'update', 'destroy']);
