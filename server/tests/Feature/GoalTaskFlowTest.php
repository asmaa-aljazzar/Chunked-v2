<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoalTaskFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_a_new_goal_completion_reports_a_celebration(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $goal = $user->goals()->create(['title' => 'Finish the portfolio']);
        $url = "/api/goals/{$goal->id}";
        $this->actingAs($user)->patchJson($url, ['completed_at' => now()->toIso8601String()])
            ->assertOk()->assertJsonPath('completed_now', true);
        $this->patchJson($url, ['completed_at' => now()->toIso8601String()])
            ->assertOk()->assertJsonPath('completed_now', false);
        $this->patchJson($url, ['completed_at' => null])->assertOk()->assertJsonPath('completed_now', false);
    }

    private function fakeIdeas(array $ideas): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model', 'services.gemini.daily_limit' => 5]);
        Http::preventStrayRequests();
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['finishReason' => 'STOP', 'content' => ['parts' => [['text' => json_encode(['suggestions' => $ideas])]]]]],
        ])]);
    }

    private function idea(string $title): array
    {
        return ['title' => $title, 'description' => 'Practice with a small example.', 'reason' => 'Builds on your React learning goal.', 'priority' => 'medium'];
    }

    public function test_goals_and_ideas_require_authentication(): void
    {
        $this->getJson('/api/goals')->assertUnauthorized();
        $this->postJson('/api/tasks/ideas', [])->assertUnauthorized();
    }

    public function test_goal_lifecycle_and_privacy(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $id = $this->actingAs($user)->postJson('/api/goals', ['title' => 'Learn React'])
            ->assertCreated()->json('id');
        $this->patchJson("/api/goals/$id", ['completed_at' => now()->toIso8601String(), 'is_archive' => true])
            ->assertOk()->assertJsonPath('is_archive', true);
        $this->patchJson("/api/goals/$id", ['completed_at' => null, 'is_archive' => false])
            ->assertOk()->assertJsonPath('completed_at', null)->assertJsonPath('is_archive', false);
        $this->getJson('/api/goals')->assertOk()->assertJsonCount(1, 'goals');
        $other = User::factory()->create(['role' => 'user']);
        $this->actingAs($other)->getJson('/api/goals')->assertJsonCount(0, 'goals');
        $this->patchJson("/api/goals/$id", ['title' => 'Changed'])->assertNotFound();
    }

    public function test_goal_links_are_private_and_survive_partial_task_updates(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $goal = $user->goals()->create(['title' => 'Learn React']);
        $foreign = User::factory()->create(['role' => 'user'])->goals()->create(['title' => 'Private goal']);
        $input = ['title' => 'Practice routing', 'planned_date' => '2026-12-09', 'goal_id' => $goal->id];
        $id = $this->actingAs($user)->postJson('/api/tasks', $input)->assertCreated()->assertJsonPath('goal_id', $goal->id)->json('id');
        $this->patchJson("/api/tasks/$id", ['priority' => 'high'])->assertOk()->assertJsonPath('goal_id', $goal->id);
        $this->postJson('/api/tasks', [...$input, 'goal_id' => $foreign->id])->assertUnprocessable()->assertJsonValidationErrors('goal_id');
        $this->patchJson("/api/tasks/$id", ['goal_id' => null])->assertOk()->assertJsonPath('goal_id', null);
    }

    public function test_ideas_use_owned_history_filter_duplicates_and_save_only_on_request(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $goal = $user->goals()->create(['title' => 'Learn React']);
        $user->tasks()->create(['title' => 'Create a parent route', 'goal_id' => $goal->id, 'planned_date' => '2026-12-08', 'completed_at' => now()]);
        User::factory()->create(['role' => 'user'])->tasks()->create(['title' => 'SECRET foreign task', 'planned_date' => '2026-12-09']);
        $this->fakeIdeas([$this->idea('Create a parent route'), $this->idea('Practice nested routes'), $this->idea('Practice nested routes')]);
        $response = $this->actingAs($user)->postJson('/api/tasks/ideas', ['goal_id' => $goal->id, 'planned_date' => '2026-12-09', 'chunk_id' => null]);
        $response->assertOk()->assertJsonCount(1, 'suggestions')->assertJsonPath('suggestions.0.title', 'Practice nested routes')
            ->assertJsonPath('suggestions.0.goal_id', $goal->id)->assertJsonPath('suggestions.0.chunk_id', null)->assertJsonPath('usage.used', 1);
        $this->assertSame(1, $user->tasks()->count());
        Http::assertSent(function ($request) {
            $context = json_decode($request['contents'][0]['parts'][0]['text'], true);
            return $context['goal']['title'] === 'Learn React' && count($context['goal_tasks_sample']) === 1
                && $context['goal_tasks_sample'][0]['completed'] === true && ! str_contains(json_encode($context), 'SECRET');
        });
        $this->postJson('/api/tasks', $response->json('suggestions.0'))->assertCreated()->assertJsonPath('goal_id', $goal->id);
    }

    public function test_ideas_keep_the_chunk_and_reject_inaccessible_destinations(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $goal = $user->goals()->create(['title' => 'Learn React']);
        $rhythm = $user->day_structures()->create(['name' => 'School', 'type' => 'custom']);
        $chunk = $rhythm->chunks()->create(['name' => 'After school']);
        $user->active_day_structure()->associate($rhythm)->save();
        $foreign = User::factory()->create(['role' => 'user'])->goals()->create(['title' => 'Private']);
        $this->fakeIdeas([$this->idea('Practice routing')]);
        $input = ['goal_id' => $goal->id, 'planned_date' => '2026-12-10', 'chunk_id' => $chunk->id];
        $this->actingAs($user)->postJson('/api/tasks/ideas', $input)->assertOk()->assertJsonPath('suggestions.0.chunk_id', $chunk->id);
        $this->postJson('/api/tasks/ideas', [...$input, 'goal_id' => $foreign->id])->assertUnprocessable();
        $goal->update(['is_archive' => true]);
        $this->postJson('/api/tasks/ideas', $input)->assertUnprocessable();
        $goal->update(['is_archive' => false, 'completed_at' => now()]);
        $this->postJson('/api/tasks/ideas', $input)->assertUnprocessable();
        $goal->update(['completed_at' => null]);
        $this->postJson('/api/tasks/ideas', [...$input, 'chunk_id' => 99999])->assertUnprocessable();
        Http::assertSentCount(1);
    }

    public function test_invalid_output_and_daily_quota(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $goal = $user->goals()->create(['title' => 'Learn React']);
        $this->fakeIdeas([['title' => 'Invalid output']]);
        config(['services.gemini.daily_limit' => 1]);
        $input = ['goal_id' => $goal->id, 'planned_date' => '2026-12-09', 'chunk_id' => null];
        $this->actingAs($user)->postJson('/api/tasks/ideas', $input)->assertStatus(502);
        $this->postJson('/api/tasks/ideas', $input)->assertStatus(429)->assertJsonPath('usage.remaining', 0);
        Http::assertSentCount(1);
        $this->assertSame(0, $user->tasks()->count());
    }

    public function test_suggestions_work_without_a_goal_and_consider_older_unfinished_tasks(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $task = $user->tasks()->create(['title' => 'Learn routing', 'description' => 'Practice nested React routes.', 'planned_date' => '2026-01-01']);
        $task->timestamps = false;
        $task->updated_at = now()->subDays(90);
        $task->save();
        $this->fakeIdeas([$this->idea('Build a nested route example')]);
        $input = ['planned_date' => '2026-12-09', 'chunk_id' => null];
        $this->actingAs($user)->postJson('/api/tasks/ideas', $input)
            ->assertOk()->assertJsonPath('suggestions.0.goal_id', null)->assertJsonPath('history.goal_tasks', 0);
        $response = $this->postJson('/api/tasks/ideas', [...$input, 'goal_id' => null])
            ->assertOk()->assertJsonPath('suggestions.0.goal_id', null);
        Http::assertSent(function ($request) {
            $context = json_decode($request['contents'][0]['parts'][0]['text'], true);
            return $context['goal'] === null && count($context['unfinished_task_sample']) === 1
                && $context['unfinished_task_sample'][0]['title'] === 'Learn routing'
                && $context['recent_task_sample'] === [];
        });
        $this->postJson('/api/tasks', $response->json('suggestions.0'))->assertCreated()->assertJsonPath('goal_id', null);
    }
}

