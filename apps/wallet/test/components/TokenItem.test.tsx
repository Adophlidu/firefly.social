/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TokenItem } from '#/components/TokenItem.js';

/**
 * Portfolio lists (wallet home and /tokens crypto tab) display sub-cent
 * holdings — including unpriced/zero-price positive balances — as "<$0.01".
 * Zero holdings stay "$0".
 */

vi.mock('#/components/TokenIcon.js', () => ({
    TokenIcon: () => createElement('span', { 'data-testid': 'token-icon' }),
}));

const baseToken = {
    price: '1',
    amount: '1',
    name: 'Test Token',
    balance: '1',
    symbol: 'TT',
    id: 'test-token',
    logoUrl: null,
    chainLogoUrl: null,
    chainId: 1,
    decimals: 18,
    custom: false,
};

let container: HTMLElement;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function renderUsd(price: string, amount: string, variant?: 'default' | 'portfolio') {
    const props = {
        token: { ...baseToken, price, amount },
        ...(variant ? { variant } : {}),
    };
    await act(async () => {
        root.render(createElement(I18nProvider, { i18n }, createElement(TokenItem, props)));
    });
    const spans = container.querySelectorAll('span');
    return [...spans].map((span) => span.textContent ?? '').join(' ');
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.load('en', {});
    i18n.activate('en');
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(() => {
    root.unmount();
    container.remove();
});

describe('TokenItem portfolio USD value', () => {
    it('renders sub-cent values as "<$0.01" in the portfolio variant', async () => {
        // 0.02 × 0.25 = $0.005
        expect(await renderUsd('0.02', '0.25', 'portfolio')).toContain('<$0.01');
    });

    it('renders zero-price positive holdings as "<$0.01" in the portfolio variant', async () => {
        expect(await renderUsd('0', '5', 'portfolio')).toContain('<$0.01');
        expect(await renderUsd('', '2', 'portfolio')).toContain('<$0.01');
    });

    it('keeps zero holdings as "$0" in the portfolio variant', async () => {
        expect(await renderUsd('5', '0', 'portfolio')).toContain('$0');
        expect(await renderUsd('5', '0', 'portfolio')).not.toContain('<$0.01');
        expect(await renderUsd('0', '0', 'portfolio')).toContain('$0');
        expect(await renderUsd('0', '0', 'portfolio')).not.toContain('<$0.01');
    });

    it('formats cent-and-above values with two decimals in the portfolio variant', async () => {
        // 2.01 × 1 = $2.01
        expect(await renderUsd('2.01', '1', 'portfolio')).toContain('$2.01');
    });

    it('keeps the subscript notation in the default variant', async () => {
        const text = await renderUsd('0.02', '0.25');
        expect(text).toContain('0.005');
        expect(text).not.toContain('<$0.01');
    });
});
