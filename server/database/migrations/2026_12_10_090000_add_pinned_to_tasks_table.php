<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->date('planned_date')->nullable()->change();
            $table->boolean('pinned')->default(false);
        });
    }

    public function down(): void
    {
        // Older schemas require a date even for tasks unscheduled since this migration.
        \Illuminate\Support\Facades\DB::table('tasks')->whereNull('planned_date')
            ->update(['planned_date' => now()->toDateString()]);
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn('pinned');
            $table->date('planned_date')->nullable(false)->change();
        });
    }
};
