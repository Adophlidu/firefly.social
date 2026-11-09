/** Read by the agent on session create and composer uploads; see firefly_agent's doc/api.md. */
export const PRIVATE_SESSION_HEADER = 'x-firefly-private';

export function hasIncognitoParam(search: string): boolean {
    return new URLSearchParams(search).has('incognito');
}

/** Written as a bare `?incognito`; URLSearchParams would serialize it as `incognito=`. */
export function blankChatPath(basePath: string, options: { embedded: boolean; incognito: boolean }): string {
    const params = [options.embedded ? 'embedded=1' : null, options.incognito ? 'incognito' : null].filter(Boolean);
    return params.length ? `${basePath}?${params.join('&')}` : basePath;
}
