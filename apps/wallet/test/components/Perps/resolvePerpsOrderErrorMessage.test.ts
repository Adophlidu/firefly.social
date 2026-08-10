import { i18n } from '@lingui/core';
import { beforeEach, describe, expect, it } from 'vitest';

import { resolvePerpsOrderErrorMessage } from '#/components/Perps/resolvePerpsOrderErrorMessage.js';
import { messages as zhHansMessages } from '#/locales/zh-Hans/messages.js';

describe('resolvePerpsOrderErrorMessage', () => {
    beforeEach(() => i18n.loadAndActivate({ locale: 'en', messages: {} }));

    it('removes the SDK order index from a single-order failure', () => {
        expect(
            resolvePerpsOrderErrorMessage('Order 0: Order price cannot be more than 95% away from the reference price'),
        ).toBe('Order price cannot be more than 95% away from the reference price');
    });

    it('preserves the friendly minimum order value message', () => {
        expect(resolvePerpsOrderErrorMessage('Order 0: Order must have minimum value of $10.')).toBe(
            'Minimum order value is 10 USDC.',
        );
    });

    it('maps Hyperliquid reduce-only failures to a friendly message', () => {
        expect(resolvePerpsOrderErrorMessage('Order 0: Reduce only order would increase position.\nasset=0')).toBe(
            'Reduce Only order is too large.',
        );
    });

    it('localizes known client-side errors while preserving unknown errors', () => {
        i18n.loadAndActivate({ locale: 'zh-Hans', messages: zhHansMessages });

        expect(resolvePerpsOrderErrorMessage('Enter a valid order size.')).toBe('请输入有效的委托数量。');
        expect(resolvePerpsOrderErrorMessage('Exchange temporarily unavailable.')).toBe(
            'Exchange temporarily unavailable.',
        );
    });
});
