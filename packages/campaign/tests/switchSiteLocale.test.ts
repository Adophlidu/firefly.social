import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { switchSiteLocale } from '#/i18n/switchSiteLocale.js';

const mocks = vi.hoisted(() => ({ request: vi.fn(), native: { supported: false }, isEmbedded: vi.fn() }));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    iframeBridgeProvider: { request: mocks.request },
}));
vi.mock('@dimensiondev/native-bridge', () => ({ nativeBridgeProvider: mocks.native }));
vi.mock('#/bridge/isEmbedded.js', () => ({ isEmbedded: mocks.isEmbedded }));

describe('switchSiteLocale', () => {
    beforeEach(() => {
        vi.stubGlobal('document', { cookie: '' });
        mocks.native.supported = false;
        mocks.isEmbedded.mockReturnValue(false);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetAllMocks();
    });

    it('writes the site cookie and tells the embedding site', () => {
        mocks.isEmbedded.mockReturnValue(true);
        switchSiteLocale('ja');
        expect(document.cookie).toMatch(/^locale=ja;path=\/;/);
        expect(mocks.request).toHaveBeenCalledWith(IframeBridgeMethod.CHANGE_LANGUAGE, { locale: 'ja' });
    });

    it('only writes the site cookie when the page is opened directly', () => {
        switchSiteLocale('ko');
        expect(document.cookie).toMatch(/^locale=ko;/);
        expect(mocks.request).not.toHaveBeenCalled();
    });

    it('keeps the pick out of the site cookie in the Firefly app, where LanguageSync owns it', () => {
        mocks.native.supported = true;
        switchSiteLocale('es');
        expect(document.cookie).toMatch(/^campaign-app-locale-choice=es;/);
    });
});
