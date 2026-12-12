<?php

namespace App\Http\Controllers\Tasks;

use App\Http\Controllers\Controller;
use App\Services\GoalTaskSuggestionService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GoalTaskSuggestionController extends Controller
{
    public function __invoke(Request $request, GoalTaskSuggestionService $service)
    {
        $data = $request->validate([
            'goal_id' => ['nullable', 'integer', Rule::exists('goals', 'id')->where('user_id', $request->user()->id)->where('is_archive', 0)->whereNull('completed_at')],
            'planned_date' => ['required', 'date_format:Y-m-d'],
            'chunk_id' => ['present', 'nullable', 'integer'],
            'work_text' => ['required', 'string', 'min:10', 'max:4000'],
        ]);

        return response()->json($service->suggest($request->user(), $data));
    }
}
