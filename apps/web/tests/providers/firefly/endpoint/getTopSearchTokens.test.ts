import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTopSearchTokens } from '#/providers/firefly/endpoint/getTopSearchTokens.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';

vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example.com' },
}));

describe('getTopSearchTokens', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('requests /v2/token/topsearch with pools=10 and formats returned tokens', async () => {
        const fetchSpy = vi.spyOn(fireflySessionHolder, 'fetch').mockResolvedValue({
            code: 0,
            data: [
                {
                    token_symbol: 'NOT',
                    token_name: 'Notcoin',
                    token_icon: 'https://example.com/not.png',
                    token_address: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
                    id: 'notcoin',
                    chain_id: 'the-open-network',
                    chain_name: 'TON',
                    chain_id_num: undefined,
                    token_price: '0.00028',
                    market_cap_usd: '28003301',
                    volume_usd: {
                        m5: '0',
                        m15: '0',
                        m30: '0',
                        h1: '0',
                        h6: '0',
                        h24: '21307',
                    },
                    price_change: {
                        m5: '0',
                        m15: '0',
                        m30: '0',
                        h1: '0',
                        h6: '0',
                        h24: '-11.88',
                    },
                },
            ],
        });

        const result = await getTopSearchTokens();

        expect(fetchSpy).toHaveBeenCalledWith('https://api.example.com/v2/token/topsearch?pools=10');
        expect(result.data).toHaveLength(1);
        expect(result.data[0]).toMatchObject({
            symbol: 'NOT',
            address: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
            price: '0.00028',
            volume: '21307',
            priceChange: -11.88,
        });
    });

    it('returns an empty page instead of throwing when backend returns data: null', async () => {
        vi.spyOn(fireflySessionHolder, 'fetch').mockResolvedValue({
            code: 0,
            data: null,
        });

        const result = await getTopSearchTokens();

        expect(result.data).toEqual([]);
    });
});
