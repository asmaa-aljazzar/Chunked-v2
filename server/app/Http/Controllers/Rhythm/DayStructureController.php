<?php

namespace App\Http\Controllers\Rhythm;

use App\Models\DayStructure;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Validation\Rule;
use App\Models\Chunk;
use Illuminate\Support\Facades\DB;

class DayStructureController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'day_structures' => $user->day_structures()->get(),
            'active_day_structure_id' => $user->active_day_structure_id,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'chunks' => ['required', 'array', 'list', 'min:1'],
            // [*] means every item
            'chunks.*.name' => ['required', 'string', 'max:255'],
        ]);

        $user = $request->user();

        // Creating a custom rhythm takes several database writes.
        // save the rhythm, save each chunk, then update the user’s active rhythm.
        //  Those writes should succeed together.
        $rhythm = DB::transaction(function () use ($user, $data) {
            $rhythm = new DayStructure();
            $rhythm->name = $data['name'];
            $rhythm->type = 'custom';
            $user->day_structures()->save($rhythm);

            foreach ($data['chunks'] as $index => $chunkData) {
                $chunk = new Chunk();
                $chunk->name = $chunkData['name'];
                $chunk->sort_order = $index + 1;
                $rhythm->chunks()->save($chunk);
            }

            $user->active_day_structure_id = $rhythm->id;
            $user->save();

            return $rhythm->load([ // fetch records of chunks related to this rhythm
                'chunks' => fn($query) => $query->orderBy('sort_order'),
            ]);
        });

        return response()->json($rhythm, 201);
    }

    /**
     * Activate a day structure to use
     */
    public function activate(Request $request, string $day_structure)
    {
        $user = $request->user();
        $rhythm = $user->day_structures()->findOrFail($day_structure);

        $user->active_day_structure_id = $rhythm->id;
        $user->save();

        return response()->json([
            'active_day_structure_id' => $rhythm->id,
        ]);
    }


    /**
     * Display the specified resource.
     */
    // GET /api/day-structures/2
    public function show(Request $request, string $day_structure)
    {
        $rhythm = $request->user()
            ->day_structures() // signed-in user’s saved rhythms
            ->with(['chunks' => fn($query) => $query->orderBy('sort_order')]) // include the related chunks.
            ->findOrFail($day_structure); // search for the one with this id

        return response()->json($rhythm); // send back the rhythm and it's chunks
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $day_structure)
    {
        $rhythm = $request->user()
            ->day_structures()
            ->findOrFail($day_structure);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $rhythm->name = $data['name'];
        $rhythm->save();

        return response()->json($rhythm);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $day_structur)
    {
        $rhythm = $request->user ()
        ->day_structures
        ->findOrFail ($day_structur);

        $rhythm->delete ();

        return response()->noContent();
    }

    public function templates()
    {
        return response()->json(config('chunked.day_templates', []));
    }

    public function storeFromTemplate(Request $request)
    {
        $templates = config('chunked.day_templates', []);

        $data = $request->validate([
            'template_key' => ['required', 'string', Rule::in(array_keys($templates))],
        ]);

        // {'template_key': 'school'}
        $template = $templates[$data['template_key']];

        // use (...) lets the function access variables created outside it.
        $user = $request->user();

        // Pass those variables into the transaction.
        // Create a copy owned by the user.
        $structure = DB::transaction(function () use ($user, $template, $data) {
            $structure = new DayStructure();
            $structure->type = $data['template_key'];
            $structure->name = $template['name'];

            $user->day_structures()->save($structure);

            // Copy each chunk into the new rhythm
            foreach (array_values($template['chunks']) as $index => $chunkData) {
                $chunk = new Chunk();
                $chunk->name = $chunkData['name'];
                $chunk->start_time = $chunkData['start_time'] ?? null;
                $chunk->end_time = $chunkData['end_time'] ?? null;
                $chunk->sort_order = $index + 1;

                $structure->chunks()->save($chunk);
            }

            // Make the new rhythm active.
            $user->active_day_structure_id = $structure->id;
            $user->save();

            // “Get the chunks that belong to this saved rhythm,
            // then return the rhythm with its chunks included.”
            return $structure->load('chunks');
        });

        // Return the saved rhythm to React.
        return response()->json($structure, 201);
    }
}
