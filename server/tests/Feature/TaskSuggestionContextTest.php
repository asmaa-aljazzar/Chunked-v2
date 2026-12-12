<?php

namespace Tests\Feature;

use App\Models\Reflection;
use App\Models\User;
use App\Support\ActivityDays;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TaskSuggestionContextTest extends TestCase
{
    use RefreshDatabase;

    public function test_task_suggestions_include_explicit_energy_and_active_chunk_context(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::preventStrayRequests();
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->dayStructures()->create(['name' => 'Weekday', 'type' => 'custom']);
        $chunk = $rhythm->chunks()->create([
            'name' => 'Evening routine',
            'start_time' => '20:00',
            'end_time' => '21:00',
        ]);
        $user->activeDayStructure()->associate($rhythm)->save();
        $today = ActivityDays::today($user)->toDateString();
        $reflection = new Reflection();
        $reflection->forceFill(['from_date' => $today, 'to_date' => $today, 'energy' => 'low', 'note' => '']);
        $user->reflections()->save($reflection);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['finishReason' => 'STOP', 'content' => ['parts' => [['text' => json_encode([
                'summary' => 'Start with a short evening routine.',
                'chunk_id' => $chunk->id,
                'chunk_reason' => 'The evening routine matches this task.',
                'priority' => 'medium',
                'priority_reason' => 'No urgent deadline was provided.',
                'workload_level' => 'balanced',
                'workload_advice' => 'The day looks manageable.',
                'best_time' => 'Evening routine',
                'time_reason' => 'The task fits the evening chunk.',
                'time_evidence' => 'limited',
                'next_steps' => [],
            ])]]]]],
        ])]);

        $this->actingAs($user)->postJson('/api/tasks/suggestions', [
            'title' => 'Prepare for bed',
            'planned_date' => $today,
            'chunk_id' => $chunk->id,
            'priority' => 'medium',
        ])->assertOk()->assertJsonPath('suggestion.chunk_id', $chunk->id);

        Http::assertSent(function ($request) use ($today, $chunk) {
            $context = json_decode($request['contents'][0]['parts'][0]['text'], true);

            return $context['task']['planned_date'] === $today
                && $context['chunks'][0]['name'] === $chunk->name
                && $context['energy_history']['today'] === 'low'
                && $context['energy_history']['check_in_days'] === 1;
        });
    }
}
