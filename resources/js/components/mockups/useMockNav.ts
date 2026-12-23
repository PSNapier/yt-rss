import { usePage } from '@inertiajs/vue3';
import type { Component } from 'vue';
import { computed } from 'vue';
import { useMainNavItems } from '@/composables/useMainNavItems';
import { resolveGroupIcon } from '@/lib/groupIcons';
import { landing } from '@/routes';
import groups from '@/routes/groups';
import subscriptions from '@/routes/subscriptions';

export interface MockNavLink {
    title: string;
    href: string;
    icon?: Component;
    active: boolean;
    count?: number;
}

interface SharedGroup {
    id: number;
    name: string;
    slug: string;
    icon: string | null;
    color: string | null;
    channels_count?: number;
}

/**
 * Read-only nav data for the mockup shells: the same main items and sidebar
 * groups as production. The mockup stands in for /feed, so "All Videos" is
 * the active item.
 */
export function useMockNav() {
    const page = usePage();
    const main = useMainNavItems();

    const mainLinks = computed<MockNavLink[]>(() =>
        main.value.map((item) => ({
            title: item.title,
            href: typeof item.href === 'string' ? item.href : item.href.url,
            icon: item.icon,
            active: item.title === 'All Videos',
        })),
    );

    const groupLinks = computed<MockNavLink[]>(() =>
        ((page.props.channelGroups as SharedGroup[] | undefined) ?? []).map(
            (g) => ({
                title: g.name,
                href: groups.show(g.slug).url,
                icon: resolveGroupIcon(g.icon, g.name),
                active: false,
                count: g.channels_count,
            }),
        ),
    );

    const user = computed(
        () =>
            (page.props.auth as { user?: { name: string; email: string } })
                ?.user ?? null,
    );

    return {
        mainLinks,
        groupLinks,
        user,
        homeUrl: landing().url,
        manageGroupsUrl: `${subscriptions.index().url}#group-management`,
    };
}
