<?php

namespace App\Http\Controllers;

use App\Models\ChannelGroup;
use App\Models\Video;
use App\Services\FeedStats;
use App\Services\RssFetcher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GroupFeedController extends Controller
{
    public function show(Request $request, ChannelGroup $group, FeedStats $feedStats): Response|RedirectResponse
    {
        $this->authorize('view', $group);

        if ($group->hidden) {
            return to_route('landing');
        }

        $userId = $request->user()->id;

        $capEnabled = (bool) $request->user()->feed_cap_enabled;

        return Inertia::render('Groups/Show', [
            'group' => $group->only(['id', 'name', 'slug', 'icon', 'color']),
            'capEnabled' => $capEnabled,
            'showWatched' => (bool) $request->user()->feed_show_watched,
            'starredOnly' => (bool) $request->user()->feed_starred_only,
            'stats' => Inertia::defer(
                fn () => $feedStats->for($request->user(), $group->channels()->pluck('channels.id')),
                'stats'
            ),
            // Group names per channel for the unsubscribe confirm modal.
            'channelGroupMap' => Inertia::defer(fn () => $request->user()->channelGroupMap(), 'channelGroupMap'),
            'videos' => Inertia::defer(function () use ($group, $userId, $capEnabled) {
                // Pure DB read: ingestion is the scheduled channels:poll sweep.
                return Video::query()
                    ->select([
                        'videos.id',
                        'videos.youtube_video_id',
                        'videos.title',
                        'videos.thumbnail_url',
                        'videos.published_at',
                        'videos.channel_id',
                        'user_video_states.state as user_state',
                        \DB::raw('ucf.channel_id IS NOT NULL as channel_is_favorite'),
                    ])
                    ->join('channel_group_channel as cgc', function ($join) use ($group) {
                        $join->on('cgc.channel_id', '=', 'videos.channel_id')
                            ->where('cgc.channel_group_id', $group->id);
                    })
                    ->leftJoin('user_channel_favorites as ucf', function ($join) use ($userId) {
                        $join->on('ucf.channel_id', '=', 'videos.channel_id')
                            ->where('ucf.user_id', $userId);
                    })
                    ->leftJoin('user_video_states', function ($join) use ($userId) {
                        $join->on('user_video_states.youtube_video_id', '=', 'videos.youtube_video_id')
                            ->where('user_video_states.user_id', $userId);
                    })
                    ->where('videos.is_short', false)
                    ->where(function ($q) {
                        $q->whereNull('user_video_states.state')
                            ->orWhere('user_video_states.state', '!=', 'hidden');
                    })
                    ->when($capEnabled, fn ($q) => $q->unwatchedCappedPerChannel($userId))
                    ->with(['channel:id,channel_id,name'])
                    ->orderByDesc('videos.published_at')
                    ->orderByDesc('videos.id')
                    ->cursorPaginate(15)
                    ->withQueryString();
            }),
        ]);
    }

    /**
     * Old bookmarks use `/groups/{id}`. Only reached when no slug matched, so a
     * group whose slug is a number wins over an id.
     */
    public function redirectFromId(Request $request): RedirectResponse
    {
        $value = (string) $request->route('group');

        abort_unless(ctype_digit($value), 404);

        $group = $request->user()->channelGroups()->findOrFail($value);

        return to_route('groups.show', [$group, ...$request->query()]);
    }

    public function refresh(Request $request, ChannelGroup $group, RssFetcher $fetcher): RedirectResponse
    {
        $this->authorize('view', $group);

        $result = $fetcher->fetchForGroup($group, force: true);

        // A block signal is a failure from the user's side: nothing was refreshed.
        $failed = $result['failed'] + $result['blocked'];

        return back()->with('toast', [
            'type' => $failed > 0 ? 'warning' : 'success',
            'message' => "Refreshed {$result['fetched']} channels (failed: {$failed}).",
        ]);
    }
}
