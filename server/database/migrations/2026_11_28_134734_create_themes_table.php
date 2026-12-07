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
        Schema::create('themes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->enum('mode', ['light', 'dark']);
            $table->json('colors');
            $table->json('decorations')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    //? Colors column holds a palette like this:
//     {
//   "primary": "#245747",
//   "background": "#FAF7EF",
//   "surface": "#FFFFFF",
//   "text": "#1F2925",
//   "accent": "#B49050"
//     }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('themes');
    }
};
