export function assertLoggedIn<T extends { profileId?: unknown }>(
    session: T | null | undefined,
    sourceName: string,
): asserts session is T {
    if (!session?.profileId) throw new Error(`Login required to post on ${sourceName}.`);
}
