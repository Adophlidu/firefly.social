/// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CardsDisclaimerGate } from '#/components/Cards/Gacha/CardsDisclaimerGate.js';
import { CARDS_DISCLAIMER_STORAGE_KEY } from '#/constants/cards.js';
import type { VisitorGeo } from '#/helpers/cards/isCardsRestrictedLocation.js';

const mocks = vi.hoisted(() => ({
    open: vi.fn<() => Promise<boolean>>(),
    close: vi.fn(),
    geo: { current: undefined as VisitorGeo | undefined },
    geoEnabled: vi.fn<(enabled?: boolean) => void>(),
}));

vi.mock('#/controllers/openCardsDisclaimerModal.js', () => ({
    openCardsDisclaimerModal: mocks.open,
    closeCardsDisclaimerModal: mocks.close,
}));

vi.mock('#/hooks/cards/useVisitorGeo.js', () => ({
    useVisitorGeo: (enabled?: boolean) => {
        mocks.geoEnabled(enabled);
        return { data: enabled ? mocks.geo.current : undefined };
    },
}));

async function flush() {
    await act(async () => {
        await Promise.resolve();
    });
}

beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mocks.geo.current = undefined;
    mocks.open.mockResolvedValue(true);
});

afterEach(cleanup);

describe('CardsDisclaimerGate', () => {
    test('does nothing (not even a geo lookup) once acknowledged on this device', async () => {
        localStorage.setItem(CARDS_DISCLAIMER_STORAGE_KEY, '1');
        mocks.geo.current = { country: 'US', region: null };
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        expect(mocks.open).not.toHaveBeenCalled();
        expect(mocks.geoEnabled).not.toHaveBeenCalledWith(true);
    });

    test('waits for the location before deciding', async () => {
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();
        expect(mocks.open).not.toHaveBeenCalled();
    });

    test('opens for a restricted country and persists the acknowledgement', async () => {
        mocks.geo.current = { country: 'US', region: null };
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        expect(mocks.open).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem(CARDS_DISCLAIMER_STORAGE_KEY)).toBe('1');
    });

    test('opens for an unknown location', async () => {
        mocks.geo.current = { country: null, region: null };
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        expect(mocks.open).toHaveBeenCalledTimes(1);
    });

    test('stays closed for a visitor outside the restricted list', async () => {
        mocks.geo.current = { country: 'JP', region: null };
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        expect(mocks.open).not.toHaveBeenCalled();
    });

    test('dismissing only closes it: no acknowledgement and no navigation', async () => {
        mocks.open.mockResolvedValue(false);
        mocks.geo.current = { country: 'UA', region: '43' };
        render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        expect(mocks.open).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem(CARDS_DISCLAIMER_STORAGE_KEY)).toBeNull();
    });

    test('closes a pending disclaimer when the pack page unmounts', async () => {
        mocks.open.mockReturnValue(new Promise<boolean>(() => {}));
        mocks.geo.current = { country: 'US', region: null };
        const { unmount } = render(<CardsDisclaimerGate slug="pack" />);
        await flush();

        unmount();
        expect(mocks.close).toHaveBeenCalledWith(null);
    });
});
