import { parseJson } from '@dimensiondev/utils/parseJson';

import { queryLensGraphQL } from '#/providers/lens/lensGraphQL.js';
import type { LensSession } from '#/providers/lens/Session.js';

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L19-L27
const LENS_CHALLENGE_MUTATION = `
    mutation FireflyLensChallenge($request: ChallengeRequest!) {
        value: challenge(request: $request) {
            id
            text
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts#L91-L99
const LENS_AUTHENTICATE_MUTATION = `
    mutation FireflyLensAuthenticate($request: SignedAuthChallenge!) {
        value: authenticate(request: $request) {
            __typename
            ... on AuthenticationTokens {
                accessToken
                refreshToken
                idToken
            }
            ... on ExpiredChallengeError {
                reason
            }
            ... on ForbiddenError {
                reason
            }
            ... on WrongSignerError {
                reason
            }
        }
    }
`;

// https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/graphql/src/authentication.ts
const LENS_REVOKE_AUTHENTICATION_MUTATION = `
    mutation FireflyLensRevokeAuthentication($request: RevokeAuthenticationRequest!) {
        value: revokeAuthentication(request: $request)
    }
`;

export type LensChallengeRequest =
    | { accountManager: { manager: string; account: string; app?: string } }
    | { accountOwner: { owner: string; account: string; app?: string } }
    | { onboardingUser: { wallet: string; app?: string } };

export type LensAuthenticationResult =
    | { __typename: 'AuthenticationTokens'; accessToken: string; refreshToken: string; idToken: string }
    | { __typename: 'ExpiredChallengeError' | 'ForbiddenError' | 'WrongSignerError'; reason: string };

export interface LensAuthenticationTokens {
    accessToken: string;
    refreshToken: string;
    idToken: string;
}

export async function authenticateLens(
    request: LensChallengeRequest,
    signMessage: (message: string) => Promise<string>,
): Promise<LensAuthenticationTokens> {
    const { value: challenge } = await queryLensGraphQL<
        { value: { id: string; text: string } },
        { request: LensChallengeRequest }
    >('FireflyLensChallenge', LENS_CHALLENGE_MUTATION, { request }, undefined, { withSession: false });
    const signature = await signMessage(challenge.text);
    const { value: authentication } = await queryLensGraphQL<
        { value: LensAuthenticationResult },
        { request: { id: string; signature: string } }
    >('FireflyLensAuthenticate', LENS_AUTHENTICATE_MUTATION, { request: { id: challenge.id, signature } }, undefined, {
        withSession: false,
    });
    if (authentication.__typename !== 'AuthenticationTokens') {
        throw new Error(authentication.reason || `Lens authentication failed: ${authentication.__typename}`);
    }
    const { accessToken, refreshToken, idToken } = authentication;
    return { accessToken, refreshToken, idToken };
}

interface LensIdTokenClaims {
    act?: { sub?: unknown };
    sub?: unknown;
    sid?: unknown;
    // Lens SDK ROLE_CLAIM: https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/client/src/tokens.ts#L528-L530
    'tag:lens.dev,2024:role'?: unknown;
}

function decodeLensIdToken(token: string): LensIdTokenClaims {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) throw new Error('Invalid Lens identity token');

    const base64Payload = encodedPayload
        .replaceAll('-', '+')
        .replaceAll('_', '/')
        .padEnd(Math.ceil(encodedPayload.length / 4) * 4, '=');
    const decodedPayload = new TextDecoder().decode(
        Uint8Array.from(atob(base64Payload), (character) => character.charCodeAt(0)),
    );
    const claims = parseJson<LensIdTokenClaims>(decodedPayload);
    if (!claims) throw new Error('Invalid Lens identity token');
    return claims;
}

export function getLensAuthenticationId(idToken: string) {
    const authenticationId = decodeLensIdToken(idToken).sid;
    if (typeof authenticationId !== 'string') throw new Error('Lens authentication ID not found');
    return authenticationId;
}

function getLensAuthenticatedUser(idToken: string) {
    const claims = decodeLensIdToken(idToken);
    const role = claims['tag:lens.dev,2024:role'];
    // Lens SDK maps Account Manager and Account Owner roles to the actor claim: https://github.com/lens-protocol/lens-sdk/blob/c252576efb51fd1d7e6d02ce134585638d9a925d/packages/client/src/AuthenticatedUser.ts#L351-L391
    const address = (() => {
        switch (role) {
            case 'ACCOUNT_MANAGER':
            case 'ACCOUNT_OWNER':
                return claims.act?.sub;
            case 'BUILDER':
            case 'ONBOARDING_USER':
                return claims.sub;
            default:
                throw new Error(`Unexpected Lens authenticated role: ${String(role)}`);
        }
    })();
    if (typeof address !== 'string') throw new Error('Lens authenticated address not found');
    if (typeof claims.sub !== 'string') throw new Error('Lens authenticated signer not found');
    return { address, signer: claims.sub };
}

export function getLensAuthenticatedAddress(idToken: string) {
    return getLensAuthenticatedUser(idToken).address;
}

export function getLensAuthenticatedSigner(idToken: string) {
    return getLensAuthenticatedUser(idToken).signer;
}

export async function revokeLensAuthentication(session: LensSession) {
    await queryLensGraphQL<{ value: boolean }, { request: { authenticationId: string } }>(
        'FireflyLensRevokeAuthentication',
        LENS_REVOKE_AUTHENTICATION_MUTATION,
        { request: { authenticationId: getLensAuthenticationId(session.identityToken) } },
        undefined,
        { accessToken: session.token },
    );
}
