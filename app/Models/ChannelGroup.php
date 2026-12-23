<?php

namespace App\Models;

use Database\Factories\ChannelGroupFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

#[Fillable(['user_id', 'name', 'icon', 'color', 'hidden'])]
class ChannelGroup extends Model
{
    /** @use HasFactory<ChannelGroupFactory> */
    use HasFactory;

    /**
     * Preset color keys. Mirrored by resources/js/lib/groupColors.ts, which owns
     * the actual gradient and icon colors.
     *
     * @var list<string>
     */
    public const COLORS = [
        'ocean', 'teal', 'forest', 'amber', 'orange',
        'rose', 'fuchsia', 'violet', 'indigo', 'slate',
    ];

    /**
     * Static `groups/...` GET paths, which a slug must never shadow.
     *
     * @var list<string>
     */
    public const RESERVED_SLUGS = ['export-all'];

    protected static function booted(): void
    {
        static::saving(function (ChannelGroup $group) {
            if (! $group->exists || $group->isDirty('name')) {
                $group->slug = self::slugFor($group->user_id, $group->name, $group->id);
            }
        });
    }

    /**
     * The URL slug for a group name, unique among the user's groups.
     */
    public static function slugFor(int $userId, string $name, ?int $ignoreId = null): string
    {
        // Emoji and some scripts slug to nothing.
        $base = rtrim(substr(Str::slug($name), 0, 100), '-') ?: 'group';

        $taken = static::query()
            ->where('user_id', $userId)
            ->when($ignoreId, fn (Builder $query) => $query->whereKeyNot($ignoreId))
            ->where('slug', 'like', $base.'%')
            ->pluck('slug')
            ->merge(self::RESERVED_SLUGS)
            ->flip();

        $slug = $base;

        for ($suffix = 2; $taken->has($slug); $suffix++) {
            $slug = $base.'-'.$suffix;
        }

        return $slug;
    }

    /**
     * Slugs repeat across users, so a slug only resolves within the signed-in
     * user's groups. Binding by id stays global and is left to the policy.
     */
    public function resolveRouteBinding($value, $field = null): ?Model
    {
        if ($field !== 'slug') {
            return parent::resolveRouteBinding($value, $field);
        }

        return $this->newQuery()
            ->where('user_id', auth()->id())
            ->where('slug', $value)
            ->first();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'hidden' => 'boolean',
        ];
    }

    /**
     * A hidden group is muted: off the sidebar, and its channels drop out of
     * All Videos and Shorts unless another visible group also holds them.
     *
     * @param  Builder<ChannelGroup>  $query
     */
    #[Scope]
    protected function visible(Builder $query): void
    {
        $query->where('channel_groups.hidden', false);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function channels(): BelongsToMany
    {
        return $this->belongsToMany(Channel::class, 'channel_group_channel')
            ->withTimestamps();
    }
}
