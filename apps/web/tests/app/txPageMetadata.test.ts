import { describe, expect, test, vi } from 'vitest';

import { generateMetadata } from '#/app/[locale]/(normal)/(detail)/tx/[chain_id]/[hash]/page.js';

vi.mock('#/app/[locale]/(normal)/(detail)/tx/[chain_id]/[hash]/TipsDetailWithView.js', () => ({
    TipsDetailWithView: () => null,
}));
vi.mock('#/components/Swap/SwapDetail.js', () => ({ SwapDetail: () => null }));
vi.mock('#/providers/firefly/metadata/getTransactionPageData.js', () => ({
    getTransactionPageData: vi.fn(),
}));

function createPageProps(searchParams: { intent?: string; is_intent?: string } = {}) {
    return {
        params: Promise.resolve({ chain_id: '56', hash: 'order-uid' }),
        searchParams: Promise.resolve(searchParams),
        children: null,
    };
}

describe('transaction page metadata', () => {
    test.each([{ intent: 'true' }, { is_intent: 'true' }])(
        'preserves a normalized intent marker for $intent metadata',
        async (searchParams) => {
            const metadata = await generateMetadata(createPageProps(searchParams));

            expect(metadata.openGraph?.url).toBe('https://firefly.social/tx/56/order-uid?intent=true');
            expect(metadata.alternates?.canonical).toBe('https://firefly.social/tx/56/order-uid?intent=true');
        },
    );

    test('keeps regular transaction metadata URLs unchanged', async () => {
        const metadata = await generateMetadata(createPageProps());

        expect(metadata.openGraph?.url).toBe('https://firefly.social/tx/56/order-uid');
        expect(metadata.alternates?.canonical).toBe('https://firefly.social/tx/56/order-uid');
    });
});
