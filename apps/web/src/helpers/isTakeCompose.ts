import type { CompositePost } from '#/types/compose.js';

/**
 * Whether the composer is writing a Take, from the kind the Take openers set
 * (`openTakeCompose`). Not from `useFireflyLensAccount`: that only says who
 * publishes, and ADR 0003 plans the account as a general publishing identity.
 * Keep every Take-only branch of the composer behind this one check.
 */
export function isTakeCompose(post: Pick<CompositePost, 'composeKind'> | undefined) {
    return post?.composeKind === 'take';
}
