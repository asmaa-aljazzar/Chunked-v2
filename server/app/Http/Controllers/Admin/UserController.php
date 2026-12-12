<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;

class UserController extends Controller
{
    public function index()
    {
        return User::query()
            ->latest('created_at')
            ->orderByDesc('id')
            ->paginate(10, ['id', 'name', 'email', 'role', 'created_at']);
    }
}