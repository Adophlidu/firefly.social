import { PERPS_USDC_DECIMALS } from '#/constants/hyperliquid.js';

/**
 * Converts a human-readable USDC amount into the raw string the Relay withdraw API
 * expects (Hyperliquid's 8 decimals — NOT EVM-USDC's 6). Returns null for empty,
 * zero, negative or non-finite input so callers can keep the quote query disabled.
 */
export function parsePerpsUsdcAmount(amount: string): string | null {
    if (!amount) return null;
    const [integer = '0', fraction = ''] = amount.replace(/,/g, '').split('.');
    const value = Number(`${integer}.${fraction}`);
    if (!Number.isFinite(value) || value <= 0) return null;
    if (fraction.length > PERPS_USDC_DECIMALS) return null;
    const padded = fraction.padEnd(PERPS_USDC_DECIMALS, '0');
    const raw = `${integer}${padded}`;
    return raw.replace(/^0+(?=\d)/, '');
}
