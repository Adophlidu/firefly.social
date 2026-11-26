// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { AnchorLink } from '@tests/fixtures/components.js';

const mocks = vi.hoisted(() => ({ identity: null as null | { name?: string } }));

vi.mock('#/hooks/useWalletSocialIdentity.js', () => ({
    useWalletSocialIdentity: () => ({ data: mocks.identity }),
}));
vi.mock('#/components/Link.js', () => ({ Link: AnchorLink }));
vi.mock('#/components/TimeStampFormatter.js', () => ({ TimestampFormatter: () => <time /> }));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => <img alt="" /> }));

const { TakeTraderRow } = await import('#/components/Takes/TakeTraderRow.js');

const WALLET = '0x1234567890abcdef1234567890abcdef12345678';
const CLAIMED = {
    wallet: { senderWallet: WALLET },
    identities: { platform: 'firefly' as const, id: '1', name: 'vitalik.eth' },
};

afterEach(() => {
    cleanup();
    mocks.identity = null;
});

describe('TakeTraderRow', () => {
    test('ignores the name the Take context attaches to the wallet', () => {
        render(<TakeTraderRow wallet={WALLET} creatorIdentities={CLAIMED} platformIcon={null} />);
        expect(screen.queryByText('vitalik.eth')).toBeNull();
        expect(screen.getByText('0x1234...5678')).toBeTruthy();
    });

    test('shows the name Firefly resolves for the address', () => {
        mocks.identity = { name: 'Real Trader' };
        render(<TakeTraderRow wallet={WALLET} creatorIdentities={CLAIMED} platformIcon={null} />);
        expect(screen.getByText('Real Trader')).toBeTruthy();
        expect(screen.queryByText('vitalik.eth')).toBeNull();
    });
});
