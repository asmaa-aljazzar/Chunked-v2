<?php

namespace App\Http\Controllers\Goals;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GoalController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(['goals' => $request->user()->goals()
            ->with(['tasks' => fn ($query) => $query->with('chunk')->orderByDesc('planned_date')->orderBy('id')])
            ->latest()->get()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);
        $goal = $request->user()->goals()->create($data);
        return response()->json($goal->load('tasks'), 201);
    }

    public function update(Request $request, string $goal)
    {
        $data = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'completed_at' => ['sometimes', 'nullable', 'date'],
            'is_archive' => ['sometimes', 'boolean'],
        ]);
        return DB::transaction(function () use ($request, $goal, $data) {
            $model = $request->user()->goals()->lockForUpdate()->findOrFail($goal);
            $wasComplete = $model->completed_at !== null;
            $model->update($data);

            return response()->json([
                ...$model->load(['tasks.chunk'])->toArray(),
                'completed_now' => ! $wasComplete && $model->completed_at !== null,
            ]);
        });
    }
}
