import { graphql } from '@lens-protocol/client';

/**
 * The Lens SDK's PostMetadata fragment omits LinkMetadata, so Orb/Firefly
 * link posts arrive with only `__typename` and render as an empty body.
 */
export const PostMetadataFragment = graphql(`
    fragment PostMetadata on PostMetadata {
        ... on ArticleMetadata {
            ...ArticleMetadata
        }
        ... on AudioMetadata {
            ...AudioMetadata
        }
        ... on TextOnlyMetadata {
            ...TextOnlyMetadata
        }
        ... on CheckingInMetadata {
            ...CheckingInMetadata
        }
        ... on ImageMetadata {
            ...ImageMetadata
        }
        ... on VideoMetadata {
            ...VideoMetadata
        }
        ... on EmbedMetadata {
            ...EmbedMetadata
        }
        ... on EventMetadata {
            ...EventMetadata
        }
        ... on LivestreamMetadata {
            ...LivestreamMetadata
        }
        ... on MintMetadata {
            ...MintMetadata
        }
        ... on SpaceMetadata {
            ...SpaceMetadata
        }
        ... on StoryMetadata {
            ...StoryMetadata
        }
        ... on ThreeDMetadata {
            ...ThreeDMetadata
        }
        ... on TransactionMetadata {
            ...TransactionMetadata
        }
        ... on LinkMetadata {
            ...LinkMetadata
        }
        ... on UnknownPostMetadata {
            ...UnknownPostMetadata
        }
    }
`);
