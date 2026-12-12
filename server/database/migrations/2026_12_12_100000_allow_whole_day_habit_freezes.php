<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('habit_freezes', fn (Blueprint $table) => $table->unique(['user_id', 'frozen_on', 'habit_id']));
        Schema::table('habit_freezes', fn (Blueprint $table) => $table->dropUnique(['user_id', 'frozen_on']));
    }

    public function down(): void
    {
        Schema::table('habit_freezes', fn (Blueprint $table) => $table->unique(['user_id', 'frozen_on']));
        Schema::table('habit_freezes', fn (Blueprint $table) => $table->dropUnique(['user_id', 'frozen_on', 'habit_id']));
    }
};
