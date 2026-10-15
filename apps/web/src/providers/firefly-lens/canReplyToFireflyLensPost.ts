import { AuthenticationError } from '@dimensiondev/utils/error';

import { fetchFireflyLensSession } from '#/providers/firefly-lens/fetchFireflyLensSession.js';
import { queryFireflyLensGraphQL } from '#/providers/firefly-lens/fireflyLensGraphQL.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/post.ts#L82-L90
// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/fragments/post.ts
const FIREFLY_LENS_REPLY_PERMISSION_QUERY = `
    query FireflyLensReplyPermission($request: PostRequest!) {
        value: post(request: $request) {
            ... on Post {
                operations { canComment { __typename } }
            }
        }
    }
`;

export async function canReplyToFireflyLensPost(postId: string) {
    const session = await fetchFireflyLensSession();
    if (!session) throw new AuthenticationError('No Firefly Lens session found');
    if (fireflyLensSessionHolder.session?.token !== session.token) {
        await fireflyLensSessionHolder.resumeSession(session);
    }
    const { value } = await queryFireflyLensGraphQL<
        { value: { operations?: { canComment: { __typename: string } } | null } | null },
        { request: { post: string } }
    >('FireflyLensReplyPermission', FIREFLY_LENS_REPLY_PERMISSION_QUERY, { request: { post: postId } });
    return value?.operations?.canComment.__typename === 'PostOperationValidationPassed';
}
