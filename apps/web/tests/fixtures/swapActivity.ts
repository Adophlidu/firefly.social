import type { SwapActivity } from '#/providers/types/Firefly.js';

/**
 * A minimal successful single-chain swap with no token metadata.
 *
 * Every field a test does not care about is pinned here so a call site only
 * spells out the values its assertions actually depend on.
 */
export function createSwapActivity(overrides: Partial<SwapActivity> = {}): SwapActivity {
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash: '0xhash',
        router_address: '',
        dex_name: '',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: null,
        to_token: null,
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        followingSources: [],
        ...overrides,
    };
}
