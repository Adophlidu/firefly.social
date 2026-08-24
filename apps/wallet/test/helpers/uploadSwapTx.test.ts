import { describe, expect, it, vi } from 'vitest';

import { uploadSwapTx } from '../../src/helpers/swap/uploadSwapTx.js';
import type { SwapEndpoint } from '../../src/providers/swap/swapEndpoint.js';

function createEndpoint() {
    return {
        uploadSwap: vi.fn().mockResolvedValue(true),
        getSwapDetail: vi.fn().mockResolvedValue({ txStatus: 'pending' }),
    } as unknown as SwapEndpoint;
}

describe('uploadSwapTx', () => {
    it('keeps the existing transaction upload contract unchanged', async () => {
        const endpoint = createEndpoint();

        await uploadSwapTx(endpoint, 1, '0xhash', false);

        expect(endpoint.uploadSwap).toHaveBeenCalledWith({ chain_id: 1, hash: '0xhash', is_bridge: false });
        expect(endpoint.getSwapDetail).toHaveBeenCalledWith({ chain_id: 1, hash: '0xhash', is_bridge: false });
    });

    it('marks an order UID as an intent for upload and detail lookup', async () => {
        const endpoint = createEndpoint();

        await uploadSwapTx(endpoint, 56, 'order-uid', false, true);

        expect(endpoint.uploadSwap).toHaveBeenCalledWith({
            chain_id: 56,
            hash: 'order-uid',
            is_bridge: false,
            is_intent: true,
        });
        expect(endpoint.getSwapDetail).toHaveBeenCalledWith({
            chain_id: 56,
            hash: 'order-uid',
            is_bridge: false,
            is_intent: true,
        });
    });
});
