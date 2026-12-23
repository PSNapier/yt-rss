<?php

use App\Models\ChannelGroup;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia;

beforeEach(function () {
    $this->user = User::factory()->create();
});

function groupFor(User $user, string $name): ChannelGroup
{
    return ChannelGroup::factory()->for($user)->create(['name' => $name]);
}

it('slugs the name on create and uses it in the url', function () {
    $this->actingAs($this->user)->post(route('groups.store'), ['name' => 'Dev Talks']);

    $group = $this->user->channelGroups()->sole();

    expect($group->slug)->toBe('dev-talks')
        ->and(route('groups.show', $group, false))->toBe('/groups/dev-talks')
        ->and(route('groups.refresh', $group, false))->toBe('/groups/dev-talks/refresh');

    $this->get('/groups/dev-talks')->assertOk();
});

it('slugs imported groups', function () {
    $file = UploadedFile::fake()->createWithContent('groups.json', json_encode([
        'groups' => [['name' => 'Dev', 'channels' => []], ['name' => 'Dev!', 'channels' => []]],
    ]));

    $this->actingAs($this->user)->post(route('groups.import-all'), ['file' => $file]);

    expect($this->user->channelGroups()->orderBy('id')->pluck('slug')->all())->toBe(['dev', 'dev-2']);
});

it('numbers names that slug the same', function () {
    $slugs = collect(['Dev', 'dev!', 'DEV?'])->map(fn (string $name) => groupFor($this->user, $name)->slug);

    expect($slugs->all())->toBe(['dev', 'dev-2', 'dev-3'])
        ->and(groupFor(User::factory()->create(), 'Dev')->slug)->toBe('dev');
});

it('falls back when the name slugs to nothing', function () {
    expect(groupFor($this->user, '🚀')->slug)->toBe('group')
        ->and(groupFor($this->user, '🎬')->slug)->toBe('group-2');
});

it('never uses a static groups path as a slug', function () {
    expect(groupFor($this->user, 'Export All')->slug)->toBe('export-all-2');

    $static = collect(Route::getRoutes()->get('GET'))
        ->map->uri()
        ->filter(fn (string $uri) => preg_match('#^groups/[^/{]+$#', $uri))
        ->map(fn (string $uri) => substr($uri, strlen('groups/')))
        ->values()
        ->all();

    expect(array_diff($static, ChannelGroup::RESERVED_SLUGS))->toBe([]);
});

it('follows a rename without returning to the old url', function () {
    $group = groupFor($this->user, 'Dev');

    $this->actingAs($this->user)
        ->from('/groups/dev')
        ->patch(route('groups.update', $group), ['name' => 'Science'])
        ->assertRedirect(route('subscriptions.index'));

    expect($group->refresh()->slug)->toBe('science');
});

it('keeps the slug when renamed to its own name or restyled', function () {
    groupFor($this->user, 'Dev');
    $second = groupFor($this->user, 'dev!');
    $this->user->channelGroups()->where('slug', 'dev')->delete();

    $this->actingAs($this->user)->patch(route('groups.update', $second), ['name' => 'dev!']);
    $this->patch(route('groups.update', $second), ['color' => 'ocean']);

    expect($second->refresh()->slug)->toBe('dev-2');
});

it('redirects an old id url to the slug url', function () {
    $group = groupFor($this->user, 'Dev');

    $this->actingAs($this->user)
        ->get("/groups/{$group->id}?foo=bar")
        ->assertFound()
        ->assertRedirect(route('groups.show', [$group, 'foo' => 'bar']));
});

it('prefers a numeric slug over an id', function () {
    $first = groupFor($this->user, 'Dev');
    $numeric = groupFor($this->user, (string) $first->id);

    $this->actingAs($this->user)
        ->get("/groups/{$first->id}")
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->where('group.id', $numeric->id));
});

it('hides other users groups behind a 404', function () {
    $group = groupFor(User::factory()->create(), 'Secret');

    $this->actingAs($this->user)->get('/groups/secret')->assertNotFound();
    $this->get("/groups/{$group->id}")->assertNotFound();
    $this->post('/groups/secret/refresh')->assertNotFound();
});

it('resolves a shared slug to the signed in users group', function () {
    groupFor(User::factory()->create(), 'Dev');
    $mine = groupFor($this->user, 'Dev');

    $this->actingAs($this->user)
        ->get('/groups/dev')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('group.id', $mine->id)
            ->where('group.slug', 'dev')
            ->where('channelGroups.0.slug', 'dev'));
});

it('exposes slugs on the subscriptions page', function () {
    groupFor($this->user, 'Dev');

    $this->actingAs($this->user)
        ->get(route('subscriptions.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page->where('groups.0.slug', 'dev'));
});

it('backfills existing rows and rolls back', function () {
    $migration = require database_path('migrations/2026_12_22_000000_add_slug_to_channel_groups_table.php');

    $migration->down();
    expect(Schema::hasColumn('channel_groups', 'slug'))->toBeFalse();

    foreach (['Dev', 'dev!', '🚀'] as $name) {
        DB::table('channel_groups')->insert(['user_id' => $this->user->id, 'name' => $name]);
    }

    $migration->up();

    expect(DB::table('channel_groups')->orderBy('id')->pluck('slug')->all())->toBe(['dev', 'dev-2', 'group']);
});
