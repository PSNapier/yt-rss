const xsrfToken = (): string => {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
};

/**
 * Write to the server without an Inertia visit. The feed's `videos` prop is
 * deferred, so any visit would blank it and flash the grid to its skeleton.
 */
export const sendJson = (
    url: string,
    body: object,
    method: 'POST' | 'PATCH' = 'POST',
): Promise<Response> =>
    fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
        },
        body: JSON.stringify(body),
    });
