<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OverviewController extends Controller
{
    public function index()
    {
        $recentUsers = User::query()
            ->latest('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        $activeUsers = DB::table('sessions')
            ->whereNotNull('user_id')
            ->where('last_activity', '>=', now()->subDay()->timestamp)
            ->distinct()
            ->count('user_id');

        return response()->json([
            'total_users' => User::count(),
            'new_registrations' => User::where('created_at', '>=', now()->subDays(7))->count(),
            'recent_users' => $recentUsers,
            'active_users' => $activeUsers,
        ]);
    }
}