// @vitest-environment jsdom

import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CardsHistoryRow } from '#/components/Cards/CardsHistoryRow.js';
import { toCardsHistoryRow } from '#/components/Cards/toCardsHistoryRow.js';

import { activityFixture, usdt } from './fixtures.js';
import { mount } from './render.js';

vi.mock('#/components/Cards/icons/arrow-up-right.svg', () => ({ default: () => null }));
vi.mock('#/components/Cards/icons/buy-back.svg', () => ({ default: () => null }));
vi.mock('#/components/Cards/icons/gacha.svg', () => ({ default: () => null }));
vi.mock('#/components/Cards/icons/pull.svg', () => ({ default: () => null }));

let view: ReturnType<typeof mount> | undefined;

afterEach(() => {
    view?.unmount();
    view = undefined;
});

function renderRow(overrides: Parameters<typeof activityFixture>[0], txUrl: string | null) {
    const row = toCardsHistoryRow(activityFixture(overrides));
    if (!row) throw new Error('the activity maps to no row');
    view = mount(createElement(CardsHistoryRow, { row, txUrl, locale: 'en' }));
    return view.container;
}

describe('CardsHistoryRow', () => {
    it('shows a Deposit from the Tokens account and a bridged Withdraw to an address', () => {
        const me = '0x00000000000000000000000000000000000000aa';
        const funding = (type: 'deposit' | 'withdraw', detail: Record<string, unknown>) =>
            toCardsHistoryRow(
                activityFixture({
                    type,
                    amount: usdt(5),
                    depositWithdraw: {
                        tx_type: type,
                        target_address: me,
                        amount: usdt(5),
                        chain_id: 56,
                        log_index: 1,
                        ...detail,
                    },
                }),
                undefined,
                me,
            );

        const deposit = funding('deposit', {});
        if (!deposit) throw new Error('the deposit maps to no row');
        view = mount(createElement(CardsHistoryRow, { row: deposit, txUrl: null, locale: 'en' }));
        expect(view.container.textContent).toContain('Deposit');
        expect(view.container.textContent).toContain('From Tokens Account');
        expect(view.container.textContent).toContain('+$5');
        expect(view.container.textContent).not.toContain('Timburr');
        view.unmount();

        const withdraw = funding('withdraw', {
            target_address: '0xbeef00000000000000000000000000000000beef',
            target_chain_id: 42161,
        });
        if (!withdraw) throw new Error('the withdrawal maps to no row');
        view = mount(createElement(CardsHistoryRow, { row: withdraw, txUrl: null, locale: 'en' }));
        const text = view.container.textContent ?? '';
        expect(text).toContain('Withdraw');
        expect(text).toMatch(/To 0xbeef.*beef · Arbitrum/i);
        expect(text).toContain('-$5');
    });

    it('shows a Gacha row with the pack, the debit and the transaction link', () => {
        const container = renderRow({}, 'https://bscscan.com/tx/0xabc');
        const text = container.textContent ?? '';

        expect(text).toContain('Gacha');
        expect(text).toContain('#109 Timburr');
        expect(text).toContain('PANDORA 28');
        expect(text).toContain('-$28');
        const link = container.querySelector('a[aria-label="View transaction"]');
        expect(link?.getAttribute('href')).toBe('https://bscscan.com/tx/0xabc');
        expect(link?.getAttribute('target')).toBe('_blank');
        expect(link?.getAttribute('rel')).toContain('noopener');
    });

    it('shows the series in grey over the name in the primary colour when the card has one', () => {
        const card = activityFixture().card;
        const container = renderRow({ card: card ? { ...card, setName: 'Art Rare' } : null }, null);
        const lines = [...container.querySelectorAll('p')];
        const series = lines.find((line) => line.textContent === 'Art Rare');
        const name = lines.find((line) => line.textContent === '#109 Timburr');

        expect(series?.className).toContain('text-ui-v2-text-tertiary');
        expect(name?.className).toContain('text-ui-v2-text-primary');
        expect(series?.compareDocumentPosition(name!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('shows a Buy Back row with the credit', () => {
        const text = renderRow({ type: 'buyback', item: null }, null).textContent ?? '';
        expect(text).toContain('Buy Back');
        expect(text).toContain('+$28');
    });

    it('shows a Pull row without an amount, and no link without a transaction', () => {
        const container = renderRow({ type: 'pull' }, null);
        expect(container.textContent).toContain('Pull');
        expect(container.textContent).not.toContain('$');
        expect(container.querySelector('a')).toBeNull();
    });
});
