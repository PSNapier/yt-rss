<?php

use App\Http\Controllers\AllGroupsImportExportController;
use App\Http\Controllers\AllVideosFeedController;
use App\Http\Controllers\ChannelController;
use App\Http\Controllers\ChannelGroupController;
use App\Http\Controllers\FeedCapController;
use App\Http\Controllers\FeedPreferencesController;
use App\Http\Controllers\GroupFeedController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\Mockups\FeedMockupController;
use App\Http\Controllers\ShortsCategoryFilterController;
use App\Http\Controllers\ShortsFeedController;
use App\Http\Controllers\ShortsVisibilityController;
use App\Http\Controllers\SubscriptionController;
use App\Http\Controllers\VideoStateController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Features;

Route::inertia('/', 'Welcome', [
    'canRegister' => Features::enabled(Features::registration()),
])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('home', LandingController::class)->name('landing');
    Route::redirect('groups', '/home')->name('groups.index');
    Route::get('groups/export-all', [AllGroupsImportExportController::class, 'exportAll'])->name('groups.export-all');
    Route::post('groups/import-all', [AllGroupsImportExportController::class, 'importAll'])->name('groups.import-all');
    Route::post('groups', [ChannelGroupController::class, 'store'])->name('groups.store');
    Route::patch('groups/{group}', [ChannelGroupController::class, 'update'])->name('groups.update');
    Route::delete('groups/{group}', [ChannelGroupController::class, 'destroy'])->name('groups.destroy');

    Route::get('groups/{group:slug}', [GroupFeedController::class, 'show'])
        ->name('groups.show')
        ->missing(fn (Request $request) => app(GroupFeedController::class)->redirectFromId($request));
    Route::post('groups/{group:slug}/refresh', [GroupFeedController::class, 'refresh'])->name('groups.refresh');

    Route::get('channels/search', [ChannelController::class, 'search'])->name('channels.search');

    Route::get('feed', [AllVideosFeedController::class, 'index'])->name('feed.index');
    Route::post('feed/cap', [FeedCapController::class, 'update'])->name('feed.cap');
    Route::post('feed/preferences', [FeedPreferencesController::class, 'update'])->name('feed.preferences');

    Route::get('shorts', [ShortsFeedController::class, 'index'])->name('shorts.index');
    Route::post('shorts/categories', [ShortsCategoryFilterController::class, 'update'])->name('shorts.categories');
    Route::patch('shorts/visibility', [ShortsVisibilityController::class, 'update'])->name('shorts.visibility');

    Route::get('subscriptions', [SubscriptionController::class, 'index'])->name('subscriptions.index');
    Route::post('subscriptions', [SubscriptionController::class, 'store'])->name('subscriptions.store');
    Route::patch('subscriptions/{channel}/groups', [SubscriptionController::class, 'updateGroups'])->name('subscriptions.update-groups');
    Route::patch('subscriptions/{channel}/favorite', [SubscriptionController::class, 'toggleFavorite'])->name('subscriptions.toggle-favorite');
    Route::patch('subscriptions/{channel}/cap', [SubscriptionController::class, 'updateCap'])->name('subscriptions.update-cap');
    Route::delete('subscriptions', [SubscriptionController::class, 'destroyMany'])->name('subscriptions.destroy-many');
    Route::delete('subscriptions/{channel}', [SubscriptionController::class, 'destroy'])->name('subscriptions.destroy');

    Route::post('videos/{youtubeVideoId}/state', [VideoStateController::class, 'store'])->name('videos.state.store');
});

// Local-only design mockups (see .reference/design-exploration).
if (app()->isLocal()) {
    Route::get('mockups/feed', FeedMockupController::class)->name('mockups.feed');
}

require __DIR__.'/settings.php';
