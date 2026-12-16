import { FireflyApiError } from '@dimensiondev/utils/error';
import { afterEach, describe, expect, test, vi } from 'vitest';

const fetchWithSession = vi.hoisted(() => vi.fn());

vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetchWithSession } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.test' } }));

import { signOrbVoteTypedData } from '#/providers/firefly/endpoint/signOrbVoteTypedData.js';

afterEach(() => {
    vi.clearAllMocks();
});

describe('signOrbVoteTypedData', () => {
    test('posts the typed data JSON and returns the signature', async () => {
        fetchWithSession.mockResolvedValue({ code: 0, data: { signature: '0xsig', address: '0x1' } });

        await expect(signOrbVoteTypedData('{"primaryType":"Transaction"}')).resolves.toBe('0xsig');
        expect(fetchWithSession).toHaveBeenCalledWith('https://api.test/v2/lens_account/sign-typed-data', {
            method: 'POST',
            body: JSON.stringify({ json_str: '{"primaryType":"Transaction"}' }),
        });
    });

    test('throws when the backend refuses the typed data', async () => {
        fetchWithSession.mockResolvedValue({ code: 2730, error: ['Lens sign request is not allowed'] });

        await expect(signOrbVoteTypedData('{}')).rejects.toBeInstanceOf(FireflyApiError);
    });
});
