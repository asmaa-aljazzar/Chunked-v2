<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('habits', function (Blueprint $table) {
            $table->string('color', 7)->nullable();
            $table->string('symbol', 24)->nullable();
            $table->boolean('animated')->default(true);
            $table->string('unit', 32)->nullable();
            $table->time('planned_time')->nullable();
            $table->unsignedTinyInteger('monthly_goal')->nullable();
            $table->decimal('daily_target', 9, 2)->default(1)->change();
        });
        Schema::table('habit_completions', function (Blueprint $table) {
            $table->string('unit', 32)->nullable();
            $table->decimal('completed_count', 9, 2)->default(1)->change();
            $table->decimal('target_count', 9, 2)->default(1)->change();
        });
    }

    public function down(): void
    {
        Schema::table('habit_completions', function (Blueprint $table) {
            $table->dropColumn('unit');
            $table->unsignedSmallInteger('completed_count')->default(1)->change();
            $table->unsignedSmallInteger('target_count')->default(1)->change();
        });
        Schema::table('habits', function (Blueprint $table) {
            $table->dropColumn(['color', 'symbol', 'animated', 'unit', 'planned_time', 'monthly_goal']);
            $table->unsignedSmallInteger('daily_target')->default(1)->change();
        });
    }
};
