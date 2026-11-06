'use client';

import { CurrencyType } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { useLingui } from '@lingui/react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { ExtraProps } from 'react-markdown';

import { formatLocalAmount, type LocalCurrencyType, resolveLocalCurrency } from '#/localCurrency.js';
import { ShrankPrice } from '#/ShrankPrice.js';
import { useUsdRate } from '#/usdRate.js';

interface LocalCurrency {
    currency: LocalCurrencyType;
    rate: number;
    locale: string;
}

/**
 * The reader's currency and its USD rate, or null while amounts stay in USD:
 * before mount (so server and client render start identical), for USD
 * readers, and until the rate loads or when it cannot. The currency comes
 * from the caller's `preferred` or, by default, the UI language.
 */
function useLocalCurrency(preferred?: LocalCurrencyType): LocalCurrency | null {
    const mounted = useMounted();
    const { i18n } = useLingui();
    const currency = mounted ? (preferred ?? resolveLocalCurrency(i18n.locale)) : CurrencyType.USD;
    const rate = useUsdRate(currency);
    if (currency === CurrencyType.USD || rate === undefined) return null;
    return { currency, rate, locale: i18n.locale };
}

const USD = { currency: CurrencyType.USD, rate: 1, locale: 'en' } as const;

/** Plain text for a tooltip: `0.0{5}12` back to `0.0000012`. */
function expandShrank(shrank: string): string {
    return shrank.replace(/0\.0\{(\d+)\}/, (_, zeros: string) => `0.${'0'.repeat(Number(zeros))}`);
}

interface LocalPriceProps {
    usd: number;
    /** Force the display currency; by default it follows the reader's UI language. */
    currency?: LocalCurrencyType;
    /** Abbreviate to K/M/B like market caps. */
    compact?: boolean;
    /** Fraction digits for compact amounts. */
    digits?: number;
}

/** A USD amount on a card, shown in the reader's currency with the USD value as the tooltip. */
export function LocalPrice({ usd, currency, compact, digits }: LocalPriceProps) {
    const local = useLocalCurrency(currency);
    const usdText = formatLocalAmount(usd, { ...USD, compact, digits });
    if (!local) return <ShrankPrice shrank={usdText} />;
    return (
        <span title={expandShrank(usdText)}>
            <ShrankPrice shrank={formatLocalAmount(usd, { ...local, compact, digits })} />
        </span>
    );
}

interface MarkdownPriceProps extends ComponentPropsWithoutRef<'data'>, ExtraProps {
    children?: ReactNode;
}

/**
 * A `<data value>` USD amount from the agent, shown in the reader's currency.
 * Until then (and whenever the amount does not parse) it renders the USD text
 * the agent wrote, which stays as the tooltip once converted.
 */
export function MarkdownPrice({ value, children, title, node: _node, ...props }: MarkdownPriceProps) {
    const local = useLocalCurrency();
    // The markdown `value` attribute: the USD amount.
    const usd = typeof value === 'string' ? Number(value) : Number.NaN;
    if (!local || !Number.isFinite(usd)) {
        return (
            <data value={value} title={title} {...props}>
                {children}
            </data>
        );
    }
    const usdText = typeof children === 'string' ? children : expandShrank(formatLocalAmount(usd, USD));
    return (
        <data value={value} title={title ?? usdText} {...props}>
            <ShrankPrice shrank={formatLocalAmount(usd, local)} />
        </data>
    );
}
