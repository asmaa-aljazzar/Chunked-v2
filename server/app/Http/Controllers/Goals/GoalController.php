<?php

namespace App\Http\Controllers\Goals;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class GoalController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(['goals' => $request->user()->goals()
            ->with(['tasks' => fn ($query) => $query->with(['chunk', 'goal', 'checklistItems'])->orderByDesc('planned_date')->orderBy('id')])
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
                ...$model->load(['tasks.chunk', 'tasks.goal', 'tasks.checklistItems'])->toArray(),
                'completed_now' => ! $wasComplete && $model->completed_at !== null,
            ]);
        });
    }

    public function destroy(Request $request, string $goal)
    {
        $user = $request->user();
        $data = $request->validate([
            'task_action' => ['sometimes', Rule::in(['unassign', 'reassign'])],
            'target_goal_id' => ['required_if:task_action,reassign', 'nullable', 'integer', Rule::exists('goals', 'id')->where('user_id', $user->id)],
        ]);

        return DB::transaction(function () use ($user, $goal, $data) {
            $model = $user->goals()->lockForUpdate()->findOrFail($goal);
            $tasks = $model->tasks()->with('checklistItems')->lockForUpdate()->get();
            if ($tasks->isNotEmpty() && ! isset($data['task_action'])) {
                abort(422, 'Choose whether to unassign or reassign this goal’s tasks.');
            }
            $targetId = null;
            $target = null;
            if (($data['task_action'] ?? null) === 'reassign') {
                abort_if((int) $data['target_goal_id'] === (int) $model->id, 422, 'Choose a different goal.');
                $target = $user->goals()->findOrFail($data['target_goal_id']);
                $targetId = $target->id;
            }

            if ($tasks->isNotEmpty()) {
                $model->tasks()->update(['goal_id' => $targetId]);
            }
            $model->delete();

            $updatedTasks = $tasks->map(function ($task) use ($targetId, $target) {
                $task->goal_id = $targetId;
                $task->setRelation('goal', $target);
                return $task;
            });

            return response()->json(['id' => (int) $model->id, 'tasks' => $updatedTasks]);
        });
    }
}
