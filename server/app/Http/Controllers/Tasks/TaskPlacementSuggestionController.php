<?php

namespace App\Http\Controllers\Tasks;

use App\Http\Controllers\Controller;
use App\Services\TaskPlacementSuggestionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskPlacementSuggestionController extends Controller
{
    public function __invoke(Request $request, TaskPlacementSuggestionService $service): JsonResponse
    {
        $input = $request->validate([
            'task_ids' => ['required', 'array', 'list', 'max:100'],
            'task_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
            'today' => ['required', 'date_format:Y-m-d'],
        ], ['task_ids.max' => 'Select up to 100 tasks for AI placement.']);

        return response()->json($service->suggest($request->user(), $input['task_ids'], $input['today']));
    }
}
