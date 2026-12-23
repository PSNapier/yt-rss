<?php

namespace App\Http\Controllers;

use App\Http\Requests\BulkUnsubscribeRequest;
use App\Models\Channel;
use App\Models\ChannelGroup;
use App\Models\UserChannelCap;
use App\Services\ChannelResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $groups = $user->channelGroups()
            ->withCount('channels')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'icon', 'color', 'hidden']);

        $userGroupIds = $groups->pluck('id')->all();

        $favoriteIds = array_flip(
            $user->favoritedChannels()->pluck('channels.id')->all()
        );

        // Per-channel unwatched caps (0 = unlimited). Absent = default cap.
        $caps = UserChannelCap::query()
            ->where('user_id', $user->id)
            ->pluck('cap', 'channel_id');

        $channels = Channel::query()
            ->whereHas('channelGroups', fn ($q) => $q->whereIn('channel_groups.id', $userGroupIds))
            ->with(['channelGroups' => fn ($q) => $q->whereIn('channel_groups.id', $userGroupIds)->select('channel_groups.id')])
            ->orderBy('channels.name')
            ->get(['channels.id', 'channels.channel_id', 'channels.name', 'channels.last_fetched_at'])
            ->map(fn (Channel $channel) => [
                'id' => $channel->id,
                'channel_id' => $channel->channel_id,
                'name' => $channel->name,
                'last_fetched_at' => $channel->last_fetched_at,
                'is_favorite' => isset($favoriteIds[$channel->id]),
                'unwatched_cap' => $caps[$channel->id] ?? null,
                'group_ids' => $channel->channelGroups->pluck('id')->all(),
            ])
            ->values()
            ->all();

        return Inertia::render('Subscriptions', [
            'channels' => $channels,
            'groups' => $groups->map(fn (ChannelGroup $g) => [
                'id' => $g->id,
                'name' => $g->name,
                'slug' => $g->slug,
                'icon' => $g->icon,
                'color' => $g->color,
                'channels_count' => $g->channels_count,
                'hidden' => $g->hidden,
            ])->values()->all(),
        ]);
    }

    public function store(Request $request, ChannelResolver $resolver): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            // `auto` sniffs the value's shape. `handle` and `id` are legacy
            // aliases that now take the same path; `existing` attaches a
            // channel already in the directory.
            'mode' => 'required|in:auto,handle,id,existing',
            'value' => 'required_unless:mode,existing|string|max:255|nullable',
            'channel_id' => 'required_if:mode,existing|string|max:255|nullable',
            'group_ids' => 'required|array|min:1',
            'group_ids.*' => 'integer',
        ]);

        $userGroupIds = $user->channelGroups()->pluck('id')->all();
        $validGroupIds = array_values(array_intersect($validated['group_ids'], $userGroupIds));

        if ($validGroupIds === []) {
            throw ValidationException::withMessages(['group_ids' => 'Please select at least one of your groups.']);
        }

        if ($validated['mode'] === 'existing') {
            $channel = Channel::where('channel_id', $validated['channel_id'])->firstOrFail();
        } else {
            try {
                $info = $resolver->resolve($validated['value']);
            } catch (\Throwable $e) {
                throw ValidationException::withMessages(['value' => $e->getMessage()]);
            }

            $channel = Channel::firstOrCreate(
                ['channel_id' => $info['channel_id']],
                ['name' => $info['name'], 'rss_url' => $info['rss_url'], 'handle' => $info['handle']]
            );

            // Cache the handle on a channel first added by ID, so the next add
            // by handle costs nothing.
            if ($info['handle'] && $channel->handle !== $info['handle']) {
                $channel->forceFill(['handle' => $info['handle']])->save();
            }
        }

        $groups = ChannelGroup::whereIn('id', $validGroupIds)->get();
        foreach ($groups as $group) {
            $group->channels()->syncWithoutDetaching([$channel->id]);
        }

        return back();
    }

    public function updateGroups(Request $request, Channel $channel): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'group_ids' => 'required|array|min:1',
            'group_ids.*' => 'integer',
        ]);

        $userGroupIds = $user->channelGroups()->pluck('id')->all();

        $isSubscribed = $channel->channelGroups()
            ->whereIn('channel_groups.id', $userGroupIds)
            ->exists();

        if (! $isSubscribed) {
            abort(404);
        }

        $newGroupIds = array_values(array_intersect($validated['group_ids'], $userGroupIds));

        if ($newGroupIds === []) {
            throw ValidationException::withMessages(['group_ids' => 'Please select at least one of your groups.']);
        }

        $groups = ChannelGroup::whereIn('id', $userGroupIds)->get();
        foreach ($groups as $group) {
            if (in_array($group->id, $newGroupIds)) {
                $group->channels()->syncWithoutDetaching([$channel->id]);
            } else {
                $group->channels()->detach($channel->id);
            }
        }

        return back();
    }

    public function toggleFavorite(Request $request, Channel $channel): RedirectResponse|HttpResponse
    {
        $user = $request->user();

        $userGroupIds = $user->channelGroups()->pluck('id')->all();
        $isSubscribed = $channel->channelGroups()
            ->whereIn('channel_groups.id', $userGroupIds)
            ->exists();

        if (! $isSubscribed) {
            abort(404);
        }

        $validated = $request->validate([
            'is_favorite' => 'required|boolean',
        ]);

        if ($validated['is_favorite']) {
            $user->favoritedChannels()->syncWithoutDetaching([$channel->id]);
        } else {
            $user->favoritedChannels()->detach($channel->id);
        }

        // The feed cards star over plain fetch, which would replay the PATCH on a
        // redirect target.
        return $request->expectsJson() ? response()->noContent() : back();
    }

    public function updateCap(Request $request, Channel $channel): RedirectResponse
    {
        $user = $request->user();

        $userGroupIds = $user->channelGroups()->pluck('id')->all();
        $isSubscribed = $channel->channelGroups()
            ->whereIn('channel_groups.id', $userGroupIds)
            ->exists();

        if (! $isSubscribed) {
            abort(404);
        }

        $validated = $request->validate([
            'cap' => 'nullable|integer|min:0|max:1000',
        ]);

        // Null clears the custom cap and reverts the channel to the default.
        if (($validated['cap'] ?? null) === null) {
            UserChannelCap::query()
                ->where('user_id', $user->id)
                ->where('channel_id', $channel->id)
                ->delete();
        } else {
            UserChannelCap::updateOrCreate(
                ['user_id' => $user->id, 'channel_id' => $channel->id],
                ['cap' => $validated['cap']],
            );
        }

        return back();
    }

    public function destroy(Request $request, Channel $channel): RedirectResponse
    {
        $user = $request->user();

        $userGroupIds = $user->channelGroups()->pluck('id')->all();

        $channelGroupIds = $channel->channelGroups()
            ->whereIn('channel_groups.id', $userGroupIds)
            ->pluck('channel_groups.id')
            ->all();

        if ($channelGroupIds === []) {
            abort(404);
        }

        $this->detachFromGroups($channel->id, $channelGroupIds);

        return back();
    }

    /**
     * Unsubscribe from several channels at once. Each item removes its channel
     * from all of the user's groups, or from one group when `scope = group`.
     */
    public function destroyMany(BulkUnsubscribeRequest $request): RedirectResponse
    {
        $userGroupIds = $request->user()->channelGroups()->pluck('id')->all();

        DB::transaction(function () use ($request, $userGroupIds) {
            foreach ($request->validated('items') as $item) {
                $groupIds = $item['scope'] === 'group'
                    ? [(int) $item['group_id']]
                    : $userGroupIds;

                $this->detachFromGroups((int) $item['channel_id'], $groupIds);
            }
        });

        return back();
    }

    /**
     * Shared by `destroy` and `destroyMany` so both paths detach the same way.
     *
     * @param  array<int>  $groupIds  Group IDs already scoped to the user.
     */
    private function detachFromGroups(int $channelId, array $groupIds): void
    {
        DB::table('channel_group_channel')
            ->where('channel_id', $channelId)
            ->whereIn('channel_group_id', $groupIds)
            ->delete();
    }
}
