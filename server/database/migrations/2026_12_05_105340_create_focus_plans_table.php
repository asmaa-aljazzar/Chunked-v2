<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    // A row in focus_plans is one Focus Room timer run. For example,
    // you start 3 rounds of 25 minutes of focus with 5-minute breaks.
    // The plan remembers the settings and where you are in the run. 
    // Each individual focus round is recorded in focus_sessions.
    public function up(): void
    {
        Schema::create('focus_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // It lets the app find the run for today or show it under the right date in history.
            $table->date('planned_date');
            $table->foreignId('current_chunk_id')->nullable()
                ->constrained('chunks')->nullOnDelete();
            $table->string('current_chunk_name_snapshot')->nullable();
            $table->unsignedSmallInteger('focus_minutes')->default(25);
            $table->unsignedSmallInteger('break_minutes')->default(5);
            $table->unsignedSmallInteger('planned_sessions')->default(1);
            $table->enum('transition_mode', ['manual', 'automatic'])->default('manual');
            $table->unsignedSmallInteger('completed_sessions')->default(0);
            // focus or break.
            $table->enum('phase', ['focus', 'break'])->default('focus');
            // What is the timer doing? For example, it can be ready to start, running, or paused. A timer can be in the break phase and be paused at the same time.
            $table->enum('status', ['ready', 'running', 'paused', 'completed', 'boundary'])
                ->default('ready');
            // How much time is left when the phase is set up or paused
            $table->unsignedInteger('phase_remaining_seconds');
            $table->timestamp('phase_started_at')->nullable();
            $table->timestamp('phase_ends_at')->nullable();
            $table->timestamp('chunk_ends_at')->nullable();
            // tells Chunked which exact focus round to update when the user pauses, resumes, or finishes the timer.
            $table->unsignedBigInteger('current_session_id')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'planned_date', 'status']);
            $table->index(['user_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('focus_plans');
    }
};
