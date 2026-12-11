<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActiveDayStructureTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_rhythm_requires_authentication(): void
    {
        $this->getJson('/api/day-structures/active')->assertUnauthorized();
    }

    public function test_saved_rhythm_cards_include_ordered_chunks_for_inactive_owned_rhythms(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $school = $user->day_structures()->create(['name' => 'School day', 'type' => 'school']);
        $school->chunks()->create(['name' => 'Classes', 'sort_order' => 2]);
        $school->chunks()->create(['name' => 'Before school', 'sort_order' => 1]);
        $other = User::factory()->create(['role' => 'user']);
        $other->day_structures()->create(['name' => 'Private rhythm', 'type' => 'custom']);

        $this->actingAs($user)->getJson('/api/day-structures')
            ->assertOk()
            ->assertJsonCount(1, 'day_structures')
            ->assertJsonPath('day_structures.0.id', $school->id)
            ->assertJsonPath('day_structures.0.chunks.0.name', 'Before school')
            ->assertJsonPath('day_structures.0.chunks.1.name', 'Classes')
            ->assertJsonPath('active_day_structure', null);
    }

    public function test_deleting_an_active_rhythm_preserves_its_tasks_and_unassigns_them(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->day_structures()->create(['name' => 'School day', 'type' => 'school']);
        $chunk = $rhythm->chunks()->create(['name' => 'Classes']);
        $task = $user->tasks()->create([
            'title' => 'Review notes', 'planned_date' => '2026-12-10',
            'chunk_id' => $chunk->id, 'chunk_name_snapshot' => $chunk->name,
        ]);
        $user->active_day_structure()->associate($rhythm)->save();
        $other = User::factory()->create(['role' => 'user']);

        $this->actingAs($other)->deleteJson("/api/day-structures/{$rhythm->id}")->assertNotFound();
        $this->actingAs($user)->deleteJson("/api/day-structures/{$rhythm->id}")->assertNoContent();

        $this->assertNull($user->fresh()->active_day_structure_id);
        $this->assertNull($task->fresh()->chunk_id);
        $this->assertSame('Classes', $task->fresh()->chunk_name_snapshot);
        $this->assertDatabaseMissing('day_structures', ['id' => $rhythm->id]);
        $this->assertDatabaseMissing('chunks', ['id' => $chunk->id]);
    }

    public function test_active_rhythm_returns_only_owned_data_with_ordered_chunks(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $rhythm = $user->day_structures()->create(['name' => 'Weekday', 'type' => 'custom']);
        $rhythm->chunks()->create(['name' => 'Evening', 'sort_order' => 2]);
        $rhythm->chunks()->create(['name' => 'Morning', 'sort_order' => 1]);

        $this->actingAs($user)->getJson('/api/day-structures/active')
            ->assertOk()
            ->assertExactJson(['active_day_structure' => null]);

        $user->active_day_structure()->associate($rhythm)->save();

        $this->getJson('/api/day-structures/active')
            ->assertOk()
            ->assertJsonPath('active_day_structure.id', $rhythm->id)
            ->assertJsonPath('active_day_structure.chunks.0.name', 'Morning')
            ->assertJsonPath('active_day_structure.chunks.1.name', 'Evening');

        $other = User::factory()->create(['role' => 'user']);
        $other->active_day_structure()->associate($rhythm)->save();

        $this->actingAs($other)->getJson('/api/day-structures/active')
            ->assertOk()
            ->assertExactJson(['active_day_structure' => null]);
    }
}
