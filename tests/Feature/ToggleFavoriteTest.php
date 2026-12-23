<?php

use App\Models\Channel;
use App\Models\ChannelGroup;
use App\Models\User;

it('answers a json favorite toggle with 204', function () {
    $user = User::factory()->create();
    $channel = Channel::factory()->create();
    ChannelGroup::factory()->for($user)->create()->channels()->attach($channel);

    $this->actingAs($user)
        ->patchJson(route('subscriptions.toggle-favorite', $channel), ['is_favorite' => true])
        ->assertNoContent();

    expect($user->favoritedChannels()->count())->toBe(1);

    $this->patchJson(route('subscriptions.toggle-favorite', $channel), ['is_favorite' => false])
        ->assertNoContent();

    expect($user->favoritedChannels()->count())->toBe(0);
});
