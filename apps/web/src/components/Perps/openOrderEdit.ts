import type { PerpsOrderEditField } from '@dimensiondev/iframe-bridge';
import { normalizePriceInput, validatePerpsPriceInput } from '@dimensiondev/perps-core';
import { canonicalizePerpsPrice, canonicalizePerpsSize, normalizePerpsSizeInput } from '@dimensiondev/perps-core/utils';
import BigNumber from 'bignumber.js';

export function normalizeOpenOrderEditInput(value: string, field: PerpsOrderEditField, szDecimals: number) {
    if (field === 'size') return normalizePerpsSizeInput(value, szDecimals);
    const normalized = normalizePriceInput(value);
    return validatePerpsPriceInput(normalized, szDecimals) ? normalized : null;
}

export function canonicalizeOpenOrderEditValue(value: string, field: PerpsOrderEditField, szDecimals: number) {
    return field === 'price' ? canonicalizePerpsPrice(value, szDecimals) : canonicalizePerpsSize(value, szDecimals);
}

export function isOpenOrderEditChanged(value: string, currentValue: string) {
    const next = new BigNumber(value);
    const current = new BigNumber(currentValue);
    return next.isFinite() && current.isFinite() && !next.eq(current);
}

export function isValidOpenOrderEdit(value: string, field: PerpsOrderEditField, szDecimals: number) {
    if (field === 'price') {
        return validatePerpsPriceInput(value, szDecimals) && new BigNumber(value).gt(0);
    }
    const size = new BigNumber(value);
    return /^\d+(?:\.\d+)?$/.test(value) && size.isFinite() && size.gt(0) && (size.decimalPlaces() ?? 0) <= szDecimals;
}
