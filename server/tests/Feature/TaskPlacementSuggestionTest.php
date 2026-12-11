<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TaskPlacementSuggestionTest extends TestCase
{
    use RefreshDatabase;

    public function test_one_ai_request_previews_owned_tasks_without_moving_them(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model', 'services.gemini.daily_limit' => 1]);
        Http::preventStrayRequests();
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->day_structures()->create(['name' => 'School', 'type' => 'custom']);
        $user->active_day_structure()->associate($rhythm)->save();
        $chunk = $rhythm->chunks()->create(['name' => 'After school', 'start_time' => '15:00', 'end_time' => '17:00']);
        $first = $user->tasks()->create(['title' => 'Study', 'planned_date' => '2026-12-09']);
        $second = $user->tasks()->create(['title' => 'Read', 'planned_date' => '2026-12-09']);
        $user->tasks()->create(['title' => 'Existing work', 'planned_date' => '2026-12-10', 'chunk_id' => $chunk->id]);
        $placements = [['task_id' => $first->id, 'chunk_id' => $chunk->id], ['task_id' => $second->id, 'chunk_id' => null]];
        $this->fakePlacements($placements);

        $input = ['task_ids' => [$first->id, $second->id], 'today' => '2026-12-10'];
        $this->actingAs($user)->postJson('/api/tasks/placement-suggestions', $input)
            ->assertOk()->assertJsonPath('placements', $placements)->assertJsonPath('usage.used', 1);
        $this->assertSame('2026-12-09', $first->fresh()->planned_date->toDateString());
        $this->assertNull($first->fresh()->chunk_id);
        Http::assertSent(function ($request) {
            $context = json_decode($request['contents'][0]['parts'][0]['text'], true);

            return array_column($context['tasks'], 'title') === ['Study', 'Read']
                && $context['chunks'][0]['other_unfinished_tasks'] === 1;
        });
        $this->postJson('/api/tasks/placement-suggestions', $input)
            ->assertTooManyRequests()->assertJsonPath('code', 'daily_ai_limit_reached');
        Http::assertSentCount(1);
    }

    public function test_foreign_tasks_and_invalid_model_destinations_are_rejected(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::preventStrayRequests();
        $user = User::factory()->create(['role' => 'user']);
        $other = User::factory()->create(['role' => 'user']);
        $task = $user->tasks()->create(['title' => 'Mine', 'planned_date' => '2026-12-09']);
        $foreign = $other->tasks()->create(['title' => 'Private', 'planned_date' => '2026-12-09']);
        $input = ['task_ids' => [$task->id], 'today' => '2026-12-10'];

        $this->postJson('/api/tasks/placement-suggestions', $input)->assertUnauthorized();
        $this->actingAs($user)->postJson('/api/tasks/placement-suggestions', [
            ...$input, 'task_ids' => [$task->id, $foreign->id],
        ])->assertNotFound();
        Http::assertNothingSent();

        $this->fakePlacements([['task_id' => $task->id, 'chunk_id' => 999]]);
        $this->postJson('/api/tasks/placement-suggestions', $input)->assertStatus(502);
        $this->assertNull($task->fresh()->chunk_id);
    }

    public function test_provider_unavailability_falls_back_with_one_quota_charge(): void
    {
        config([
            'services.gemini.key' => 'test-key',
            'services.gemini.model' => 'test-model',
            'services.gemini.fallback_model' => 'fallback-model',
            'services.gemini.daily_limit' => 1,
        ]);
        $user = User::factory()->create(['role' => 'user']);
        $task = $user->tasks()->create(['title' => 'Read', 'planned_date' => '2026-12-09']);
        $placements = [['task_id' => $task->id, 'chunk_id' => null]];
        Http::preventStrayRequests();
        Http::fake([
            '*/test-model:generateContent' => Http::response([], 503),
            '*/fallback-model:generateContent' => Http::response([
                'candidates' => [['finishReason' => 'STOP', 'content' => [
                    'parts' => [['text' => json_encode(['placements' => $placements])]],
                ]]],
            ]),
        ]);

        $this->actingAs($user)->postJson('/api/tasks/placement-suggestions', [
            'task_ids' => [$task->id],
            'today' => '2026-12-10',
        ])->assertOk()->assertJsonPath('placements', $placements)->assertJsonPath('usage.used', 1);

        Http::assertSentCount(2);
        Http::assertSent(fn ($request) => str_contains($request->url(), '/fallback-model:')
            && ! isset($request['generationConfig']['responseMimeType'])
            && ! isset($request['generationConfig']['responseSchema'])
            && str_contains($request['systemInstruction']['parts'][0]['text'], '"placements"'));
    }

    private function fakePlacements(array $placements): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['finishReason' => 'STOP', 'content' => [
                'parts' => [['text' => json_encode(['placements' => $placements])]],
            ]]],
        ])]);
    }
}
