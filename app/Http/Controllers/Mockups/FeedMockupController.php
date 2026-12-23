<?php

namespace App\Http\Controllers\Mockups;

use App\Http\Controllers\AllVideosFeedController;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserVideoState;
use App\Services\FeedStats;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * Local-only design mockups of the feed page. Reuses the production feed
 * controller for its props and re-renders them under the mockup page, so the
 * mockups always show the same data as /feed without copying the query.
 */
class FeedMockupController extends Controller
{
    public function __invoke(Request $request, AllVideosFeedController $feed, FeedStats $feedStats): Response|RedirectResponse|SymfonyResponse
    {
        abort_unless(app()->isLocal(), 404);

        // The browser automation has no session. Sign in the first user once,
        // then reload so shared props (auth, sidebar groups) see the user.
        if ($request->user() === null) {
            $user = User::query()->orderBy('id')->firstOrFail();
            Auth::login($user);
            $request->session()->regenerate();

            return redirect()->to($request->fullUrl());
        }

        $production = $feed->index($request, $feedStats);

        // The Original version is the unchanged production page, whose infinite
        // scroll asks for partial `Videos/Feed` props. Hand those back as is.
        if ($request->header('X-Inertia-Partial-Component') === 'Videos/Feed') {
            return $production->toResponse($request);
        }

        /** @var array<string, mixed> $props */
        $props = (fn () => $this->props)->call($production);

        $props['watchLog'] = Inertia::defer(fn () => $this->watchLog($request->user()), 'watchLog');

        return Inertia::render('mockups/Feed', $props);
    }

    /**
     * Every regular video the user marked watched, oldest first, with its
     * channel and the user's groups for that channel. The mockups derive all
     * of their watch stats from this list plus marks made in the session.
     *
     * @return list<array{video: string, channel_id: int, channel: string, groups: list<int>, at: string}>
     */
    private function watchLog(User $user): array
    {
        $rows = DB::table('user_video_states as uvs')
            ->join('videos', 'videos.youtube_video_id', '=', 'uvs.youtube_video_id')
            ->join('channels', 'channels.id', '=', 'videos.channel_id')
            ->where('uvs.user_id', $user->id)
            ->where('uvs.state', UserVideoState::STATE_WATCHED)
            ->where('videos.is_short', false)
            ->orderBy('uvs.updated_at')
            ->get(['uvs.youtube_video_id', 'channels.id as channel_id', 'channels.name', 'uvs.updated_at']);

        $groups = DB::table('channel_group_channel')
            ->join('channel_groups', 'channel_groups.id', '=', 'channel_group_channel.channel_group_id')
            ->where('channel_groups.user_id', $user->id)
            ->whereIn('channel_group_channel.channel_id', $rows->pluck('channel_id')->unique())
            ->get(['channel_group_channel.channel_id', 'channel_groups.id'])
            ->groupBy('channel_id');

        return $rows->map(fn (object $row): array => [
            'video' => $row->youtube_video_id,
            'channel_id' => (int) $row->channel_id,
            'channel' => $row->name,
            'groups' => $groups->get($row->channel_id, collect())->pluck('id')->map(fn ($id) => (int) $id)->values()->all(),
            'at' => Carbon::parse($row->updated_at)->toIso8601String(),
        ])->values()->all();
    }
}
