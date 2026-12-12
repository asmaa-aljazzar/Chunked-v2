<?php

namespace App\Http\Controllers;

use App\Services\AiUsageService;
use Illuminate\Http\Request;

class AiUsageController extends Controller
{
    public function __invoke(Request $request, AiUsageService $usage)
    {
        return response()->json(['usage' => $usage->status($request->user())]);
    }
}
