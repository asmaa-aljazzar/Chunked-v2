<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class OverviewController extends Controller
{
    public function index()
    {
        $recentUsers = User::query()
            ->latest('created_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        return response()->json([
            'total_users' => User::count(),
            'new_registrations' => User::where('created_at', '>=', now()->subDays(7))->count(),
            'recent_users' => $recentUsers,
            // defines last_activity in the sessions table.
            'active_users' => DB::table('sessions')
                ->whereNotNull('user_id')
                ->where('last_activity', '>=', now()->subDay()->timestamp)
                ->distinct()
                ->count('user_id'),
        ]);
    }
}

// last_activity is stored as a Unix timestamp,
//  so ->timestamp gives the cutoff in the same format.
//  whereNotNull() skips guest sessions, and distinct() counts each signed-in user once.
