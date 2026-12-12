<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habit_freeze_uses', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('used_on');
            $table->primary(['user_id', 'used_on']);
        });
        DB::table('habit_freeze_uses')->insertUsing(['user_id', 'used_on'],
            DB::table('habit_freezes')->select('user_id', 'frozen_on')->distinct());

        Schema::table('habit_completions', function (Blueprint $table) {
            $table->boolean('completed_while_frozen')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('habit_completions', fn (Blueprint $table) => $table->dropColumn('completed_while_frozen'));
        Schema::dropIfExists('habit_freeze_uses');
    }
};
