<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('focus_sessions', function (Blueprint $table) {
            $table->id();
            $table->uuid('session_key')->unique();
            $table->foreignId('focus_plan_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('chunk_id')->nullable()->constrained()->nullOnDelete();
            $table->string('chunk_name_snapshot')->nullable();
            $table->date('planned_date');
            $table->unsignedSmallInteger('session_number');
            $table->enum('status', ['running', 'paused', 'completed', 'partial', 'abandoned'])->default('running');
            $table->unsignedInteger('planned_seconds');
            $table->unsignedInteger('focused_seconds')->default(0);
            $table->unsignedInteger('remaining_seconds');
            $table->text('context_note')->nullable();
            $table->timestamp('started_at');
            $table->timestamp('last_resumed_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->timestamp('counted_at')->nullable();
            $table->timestamps();

            $table->index(['focus_plan_id', 'status']);
            $table->index(['user_id', 'planned_date', 'chunk_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('focus_sessions');
    }
};
