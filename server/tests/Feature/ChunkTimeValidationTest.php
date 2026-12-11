<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ChunkTimeValidationTest extends TestCase
{
    use RefreshDatabase;

    private function setupRhythm(): array
    {
        $user = User::factory()->create(['role' => 'user']);
        $this->actingAs($user);
        $rhythm = $user->day_structures()->create(['name' => 'Weekday', 'type' => 'custom']);
        $chunk = $rhythm->chunks()->create(['name' => 'Morning', 'start_time' => '08:00', 'end_time' => '10:00']);
        return [$rhythm, $chunk];
    }

    public function test_bulk_overlap_is_rejected_without_mutating_or_removing_chunks(): void
    {
        [$rhythm, $first] = $this->setupRhythm();
        $second = $rhythm->chunks()->create(['name' => 'Afternoon']);
        $this->patchJson("/api/day-structures/$rhythm->id/chunks", ['chunks' => [
            ['id' => $first->id, 'name' => 'Changed', 'start_time' => '08:00', 'end_time' => '12:00'],
            ['id' => null, 'name' => 'Exercise', 'start_time' => '11:00', 'end_time' => '13:00'],
        ]])->assertUnprocessable()->assertJsonValidationErrors(['chunks.0.start_time', 'chunks.1.start_time']);
        $this->assertSame('Morning', $first->refresh()->name);
        $this->assertNull($second->refresh()->deleted_at);
        $this->assertSame(2, $rhythm->chunks()->count());
    }

    public function test_bulk_adjacent_and_untimed_chunks_can_be_saved(): void
    {
        [$rhythm, $first] = $this->setupRhythm();
        $this->patchJson("/api/day-structures/$rhythm->id/chunks", ['chunks' => [
            ['id' => $first->id, 'name' => 'Morning', 'start_time' => '08:00', 'end_time' => '10:00'],
            ['id' => null, 'name' => 'Classes', 'start_time' => '10:00', 'end_time' => '12:00'],
            ['id' => null, 'name' => 'Evening', 'start_time' => null, 'end_time' => null],
        ]])->assertOk()->assertJsonCount(3, 'day_structure.chunks');
    }

    public function test_single_create_update_and_partial_update_enforce_overlap(): void
    {
        [$rhythm, $first] = $this->setupRhythm();
        $base = "/api/day-structures/$rhythm->id/chunks";
        $this->postJson($base, ['name' => 'Overlap', 'start_time' => '09:00', 'end_time' => '11:00'])->assertUnprocessable();
        $id = $this->postJson($base, ['name' => 'Classes', 'start_time' => '10:00', 'end_time' => '12:00'])->assertCreated()->json('id');
        $this->patchJson("$base/$id", ['start_time' => '09:00'])->assertUnprocessable();
        $this->patchJson("$base/$first->id", ['name' => 'Renamed'])->assertOk();
        $this->patchJson("$base/$id", ['start_time' => null])->assertUnprocessable()->assertJsonValidationErrors('start_time');
        $this->patchJson("$base/$id", ['start_time' => null, 'end_time' => null])->assertOk();
    }

    public function test_overnight_ranges_are_valid_but_cannot_overlap_morning(): void
    {
        [$rhythm] = $this->setupRhythm();
        $base = "/api/day-structures/$rhythm->id/chunks";
        $this->postJson($base, ['name' => 'Night', 'start_time' => '22:00', 'end_time' => '02:00'])->assertCreated();
        $this->postJson($base, ['name' => 'Early', 'start_time' => '01:00', 'end_time' => '03:00'])->assertUnprocessable();
        $this->postJson($base, ['name' => 'Late', 'start_time' => '23:00', 'end_time' => '23:30'])->assertUnprocessable();
        $this->postJson($base, ['name' => 'Dawn', 'start_time' => '02:00', 'end_time' => '08:00'])->assertCreated();
    }

    public function test_incomplete_zero_length_and_invalid_times_are_rejected(): void
    {
        [$rhythm] = $this->setupRhythm();
        $base = "/api/day-structures/$rhythm->id/chunks";
        $this->postJson($base, ['name' => 'Missing end', 'start_time' => '12:00'])->assertUnprocessable()->assertJsonValidationErrors('end_time');
        $this->postJson($base, ['name' => 'Empty range', 'start_time' => '12:00', 'end_time' => '12:00'])->assertUnprocessable();
        $this->postJson($base, ['name' => 'Invalid', 'start_time' => '25:00', 'end_time' => '12:00'])->assertUnprocessable();
    }

    public function test_new_rhythm_cannot_bypass_time_validation(): void
    {
        [$rhythm] = $this->setupRhythm();
        $this->postJson('/api/day-structures', ['name' => 'Invalid rhythm', 'chunks' => [
            ['name' => 'A', 'start_time' => '08:00', 'end_time' => '10:00'],
            ['name' => 'B', 'start_time' => '09:00', 'end_time' => '11:00'],
        ]])->assertUnprocessable();
        $this->assertSame(1, $rhythm->user->day_structures()->count());
    }
}
