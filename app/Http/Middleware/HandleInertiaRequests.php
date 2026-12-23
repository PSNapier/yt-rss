<?php

namespace App\Http\Middleware;

use App\Models\ChannelGroup;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'channelGroups' => static function () use ($request) {
                $user = $request->user();
                if ($user === null) {
                    return [];
                }

                // Sidebar list: hidden groups are managed from /subscriptions only.
                return $user->channelGroups()
                    ->visible()
                    ->withCount('channels')
                    ->orderBy('name')
                    ->get(['id', 'name', 'slug', 'icon', 'color'])
                    ->map(fn (ChannelGroup $group) => [
                        'id' => $group->id,
                        'name' => $group->name,
                        'slug' => $group->slug,
                        'icon' => $group->icon,
                        'color' => $group->color,
                        'channels_count' => $group->channels_count,
                    ])
                    ->values()
                    ->all();
            },
            'shortsHidden' => fn () => (bool) $request->user()?->shorts_hidden,
        ];
    }
}
