<?php

namespace App\Http\Controllers\Habits;

use App\Http\Controllers\Controller;
use App\Models\Habit;
use App\Models\User;
use App\Support\ActivityDays;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class HabitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = $this->today($user);
        $data = $request->validate([
            'month' => ['sometimes', 'date_format:Y-m', 'prohibits:week'],
            'week' => ['sometimes', 'date_format:Y-m-d'],
        ]);
        $weekly = isset($data['week']);
        $start = $weekly
            ? CarbonImmutable::createFromFormat('!Y-m-d', $data['week'])->startOfWeek(CarbonImmutable::MONDAY)
            : CarbonImmutable::createFromFormat('!Y-m', $data['month'] ?? $today->format('Y-m'));
        $end = $weekly ? $start->addWeek() : $start->addMonth();
        $habits = $this->summaries($user, $today)->with(['completions' => fn ($query) => $query
            ->select('id', 'habit_id', 'completed_on', 'completed_count', 'target_count', 'unit')
            ->where('completed_on', '>=', $start->toDateString())
            ->where('completed_on', '<', $end->toDateString())])->orderBy('id')->get();
        $completedDays = DB::table('habit_completions')->whereIn('habit_id', $habits->modelKeys())
            ->whereColumn('completed_count', '>=', 'target_count')->get(['habit_id', 'completed_on'])->groupBy('habit_id');
        $habits->each(fn (Habit $habit) => $this->setTrackingDetails(
            $habit, $today, $completedDays->get($habit->id, collect())->pluck('completed_on')->all(),
        ));

        return response()->json([
            'today' => $today->toDateString(),
            'timezone' => $today->timezoneName,
            'month' => $weekly ? null : $start->format('Y-m'),
            'week' => $weekly ? $start->toDateString() : null,
            'habits' => $habits,
            'intention' => $user->settings?->habit_intention,
            'has_guidance_context' => $user->reflections()->whereDate('to_date', '>=', $today->subDays(7)->toDateString())
                ->whereDate('to_date', '<=', $today->toDateString())
                ->where(fn ($query) => $query->whereNotNull('energy')->orWhere('note', '<>', ''))->exists(),
            'chunks' => $user->active_day_structure?->chunks()->orderBy('sort_order')->get(['id', 'name']) ?? [],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $habit = new Habit;
        $this->updateSchedule($habit, $request);
        $request->user()->habits()->save($habit);

        return response()->json($this->summary($request->user(), $habit->id, $this->today($request->user())), 201);
    }

    public function update(Request $request, int $habit): JsonResponse
    {
        $model = $request->user()->habits()->findOrFail($habit);
        if ($request->has('archived')) {
            $request->validate(['archived' => ['required', 'boolean']]);
            $model->archived_at = $request->boolean('archived') ? ($model->archived_at ?? now()) : null;
        } else {
            $this->updateSchedule($model, $request);
        }
        $model->save();

        return response()->json($this->summary($request->user(), $habit, $this->today($request->user())));
    }

    public function checkIn(Request $request, int $habit): JsonResponse
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'completed' => ['required_without:amount', 'prohibits:amount', 'boolean'],
            'amount' => ['required_without:completed', 'numeric', 'decimal:0,2', 'between:0,999999'],
        ]);
        $user = $request->user();
        $today = $this->today($user);
        $date = $data['date'];
        abort_if($date > $today->toDateString(), 409, 'You can log progress once that day arrives.');

        $summary = DB::transaction(function () use ($user, $habit, $today, $date, $data) {
            $model = $user->habits()->whereNull('archived_at')->lockForUpdate()->findOrFail($habit);
            $entry = $model->completions()->whereDate('completed_on', $date)->first();
            $target = $entry?->target_count ?? $model->daily_target;
            $unit = $entry ? $entry->unit : $model->unit;
            $amount = isset($data['amount']) ? (float) $data['amount'] : ((bool) $data['completed'] ? $target : 0);
            $startsOn = CarbonImmutable::instance($model->created_at)->setTimezone($today->timezone)->startOfDay();
            if ($amount > 0 && ! $entry) {
                $weekday = CarbonImmutable::parse($date)->dayOfWeek;
                $scheduled = $date >= $startsOn->toDateString() && in_array($weekday, array_map('intval', $model->weekdays), true);
                $initialBackfill = $date === $startsOn->subDay()->toDateString();
                abort_unless($scheduled || $initialBackfill, 409, 'Choose a scheduled day or the day before the habit started.');
                DB::table('habit_completions')->insert([
                    'habit_id' => $model->id,
                    'completed_on' => $date,
                    'completed_count' => $amount,
                    'target_count' => $target,
                    'unit' => $unit,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } elseif ($amount > 0) {
                $entry->completed_count = $amount;
                $entry->save();
            } elseif ($entry) {
                $entry->delete();
            }

            return [
                ...$this->summary($user, $habit, $today)->toArray(),
                'completion' => $amount > 0 ? [
                    'completed_on' => $date, 'completed_count' => $amount, 'target_count' => $target, 'unit' => $unit,
                ] : null,
            ];
        });

        return response()->json($summary);
    }

    private function today(User $user): CarbonImmutable
    {
        return ActivityDays::today($user);
    }

    private function summary(User $user, int $id, CarbonImmutable $today): Habit
    {
        $habit = $this->summaries($user, $today)->findOrFail($id);
        $days = DB::table('habit_completions')->where('habit_id', $id)
            ->whereColumn('completed_count', '>=', 'target_count')->pluck('completed_on')->all();

        return $this->setTrackingDetails($habit, $today, $days);
    }

    private function setTrackingDetails(Habit $habit, CarbonImmutable $today, array $days): Habit
    {
        return $habit->setAttribute('starts_on', $habit->created_at->copy()->setTimezone($today->timezone)->toDateString())
            ->setAttribute('streak', ActivityDays::streak($today, $days, array_map('intval', $habit->weekdays)));
    }

    private function summaries(User $user, CarbonImmutable $today): Builder
    {
        return Habit::query()->whereBelongsTo($user)->withCount([
            'completions' => fn ($query) => $query->whereColumn('completed_count', '>=', 'target_count'),
            'completions as recent_completions_count' => fn ($query) => $query->whereColumn('completed_count', '>=', 'target_count')
                ->whereBetween('completed_on', [$today->subDays(13)->toDateString(), $today->toDateString()]),
        ])
            ->withExists(['completions as checked_in_today' => fn ($query) => $query->whereDate('completed_on', $today->toDateString())
                ->whereColumn('completed_count', '>=', 'target_count')]);
    }

    private function updateSchedule(Habit $habit, Request $request): void
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'weekdays' => ['required', 'array', 'list', 'min:1', 'max:7'],
            'weekdays.*' => ['required', 'integer', 'between:0,6', 'distinct'],
            'color' => ['sometimes', 'nullable', 'regex:/^#[0-9a-f]{6}$/i'],
            'symbol' => ['sometimes', 'nullable', 'string', 'max:24', function ($attribute, $value, $fail) {
                if (! in_array($value, HabitIconController::ICONS, true)
                    && ! preg_match('/\A\p{Extended_Pictographic}\x{FE0F}?(?:\p{Emoji_Modifier})?\z/u', $value)) {
                    $fail('Choose an icon or emoji from the symbol picker.');
                }
            }],
            'animated' => ['sometimes', 'boolean'],
            'daily_target' => ['sometimes', 'required', 'numeric', 'decimal:0,2', 'between:0.01,999999'],
            'unit' => ['sometimes', 'nullable', 'string', 'max:32'],
            'monthly_goal' => ['sometimes', 'nullable', 'integer', 'between:1,31'],
            'weekly_goal' => ['sometimes', 'nullable', 'integer', 'between:1,7'],
            'add_to_day' => ['sometimes', 'boolean'],
            'planned_time' => ['sometimes', 'nullable', 'date_format:H:i'],
            'chunk_id' => ['sometimes', 'nullable', 'integer'],
        ]);
        if (isset($data['daily_target']) && floor((float) $data['daily_target']) !== (float) $data['daily_target']
            && (float) $data['daily_target'] !== $habit->daily_target) {
            throw ValidationException::withMessages(['daily_target' => 'Use a whole number for the daily target.']);
        }
        if (! empty($data['chunk_id']) && (int) $data['chunk_id'] !== $habit->chunk_id
            && ! $request->user()->active_day_structure?->chunks()->whereKey($data['chunk_id'])->exists()) {
            throw ValidationException::withMessages(['chunk_id' => 'Choose a chunk from your active rhythm.']);
        }
        $habit->forceFill(collect($data)->only(['color', 'symbol', 'animated', 'daily_target', 'unit',
            'monthly_goal', 'weekly_goal', 'add_to_day', 'planned_time', 'chunk_id'])->all());
        $habit->title = $data['title'];
        $habit->description = $data['description'] ?? null;
        $habit->weekdays = array_map('intval', $data['weekdays']);
    }
}
