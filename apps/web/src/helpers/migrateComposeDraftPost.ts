import type { ComposeType, CompositePost } from '#/types/compose.js';

/** A compose post as version 1 of the `firefly-compose-state` drafts store saved it. */
type ComposeDraftPostV1 = CompositePost & {
    lpt1Tags?: CompositePost['takeTags'];
    lpt1Attributes?: CompositePost['takeAttributes'];
};

/**
 * Drafts live in IndexedDB across releases. Version 1 stored the Take carrier
 * fields under their old names `lpt1Tags` / `lpt1Attributes`; read them into
 * `takeTags` / `takeAttributes` so a restored Take draft still publishes its tags.
 * Version 1 had no `composeKind` either: then every draft published through the
 * Firefly Lens account was a Take or a Take reply, so the kind follows from it.
 */
export function migrateComposeDraftPost(post: ComposeDraftPostV1, type: ComposeType): CompositePost {
    const { lpt1Tags, lpt1Attributes, ...rest } = post;
    const composeKind =
        rest.composeKind ?? (rest.useFireflyLensAccount ? (type === 'compose' ? 'take' : 'take-reply') : undefined);
    return {
        ...rest,
        takeTags: rest.takeTags ?? lpt1Tags,
        takeAttributes: rest.takeAttributes ?? lpt1Attributes,
        ...(composeKind ? { composeKind } : {}),
    };
}
