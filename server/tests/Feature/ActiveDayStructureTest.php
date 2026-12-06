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

    public function test_active_rhythm_returns_only_owned_data_with_ordered_chunks(): void
    {
        $user = User::factory()->create();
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

        $other = User::factory()->create();
        $other->active_day_structure()->associate($rhythm)->save();

        $this->actingAs($other)->getJson('/api/day-structures/active')
            ->assertOk()
            ->assertExactJson(['active_day_structure' => null]);
    }
}
