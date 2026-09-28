import { NODE_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type { AuthOptions } from 'next-auth';
import type { Provider } from 'next-auth/providers/index';

import { AppleProvider } from '#/esm/AppleProvider.js';
import { GoogleProvider } from '#/esm/GoogleProvider.js';
import { TwitterProvider } from '#/esm/TwitterProvider.js';
import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';

const providers: Provider[] = [
    TwitterProvider({
        id: 'twitter',
        clientId: envs.internal.TWITTER_CLIENT_ID,
        clientSecret: envs.internal.TWITTER_CLIENT_SECRET,
        // next-auth 4.x still points its OAuth 1.0a Twitter provider at api.twitter.com,
        // which X answers with a 301 to api.x.com on every step. Point at api.x.com
        // directly so the sign-in redirect skips that hop.
        authorization: 'https://api.x.com/oauth/authenticate',
        requestTokenUrl: 'https://api.x.com/oauth/request_token',
        accessTokenUrl: 'https://api.x.com/oauth/access_token',
        profileUrl: 'https://api.x.com/1.1/account/verify_credentials.json?include_email=true',
    }),
    AppleProvider({
        clientId: envs.internal.APPLE_CLIENT_ID,
        // will expire at 2025/5/9
        clientSecret: envs.internal.APPLE_CLIENT_SECRET,
        checks: 'nonce',
    }),
    GoogleProvider({
        clientId: envs.internal.GOOGLE_CLIENT_ID,
        clientSecret: envs.internal.GOOGLE_CLIENT_SECRET,
    }),
];

export const authOptions: AuthOptions = {
    debug: envs.shared.NODE_ENV === NODE_ENV.Development,
    providers,
    useSecureCookies: envs.shared.NODE_ENV === NODE_ENV.Production,
    cookies: {
        // Apple Sign-In uses form_post (cross-origin POST from appleid.apple.com).
        // SameSite=Lax cookies are not sent with cross-origin POSTs, so we must set
        // SameSite=none on all cookies that need to survive the Apple callback round-trip.
        callbackUrl: {
            name: 'next-auth.callback-url',
            options: {
                httpOnly: true,
                sameSite: 'none',
                path: '/',
                secure: true,
            },
        },
        nonce: {
            name: 'next-auth.nonce',
            options: {
                httpOnly: true,
                sameSite: 'none',
                path: '/',
                secure: true,
            },
        },
        pkceCodeVerifier: {
            name: 'next-auth.pkce.code_verifier',
            options: {
                httpOnly: true,
                sameSite: 'none',
                path: '/',
                secure: true,
            },
        },
    },
    callbacks: {
        session: async (options) => {
            const { session, token } = options;

            return {
                ...session,
                type: token.type,
                user: {
                    ...session.user,
                    id: token.sub,
                },
                token: {
                    id_token: token.id_token,
                    nonce: token.nonce,
                    createdAt: token.iat,
                    expiresAt: token.exp,
                },
            };
        },
        jwt: async ({ token, account, session, ...rest }) => {
            if (account?.provider) {
                token.type = resolveSourceFromUrl(account.provider);
            }

            if (account?.provider && !token[account.provider]) {
                token[account.provider] = {};
            }

            // SECURITY WARNING: OAuth tokens are stored in JWT which is signed but not encrypted
            // Consider storing these server-side and only storing a reference in the JWT
            // For now, keeping this for backward compatibility but should be refactored
            if (account?.oauth_token && account?.oauth_token_secret) {
                token[account.provider] = {
                    oauthToken: account.oauth_token,
                    oauthTokenSecret: account.oauth_token_secret,
                };
            }

            if (account?.id_token) {
                token.id_token = account.id_token;
            }

            // Apple Sign-In passes nonce on the OAuth profile object during the JWT callback.
            const profile = rest.profile as { nonce?: string } | undefined;
            if (profile?.nonce) {
                token.nonce = profile.nonce;
            }

            return token;
        },
    },
};
