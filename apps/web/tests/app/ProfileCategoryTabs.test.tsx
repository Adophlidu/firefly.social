/// @vitest-environment jsdom

import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ProfileCategoryTabs } from '#/app/[locale]/(normal)/(detail)/profile/pages/ProfileCategoryTabs.js';

const mocks = vi.hoisted(() => ({
    cardsFlag: { current: true },
    hasAccount: { current: true },
    useRenaissUser: vi.fn(),
}));

vi.mock('#/constants/featureFlags.js', () => ({
    FEATURE_FLAGS: {
        get cards() {
            return mocks.cardsFlag.current;
        },
    },
}));
vi.mock('#/hooks/cards/useRenaissUser.js', () => ({
    useRenaissUser: (address: string | null) => {
        mocks.useRenaissUser(address);
        return { hasAccount: !!address && mocks.hasAccount.current };
    },
}));
vi.mock('#/contexts/ProfileContext.js', async () => {
    const { createContext } = await import('react');
    return { ProfileContext: createContext({}) };
});
vi.mock('#/hooks/useExploreDataSwitchConfig.js', () => ({ useExploreDataSwitchConfig: () => ({ status: false }) }));
vi.mock('#/hooks/useCurrentFireflyProfiles.js', () => ({ useCurrentFireflyProfilesAll: () => [] }));
vi.mock('#/helpers/getProfileUrl.js', () => ({
    getProfileUrl: (_: unknown, type: string) => `/profile/${type}`,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('#/components/HomeTab/ActivitiesFilter.js', () => ({ ActivitiesFilter: () => null }));
vi.mock('#/components/Transactions/TradesTypeFilter.js', () => ({ TradesTypeFilter: () => null }));
vi.mock('#/components/TrumpTruthSocial/ToggleEnableButton.js', () => ({ ToggleEnableButton: () => null }));
vi.mock('#/providers/telemetry/captureProfileTabEvent.js', () => ({
    captureProfileTabClick: vi.fn(),
    captureProfileTabClickSimple: vi.fn(),
}));
vi.mock('#/providers/telemetry/index.js', () => ({ TelemetryProvider: { captureEventInSafe: vi.fn() } }));

const WALLET = '0x1111111111111111111111111111111111111111';

function renderTabs(category = WalletProfileCategory.Transactions) {
    return render(<ProfileCategoryTabs source={Source.Wallet} id={WALLET} category={category} />);
}

beforeEach(() => {
    mocks.cardsFlag.current = true;
    mocks.hasAccount.current = true;
    mocks.useRenaissUser.mockReset();
});

afterEach(cleanup);

describe('ProfileCategoryTabs Collections tab', () => {
    test('shows Collections for a wallet with a Renaiss account', () => {
        renderTabs();

        expect(screen.getByText('Collections')).toBeTruthy();
        expect(mocks.useRenaissUser).toHaveBeenCalledWith(WALLET);
    });

    test('hides Collections for a wallet without an account', () => {
        mocks.hasAccount.current = false;
        renderTabs();

        expect(screen.queryByText('Collections')).toBeNull();
    });

    test('never shows Collections nor looks the wallet up while the Cards flag is off', () => {
        mocks.cardsFlag.current = false;
        renderTabs(WalletProfileCategory.Cards);

        expect(screen.queryByText('Collections')).toBeNull();
        expect(mocks.useRenaissUser).not.toHaveBeenCalledWith(WALLET);
        expect(screen.getByText('Trades')).toBeTruthy();
    });
});
