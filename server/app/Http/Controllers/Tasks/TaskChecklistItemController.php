<?php

namespace App\Http\Controllers\Tasks;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskChecklistItemController extends Controller
{
    public function update(Request $request, string $task, string $item)
    {
        $data = $request->validate(['completed' => ['required', 'boolean']]);
        $task = $request->user()->tasks()->findOrFail($task);

        $task = DB::transaction(function () use ($task, $item, $data) {
            $task = Task::query()->whereKey($task->id)->lockForUpdate()->firstOrFail();
            $checklistItem = $task->checklistItems()->whereKey($item)->lockForUpdate()->firstOrFail();
            $checklistItem->completed_at = $data['completed'] ? ($checklistItem->completed_at ?? now()) : null;
            $checklistItem->save();

            $allComplete = ! $task->checklistItems()->whereNull('completed_at')->exists();
            $task->completed_at = $allComplete ? ($task->completed_at ?? now()) : null;
            if ($allComplete) $task->pinned = false;
            $task->save();
            return $task;
        });

        return response()->json($task->load(['chunk', 'goal', 'checklistItems']));
    }
}
