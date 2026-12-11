<?php

namespace App\Http\Controllers\Rhythm;

use App\Http\Controllers\Controller;
use App\Models\DayStructure;
use App\Support\ChunkTimes;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ChunkController extends Controller
{
    public function saveAll(Request $request, string $day_structure)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);
        $data = $request->validate([
            'chunks' => ['required', 'array', 'list', 'min:1', 'max:30'],
            'chunks.*.id' => ['present', 'nullable', 'integer', 'distinct:ignore_case'],
            'chunks.*.name' => ['required', 'string', 'max:255'],
            'chunks.*.start_time' => ['nullable', 'date_format:H:i'],
            'chunks.*.end_time' => ['nullable', 'date_format:H:i'],
        ]);

        return DB::transaction(function () use ($request, $rhythm, $data) {
            // Serialize bulk edits to the same rhythm.
            DayStructure::whereKey($rhythm->id)->lockForUpdate()->firstOrFail();
            $existing = $rhythm->chunks()->get()->keyBy('id');
            $ids = collect($data['chunks'])->pluck('id')->filter(fn ($id) => $id !== null);
            abort_if($ids->contains(fn ($id) => ! $existing->has($id)), 422, 'Every chunk must belong to this day rhythm.');
            ChunkTimes::validate($data['chunks']);

            foreach ($data['chunks'] as $index => $chunk) {
                $fields = [
                    'name' => $chunk['name'], 'start_time' => $chunk['start_time'] ?? null,
                    'end_time' => $chunk['end_time'] ?? null, 'sort_order' => $index + 1,
                ];
                if ($chunk['id'] === null) $rhythm->chunks()->create($fields);
                else $existing->get($chunk['id'])->update($fields);
            }
            $removedIds = $existing->keys()->diff($ids)->values();
            // Preserve tasks and their historical chunk label when removing a chunk.
            $request->user()->tasks()->whereIn('chunk_id', $removedIds)->update(['chunk_id' => null]);
            $rhythm->chunks()->whereIn('id', $removedIds)->delete();

            return response()->json([
                'day_structure' => $rhythm->load(['chunks' => fn ($q) => $q->orderBy('sort_order')->orderBy('id')]),
                'removed_chunk_ids' => $removedIds,
            ]);
        });
    }

    public function index(Request $request, string $day_structure)
    {
        // The controller first finds that person’s rhythm.
        // Then it reads or changes chunks through that rhythm,
        $rhythm = $this->ownedRhythm($request, $day_structure);

        return response()->json([
            'chunks' => $rhythm->chunks()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(),
        ]);
    }

    public function store(Request $request, string $day_structure)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
        ]);

        $chunk = DB::transaction(function () use ($rhythm, $data) {
            DayStructure::whereKey($rhythm->id)->lockForUpdate()->firstOrFail();
            ChunkTimes::validate([...$rhythm->chunks()->get()->toArray(), $data], '');
            return $rhythm->chunks()->create([
                ...$data,
                'sort_order' => ((int) $rhythm->chunks()->max('sort_order')) + 1,
            ]);
        });

        return response()->json($chunk, 201);
    }

    public function show(Request $request, string $day_structure, string $chunk)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);
        $chunk = $rhythm->chunks()->findOrFail($chunk);

        return response()->json($chunk);
    }

    public function update(Request $request, string $day_structure, string $chunk)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);
        $chunk = $rhythm->chunks()->findOrFail($chunk);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'start_time' => ['sometimes', 'nullable', 'date_format:H:i'],
            'end_time' => ['sometimes', 'nullable', 'date_format:H:i'],
        ]);

        DB::transaction(function () use ($rhythm, $chunk, $data) {
            DayStructure::whereKey($rhythm->id)->lockForUpdate()->firstOrFail();
            $chunk->refresh();
            $proposed = [...$chunk->toArray(), ...$data];
            ChunkTimes::validate([...$rhythm->chunks()->whereKeyNot($chunk->id)->get()->toArray(), $proposed], '');
            $chunk->update($data);
        });

        return response()->json($chunk->refresh());
    }

    public function destroy(Request $request, string $day_structure, string $chunk)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);
        $chunk = $rhythm->chunks()->findOrFail($chunk);
        $chunk->delete();

        return response()->noContent();
    }

    // The frontend sends chunk IDs in the user's chosen order.
    // Save that order in sort_order so it remains after refresh.
    public function reorder(Request $request, string $day_structure)
    {
        $rhythm = $this->ownedRhythm($request, $day_structure);

        $data = $request->validate([
            'chunk_ids' => ['required', 'array', 'list', 'min:1'],
            // Check each item inside the array
            'chunk_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        $chunks = $rhythm->chunks()
            ->whereIn('id', $data['chunk_ids'])
            ->get()
            ->keyBy('id');

        if ($chunks->count() !== count($data['chunk_ids'])) {
            return response()->json([
                'message' => 'Every chunk must belong to this day structure.',
            ], 422);
        }

        DB::transaction(function () use ($chunks, $data) {
            foreach ($data['chunk_ids'] as $index => $chunkId) {
                $chunks->get($chunkId)->update(['sort_order' => $index + 1]);
            }
        });

        return response()->json([
            'chunks' => $rhythm->chunks()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(),
        ]);
    }

    private function ownedRhythm(Request $request, string $dayStructureId): DayStructure
    {
        return $request->user()
            ->day_structures()
            ->findOrFail($dayStructureId);
    }
}
