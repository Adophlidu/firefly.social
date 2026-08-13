import { graphql } from '@lens-protocol/client';

/** Injected via `fragments` so PostMetadata can spread `...LinkMetadata`. */
export const LinkMetadataFragment = graphql(`
    fragment LinkMetadata on LinkMetadata {
        __typename
        contentWarning
        id
        locale
        mainContentFocus
        sharingLink
        tags
        content
        attachments {
            ...AnyMedia
        }
        attributes {
            ...MetadataAttribute
        }
    }
`);
