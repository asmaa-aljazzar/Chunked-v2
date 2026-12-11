<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class HabitFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_new_habit_can_backfill_yesterday_and_new_daily_targets_are_whole_numbers(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 9)->setTime(12, 0));
        $user = User::factory()->create(['role' => 'user']);
        $draft = ['title' => 'Read', 'weekdays' => [3], 'unit' => 'pages', 'daily_target' => 3];
        $this->actingAs($user)->postJson('/api/habits', [...$draft, 'daily_target' => 1.5])
            ->assertUnprocessable()->assertJsonValidationErrors('daily_target');
        $id = $this->postJson('/api/habits', $draft)->assertCreated()->json('id');
        $url = "/api/habits/{$id}/check-in";
        $this->putJson($url, ['date' => '2026-12-07', 'amount' => 3])->assertConflict();
        $this->putJson($url, ['date' => '2026-12-08', 'amount' => 5])->assertOk()
            ->assertJsonPath('completion.completed_count', 5)->assertJsonPath('completion.target_count', 3);
        $this->putJson($url, ['date' => '2026-12-09', 'amount' => 4])->assertOk()
            ->assertJsonPath('completions_count', 2);

        $model = $user->habits()->findOrFail($id);
        $model->daily_target = 1.5;
        $model->save();
        $this->patchJson("/api/habits/{$id}", [...$draft, 'daily_target' => 1.5])
            ->assertOk()->assertJsonPath('daily_target', 1.5);
        $this->patchJson("/api/habits/{$id}", [...$draft, 'daily_target' => 1.7])
            ->assertUnprocessable()->assertJsonValidationErrors('daily_target');
    }

    public function test_habit_and_day_streaks_respect_their_separate_rules(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 7)->setTime(12, 0));
        $user = User::factory()->create(['role' => 'user']);
        $this->actingAs($user)->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 0);
        $habit = $this->postJson('/api/habits', ['title' => 'Study', 'weekdays' => [1, 3]])
            ->assertCreated()->json('id');
        $this->putJson("/api/habits/{$habit}/check-in", ['date' => '2026-12-07', 'amount' => 1])
            ->assertOk()->assertJsonPath('streak', 1);
        $this->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 1);
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 8)->setTime(12, 0));
        $this->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 1)->assertJsonPath('completed_today', false);
        $user->tasks()->create(['title' => 'Task', 'completed_at' => now()]);
        $this->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 2);
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 9)->setTime(12, 0));
        $this->putJson("/api/habits/{$habit}/check-in", ['date' => '2026-12-09', 'amount' => 1])
            ->assertOk()->assertJsonPath('streak', 2);
        $this->getJson('/api/habits')->assertOk()->assertJsonPath('habits.0.streak', 2);
        $this->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 3);
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 11)->setTime(12, 0));
        $this->postJson('/api/activity/visit')->assertOk()->assertJsonPath('streak', 0);
    }

    public function test_advice_uses_the_users_saved_goal_energy_and_reflection(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [['content' => ['parts' => [['text' => '{"tip":"Keep one small morning habit."}']]]]],
        ])]);
        $user = User::factory()->create(['role' => 'user']);
        $this->actingAs($user)->putJson('/api/habits/intention', ['intention' => 'Make space to study'])
            ->assertOk()->assertJsonPath('intention', 'Make space to study');
        $this->putJson('/api/habits/energy', ['energy' => 'low', 'note' => 'My mornings have been busy'])
            ->assertOk()->assertJsonPath('note', 'My mornings have been busy');
        $this->getJson('/api/habits')->assertOk()->assertJsonPath('intention', 'Make space to study');
        $this->postJson('/api/habits/advice')->assertOk()->assertJsonPath('tip', 'Keep one small morning habit.');
        Http::assertSent(function ($request) {
            $context = json_decode($request['contents'][0]['parts'][0]['text'], true);

            return $context['intention'] === 'Make space to study'
                && $context['check_in_today']['energy'] === 'low'
                && $context['check_in_today']['note'] === 'My mornings have been busy';
        });
    }

    public function test_week_view_spans_months_and_keeps_separate_goals(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 1)->setTime(12, 0));
        $user = User::factory()->create(['role' => 'user']);
        $draft = ['title' => 'Bike ride', 'weekdays' => [0, 1, 2, 3, 4, 5, 6],
            'symbol' => '🚴', 'weekly_goal' => 3, 'monthly_goal' => 12];
        $this->actingAs($user)->postJson('/api/habits', [...$draft, 'weekly_goal' => 8])
            ->assertUnprocessable()->assertJsonValidationErrors('weekly_goal');
        $this->postJson('/api/habits', [...$draft, 'symbol' => 'unknown'])
            ->assertUnprocessable()->assertJsonValidationErrors('symbol');
        $this->travelTo(now('Asia/Amman')->setDate(2026, 11, 29)->setTime(12, 0));
        $id = $this->postJson('/api/habits', $draft)->assertCreated()
            ->assertJsonPath('weekly_goal', 3)->assertJsonPath('monthly_goal', 12)->assertJsonPath('symbol', '🚴')->json('id');
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 7)->setTime(12, 0));
        foreach (['2026-11-29', '2026-11-30', '2026-12-06', '2026-12-07'] as $date) {
            $this->putJson("/api/habits/{$id}/check-in", ['date' => $date, 'amount' => 1])->assertOk();
        }
        $this->getJson('/api/habits?week=2026-12-03')->assertOk()
            ->assertJsonPath('week', '2026-11-30')->assertJsonPath('month', null)
            ->assertJsonCount(2, 'habits.0.completions')
            ->assertJsonFragment(['completed_on' => '2026-11-30'])
            ->assertJsonFragment(['completed_on' => '2026-12-06']);
        $this->getJson('/api/habits?month=2026-12')->assertOk()
            ->assertJsonPath('month', '2026-12')->assertJsonCount(2, 'habits.0.completions');
    }

    public function test_monthly_measured_progress_keeps_its_original_target_and_unit(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 11, 30)->setTime(12, 0));
        $owner = User::factory()->create(['role' => 'user']);
        $rhythm = $owner->day_structures()->create(['name' => 'Daily', 'type' => 'custom']);
        $owner->active_day_structure()->associate($rhythm)->save();
        $chunk = $rhythm->chunks()->create(['name' => 'Morning', 'sort_order' => 0]);
        $draft = ['title' => 'Read', 'weekdays' => [0, 1, 2, 3, 4, 5, 6], 'daily_target' => 3, 'unit' => 'pages',
            'add_to_day' => true, 'planned_time' => '08:30', 'chunk_id' => $chunk->id,
            'color' => '#7b412c', 'symbol' => '📚', 'animated' => false, 'monthly_goal' => 15];
        $id = $this->actingAs($owner)->postJson('/api/habits', $draft)->assertCreated()
            ->assertJsonPath('chunk_id', $chunk->id)->assertJsonPath('color', '#7b412c')->assertJsonPath('animated', false)->json('id');
        $url = "/api/habits/{$id}/check-in";
        $this->putJson($url, ['date' => '2026-11-30', 'amount' => 3])->assertOk()->assertJsonPath('completions_count', 1);

        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 11)->setTime(12, 0));
        $this->putJson($url, ['date' => '2026-12-10', 'amount' => 1.5])->assertOk()
            ->assertJsonPath('completion.completed_count', 1.5)->assertJsonPath('completions_count', 1);
        $this->patchJson("/api/habits/{$id}", [...$draft, 'daily_target' => 20, 'unit' => 'minutes'])->assertOk();
        $this->putJson($url, ['date' => '2026-12-10', 'amount' => 3])->assertOk()
            ->assertJsonPath('completion.target_count', 3)->assertJsonPath('completion.unit', 'pages')->assertJsonPath('completions_count', 2);
        $this->getJson('/api/habits?month=2026-12')->assertOk()->assertJsonCount(1, 'habits.0.completions')
            ->assertJsonPath('habits.0.completions.0.completed_on', '2026-12-10')
            ->assertJsonPath('chunks.0.id', $chunk->id);
        $this->getJson('/api/habits?month=2026-11')->assertOk()->assertJsonCount(1, 'habits.0.completions')
            ->assertJsonPath('habits.0.completions.0.completed_on', '2026-11-30');
        $this->putJson($url, ['date' => '2026-12-12', 'amount' => 1])->assertConflict();
        $this->putJson($url, ['date' => '2026-11-28', 'amount' => 1])->assertConflict();
    }

    public function test_ai_can_choose_only_an_approved_icon(): void
    {
        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'test-model']);
        Http::fake(['generativelanguage.googleapis.com/*' => Http::sequence()
            ->push(['candidates' => [['content' => ['parts' => [['text' => 'read']]]]]])
            ->push(['candidates' => [['content' => ['parts' => [['text' => 'anything-else']]]]]])]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->postJson('/api/habits/icon', ['title' => 'Read three pages'])
            ->assertOk()->assertJsonPath('symbol', 'read');
        $this->postJson('/api/habits/icon', ['title' => 'Unknown action'])
            ->assertOk()->assertJsonPath('symbol', null);
    }

    public function test_habits_can_be_created_edited_archived_and_restored_by_their_owner(): void
    {
        $this->getJson('/api/habits')->assertUnauthorized();
        $owner = User::factory()->create(['role' => 'user']);
        $other = User::factory()->create(['role' => 'user']);
        $draft = ['title' => 'Read', 'description' => 'One page', 'weekdays' => [1, 4]];
        $id = $this->actingAs($owner)->postJson('/api/habits', $draft)->assertCreated()
            ->assertJsonPath('weekdays', [1, 4])->json('id');

        $this->actingAs($other)->getJson('/api/habits')->assertOk()->assertJsonPath('habits', []);
        $this->patchJson("/api/habits/{$id}", ['archived' => true])->assertNotFound();

        $this->actingAs($owner)->patchJson("/api/habits/{$id}", [...$draft, 'weekdays' => []])
            ->assertUnprocessable()->assertJsonValidationErrors('weekdays');
        $this->patchJson("/api/habits/{$id}", [...$draft, 'title' => 'Read after lunch'])
            ->assertOk()->assertJsonPath('title', 'Read after lunch');
        $archived = $this->patchJson("/api/habits/{$id}", ['archived' => true])->assertOk()->json('archived_at');
        $this->assertNotNull($archived);
        $this->patchJson("/api/habits/{$id}", ['archived' => false])->assertOk()->assertJsonPath('archived_at', null);
    }

    public function test_checking_in_is_idempotent_and_preserved_by_editing_and_archiving(): void
    {
        $this->travelTo(now('Asia/Amman')->setDate(2026, 12, 10)->setTime(12, 0));
        $owner = User::factory()->create(['role' => 'user']);
        $draft = ['title' => 'Walk', 'weekdays' => [4]];
        $id = $this->actingAs($owner)->postJson('/api/habits', $draft)->assertCreated()->json('id');
        $checkIn = ['date' => '2026-12-10', 'completed' => true];
        $url = "/api/habits/{$id}/check-in";

        $this->putJson($url, [...$checkIn, 'date' => '2026-12-11'])->assertConflict();
        $this->putJson($url, $checkIn)->assertOk()->assertJsonPath('checked_in_today', true);
        $this->putJson($url, $checkIn)->assertOk()->assertJsonPath('completions_count', 1);
        $this->patchJson("/api/habits/{$id}", [...$draft, 'weekdays' => [5]])
            ->assertOk()->assertJsonPath('checked_in_today', true);
        $this->patchJson("/api/habits/{$id}", ['archived' => true])->assertOk()->assertJsonPath('completions_count', 1);
        $this->putJson($url, $checkIn)->assertNotFound();
        $this->patchJson("/api/habits/{$id}", ['archived' => false])->assertOk()->assertJsonPath('completions_count', 1);
        $this->putJson($url, [...$checkIn, 'completed' => false])->assertOk()->assertJsonPath('completions_count', 0);
        $this->putJson($url, $checkIn)->assertConflict();
        $this->assertDatabaseCount('habit_completions', 0);
    }
}
