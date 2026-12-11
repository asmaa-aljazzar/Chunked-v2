<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DayTaskReviewTest extends TestCase
{
    use RefreshDatabase;

    public function test_marking_overdue_tasks_done_keeps_their_original_day_and_chunk(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 11)->setTime(12, 0));
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->day_structures()->create(['name' => 'Weekday', 'type' => 'custom']);
        $chunk = $rhythm->chunks()->create(['name' => 'Morning']);
        $first = $user->tasks()->create(['title' => 'First', 'planned_date' => '2026-12-09', 'chunk_id' => $chunk->id]);
        $second = $user->tasks()->create(['title' => 'Second', 'planned_date' => '2026-12-10']);
        $today = $user->tasks()->create(['title' => 'Today', 'planned_date' => '2026-12-11']);
        $this->actingAs($user)->patchJson('/api/tasks/review', ['tasks' => [
            ['id' => $first->id, 'mark_done' => true], ['id' => $today->id, 'mark_done' => true],
        ]])->assertConflict();
        $this->assertNull($first->fresh()->completed_at);

        $this->patchJson('/api/tasks/review', ['tasks' => [
            ['id' => $first->id, 'mark_done' => true], ['id' => $second->id, 'mark_done' => true],
        ]])->assertOk()->assertJsonPath('tasks.0.chunk_id', $chunk->id)->assertJsonCount(2, 'tasks');
        $this->assertNotNull($first->fresh()->completed_at);
        $this->assertNotNull($second->fresh()->completed_at);
        $this->assertSame('2026-12-09', $first->fresh()->planned_date->toDateString());
        $this->assertSame('2026-12-10', $second->fresh()->planned_date->toDateString());
        $this->getJson('/api/tasks?planned_date=2026-12-09&overdue_before=2026-12-11')
            ->assertOk()->assertJsonPath('tasks.0.id', $first->id)->assertJsonCount(0, 'overdue_tasks');
    }

    public function test_rollover_keeps_one_task_with_its_chunk_and_stops_after_completion_or_unpinning(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->day_structures()->create(['name' => 'Weekday', 'type' => 'custom']);
        $chunk = $rhythm->chunks()->create(['name' => 'Morning']);
        $user->active_day_structure()->associate($rhythm)->save();
        $pinned = $user->tasks()->create([
            'title' => 'Keep working', 'planned_date' => '2026-12-08', 'pinned' => true, 'chunk_id' => $chunk->id,
        ]);
        $overdue = $user->tasks()->create(['title' => 'Review me', 'planned_date' => '2026-12-09']);
        $unpinned = $user->tasks()->create(['title' => 'Unpin me', 'planned_date' => '2026-12-10', 'pinned' => true]);
        $foreign = User::factory()->create(['role' => 'user'])->tasks()->create([
            'title' => 'Private', 'planned_date' => '2026-12-08', 'pinned' => true,
        ]);

        $this->actingAs($user)->getJson('/api/tasks?overdue_before=2026-12-10')
            ->assertOk()->assertJsonCount(1, 'overdue_tasks')->assertJsonPath('overdue_tasks.0.id', $overdue->id);
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $this->postJson('/api/tasks/carry-pinned', ['today' => '2026-12-10'])->assertNoContent();
        }
        $this->getJson('/api/tasks?planned_date=2026-12-10')
            ->assertOk()->assertJsonCount(2, 'tasks')->assertJsonPath('tasks.0.id', $pinned->id)
            ->assertJsonPath('tasks.0.chunk_id', $chunk->id);
        $this->assertSame('2026-12-08', $foreign->fresh()->planned_date->toDateString());

        $this->patchJson("/api/tasks/{$pinned->id}", ['completed_at' => now()->toIso8601String()])
            ->assertOk()->assertJsonPath('pinned', false);
        $this->patchJson("/api/tasks/{$unpinned->id}", ['pinned' => false])->assertOk();
        $this->postJson('/api/tasks/carry-pinned', ['today' => '2026-12-11'])->assertNoContent();
        $this->getJson('/api/tasks?planned_date=2026-12-11&overdue_before=2026-12-11')
            ->assertOk()->assertJsonCount(0, 'tasks')->assertJsonCount(2, 'overdue_tasks')
            ->assertJsonPath('overdue_tasks.0.id', $unpinned->id);
    }

    public function test_bulk_review_validates_ownership_and_keeps_unscheduled_tasks_recoverable(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $other = User::factory()->create(['role' => 'user']);
        $input = ['title' => 'Review task', 'planned_date' => '2026-12-09'];
        $keep = $user->tasks()->create($input);
        $remove = $user->tasks()->create($input);
        $foreign = $other->tasks()->create($input);

        $this->actingAs($user)->patchJson('/api/tasks/review', ['tasks' => [
            ['id' => $keep->id, 'planned_date' => null],
            ['id' => $foreign->id, 'delete' => true],
        ]])->assertNotFound();
        $this->assertSame('2026-12-09', $keep->fresh()->planned_date->toDateString());

        $this->patchJson('/api/tasks/review', ['tasks' => [
            ['id' => $keep->id, 'planned_date' => null, 'chunk_id' => null, 'pinned' => false],
            ['id' => $remove->id, 'delete' => true],
        ]])->assertOk()->assertJsonPath('tasks.0.planned_date', null)->assertJsonPath('deleted_ids.0', $remove->id);
        $this->assertSoftDeleted('tasks', ['id' => $remove->id]);
        $this->getJson('/api/tasks?planned_date=2026-12-10&overdue_before=2026-12-10')
            ->assertOk()->assertJsonCount(0, 'overdue_tasks')->assertJsonPath('unscheduled_tasks.0.id', $keep->id);
        $this->patchJson('/api/tasks/review', ['tasks' => [
            ['id' => $keep->id, 'planned_date' => '2026-12-10', 'pinned' => true],
        ]])->assertOk()->assertJsonPath('tasks.0.pinned', true);
        $this->postJson('/api/tasks/carry-pinned', ['today' => '2026-12-11'])->assertNoContent();
        $this->assertSame('2026-12-11', $keep->fresh()->planned_date->toDateString());
    }
}
