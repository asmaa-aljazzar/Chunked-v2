<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_settings', fn (Blueprint $table) => $table->string('habit_intention', 240)->nullable());
        Schema::table('reflections', fn (Blueprint $table) => $table->string('energy', 12)->nullable());
        Schema::create('daily_visits', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('visited_on');
            $table->primary(['user_id', 'visited_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_visits');
        Schema::table('reflections', fn (Blueprint $table) => $table->dropColumn('energy'));
        Schema::table('user_settings', fn (Blueprint $table) => $table->dropColumn('habit_intention'));
    }
};
