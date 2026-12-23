export type FeedChannel = {
    id: number;
    channel_id: string;
    name: string;
};

export type FeedVideo = {
    id: number;
    youtube_video_id: string;
    title: string;
    thumbnail_url: string | null;
    published_at: string;
    user_state: 'watched' | 'hidden' | null;
    channel_is_favorite: boolean;
    channel: FeedChannel;
};

export type CursorPaginator<T> = {
    data: T[];
    next_cursor: string | null;
    prev_cursor: string | null;
    next_page_url: string | null;
};
