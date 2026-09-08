// @vitest-environment jsdom

import { render } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PerpsNotifications } from '#/components/Perps/PerpsNotifications.js';

const mocks = vi.hoisted(() => ({ login: false, address: null as string | null, start: vi.fn(), stop: vi.fn() }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.login }));
vi.mock('#/hooks/usePrivyAddresses.js', () => ({ usePrivyAddresses: () => ({ evm: mocks.address }) }));
vi.mock('#/components/Perps/startPerpsNotifications.js', () => ({ startPerpsNotifications: mocks.start }));

describe('PerpsNotifications account lifecycle', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.login = false;
        mocks.address = null;
        mocks.start.mockReturnValue(mocks.stop);
    });

    it('requires a logged-in trading address and stops on logout even if the address is still cached', () => {
        const view = render(createElement(PerpsNotifications));
        expect(mocks.start).not.toHaveBeenCalled();
        mocks.login = true;
        view.rerender(createElement(PerpsNotifications));
        expect(mocks.start).not.toHaveBeenCalled();
        mocks.address = '0x111';
        view.rerender(createElement(PerpsNotifications));
        expect(mocks.start).toHaveBeenCalledExactlyOnceWith('0x111');
        mocks.login = false;
        view.rerender(createElement(PerpsNotifications));
        expect(mocks.stop).toHaveBeenCalledTimes(1);
        view.unmount();
    });

    it('keeps the stream across rerenders and replaces it on account change', () => {
        mocks.login = true;
        mocks.address = '0x111';
        const view = render(createElement(PerpsNotifications));
        view.rerender(createElement(PerpsNotifications));
        expect(mocks.start).toHaveBeenCalledTimes(1);
        mocks.address = '0x222';
        view.rerender(createElement(PerpsNotifications));
        expect(mocks.stop).toHaveBeenCalledTimes(1);
        expect(mocks.start).toHaveBeenLastCalledWith('0x222');
        view.unmount();
        expect(mocks.stop).toHaveBeenCalledTimes(2);
    });
});
