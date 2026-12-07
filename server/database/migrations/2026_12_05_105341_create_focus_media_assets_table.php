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
        Schema::create('focus_media_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('title', 160);
            $table->string('category', 60)->default('Ambient');
            $table->enum('kind', ['audio', 'video']);
            // How Chunked loads the item, such as upload or youtube.
            //  kind says what it is. source_type says where it comes from.
            $table->enum('source_type', ['file', 'user_upload', 'youtube']);
            $table->string('storage_disk', 32)->nullable();
            $table->text('file_path')->nullable();
            $table->text('external_url')->nullable();
            // The location of an optional preview image for the picker.
            $table->text('thumbnail_path')->nullable();
            // The file format, such as audio/mpeg.
            $table->string('mime_type', 120)->nullable();
            // The size of the uploaded file in bytes. Useful if you display sizes or track upload quotas.
            $table->unsignedBigInteger('file_size')->nullable();
            // 600 seconds is 10 minute
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['is_active', 'kind', 'sort_order']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('focus_media_assets');
    }
};
