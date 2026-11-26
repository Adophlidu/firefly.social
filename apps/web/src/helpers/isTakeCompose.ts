import type { CompositePost } from '#/types/compose.js';

/**
 * Whether the composer is writing a Take. Today a Take is the only compose that
 * publishes through the Firefly Lens account, so the flag doubles as the compose
 * kind; ADR 0003 plans that account as a general publishing identity, so keep
 * every Take-only branch of the composer behind this one check.
 */
export function isTakeCompose(post: Pick<CompositePost, 'useFireflyLensAccount'> | undefined) {
    return !!post?.useFireflyLensAccount;
}
