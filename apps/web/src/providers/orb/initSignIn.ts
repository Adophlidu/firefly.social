import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { SignInResponseData } from '#/providers/orb/type.js';
import type { ResponseJson } from '#/types/utility.js';

export async function initSignIn() {
    const response = await fetchJson<ResponseJson<SignInResponseData>>('/api/orb/init-sign-in');
    const data = resolveResponseData(response, 'Failed to init sign in orb');
    return data;
}
