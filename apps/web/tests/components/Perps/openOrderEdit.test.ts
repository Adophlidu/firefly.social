import { describe, expect, it } from 'vitest';

import {
    canonicalizeOpenOrderEditValue,
    isOpenOrderEditChanged,
    isValidOpenOrderEdit,
    normalizeOpenOrderEditInput,
} from '#/components/Perps/openOrderEdit.js';

describe('open order inline editing', () => {
    it('validates size against the market lot precision', () => {
        expect(isValidOpenOrderEdit('0.0322', 'size', 4)).toBe(true);
        expect(isValidOpenOrderEdit('0.03221', 'size', 4)).toBe(false);
        expect(isValidOpenOrderEdit('0', 'size', 4)).toBe(false);
    });

    it('validates price against the Hyperliquid tick size', () => {
        expect(isValidOpenOrderEdit('1918.1', 'price', 4)).toBe(true);
        expect(isValidOpenOrderEdit('1918.05', 'price', 4)).toBe(false);
    });

    it('normalizes localized decimal input', () => {
        expect(normalizeOpenOrderEditInput('0。02', 'price', 4)).toBe('0.02');
        expect(normalizeOpenOrderEditInput('1。23', 'size', 2)).toBe('1.23');
        expect(normalizeOpenOrderEditInput('1.234', 'size', 2)).toBeNull();
    });

    it('rejects price input beyond the contract tick rules', () => {
        expect(normalizeOpenOrderEditInput('62872', 'price', 5)).toBe('62872');
        expect(normalizeOpenOrderEditInput('62872.', 'price', 5)).toBeNull();
        expect(normalizeOpenOrderEditInput('62871.3453434', 'price', 5)).toBeNull();
        expect(normalizeOpenOrderEditInput('1918.1', 'price', 4)).toBe('1918.1');
        expect(normalizeOpenOrderEditInput('1918.05', 'price', 4)).toBeNull();
    });

    it('canonicalizes the initial edit value', () => {
        expect(canonicalizeOpenOrderEditValue('62872.0', 'price', 5)).toBe('62872');
        expect(canonicalizeOpenOrderEditValue('0.000450', 'size', 5)).toBe('0.00045');
    });

    it('only treats numerically different values as changed', () => {
        expect(isOpenOrderEditChanged('0.0322', '0.0322')).toBe(false);
        expect(isOpenOrderEditChanged('0.03220', '0.0322')).toBe(false);
        expect(isOpenOrderEditChanged('0.0323', '0.0322')).toBe(true);
    });
});
