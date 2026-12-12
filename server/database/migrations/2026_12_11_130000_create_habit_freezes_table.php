<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habit_freezes', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('habit_id')->constrained()->cascadeOnDelete();
            $table->date('frozen_on');
            $table->unique(['user_id', 'frozen_on']);
            $table->index('habit_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('habit_freezes');
    }
};
