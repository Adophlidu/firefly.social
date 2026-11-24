/**
 * The host's hints this frame keeps in its own URL so a reload renders the
 * same chrome on the server: `embedded=1` for an iframe load, plus `mini=1`
 * for the host's mini window. Mini is only ever embedded, so it always
 * carries `embedded=1` too.
 */
export interface FrameFlags {
    embedded: boolean;
    mini: boolean;
}

export function frameParams({ embedded, mini }: FrameFlags): string[] {
    if (mini) return ['embedded=1', 'mini=1'];
    return embedded ? ['embedded=1'] : [];
}

/** `<basePath>/<sessionId>` with the frame's hints. */
export function threadPath(basePath: string, sessionId: string, flags: FrameFlags): string {
    const params = frameParams(flags);
    return `${basePath}/${sessionId}${params.length ? `?${params.join('&')}` : ''}`;
}
