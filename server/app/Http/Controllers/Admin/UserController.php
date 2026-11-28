<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index()
    {
        return User::query()
            ->latest('created_at')
            ->orderByDesc('id')
            ->paginate(15, ['id', 'name', 'email', 'role', 'created_at']);
    }
}
