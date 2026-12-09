<?php

namespace App\Http\Controllers\Mockups;

use App\Http\Controllers\AllVideosFeedController;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\FeedStats;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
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

        return Inertia::render('mockups/Feed', $props);
    }
}
