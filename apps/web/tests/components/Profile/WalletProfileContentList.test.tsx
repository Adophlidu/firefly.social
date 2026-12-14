/// @vitest-environment jsdom

import { WalletProfileCategory } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { WalletProfileContentList } from '#/components/Profile/WalletProfileContentList.js';

const mocks = vi.hoisted(() => ({ cardsFlag: { current: true } }));

vi.mock('#/constants/featureFlags.js', () => ({
    FEATURE_FLAGS: {
        get cards() {
            return mocks.cardsFlag.current;
        },
    },
}));
vi.mock('#/components/Cards/Profile/ProfileCardsCollection.js', () => ({
    ProfileCardsCollection: ({ address }: { address: string }) => <div>collection of {address}</div>,
}));
vi.mock('#/components/NotFound.js', () => ({ NotFound: () => <div>not found</div> }));
vi.mock('#/components/Activities/ProfileActivities.js', () => ({ ProfileActivities: () => null }));
vi.mock('#/components/Prediction/ProfilePredictionTimeline.js', () => ({ ProfilePredictionTimeline: () => null }));
vi.mock('#/components/Transactions/ProfileTransactions.js', () => ({ ProfileTransactions: () => null }));

const WALLET = '0x1111111111111111111111111111111111111111';

beforeEach(() => {
    mocks.cardsFlag.current = true;
});

afterEach(cleanup);

describe('WalletProfileContentList', () => {
    test('renders the Collections tab when the Cards flag is on', () => {
        render(<WalletProfileContentList type={WalletProfileCategory.Cards} address={WALLET} />);

        expect(screen.getByText(`collection of ${WALLET}`)).toBeTruthy();
    });

    test('renders not found for the Collections tab when the Cards flag is off', () => {
        mocks.cardsFlag.current = false;
        render(<WalletProfileContentList type={WalletProfileCategory.Cards} address={WALLET} />);

        expect(screen.getByText('not found')).toBeTruthy();
        expect(screen.queryByText(`collection of ${WALLET}`)).toBeNull();
    });
});
