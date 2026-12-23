<?php

use App\Models\ChannelGroup;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A default rather than nullable-then-change(): changing a column
        // rebuilds the table on SQLite, which can cascade into the pivot.
        Schema::table('channel_groups', function (Blueprint $table) {
            $table->string('slug', 120)->default('')->after('name');
        });

        DB::table('channel_groups')->orderBy('id')->each(function (object $group) {
            DB::table('channel_groups')
                ->where('id', $group->id)
                ->update(['slug' => ChannelGroup::slugFor($group->user_id, $group->name, $group->id)]);
        });

        Schema::table('channel_groups', function (Blueprint $table) {
            $table->unique(['user_id', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::table('channel_groups', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'slug']);
        });

        Schema::table('channel_groups', function (Blueprint $table) {
            $table->dropColumn('slug');
        });
    }
};
