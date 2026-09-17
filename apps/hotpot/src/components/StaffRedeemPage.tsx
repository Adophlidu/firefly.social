'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useState } from 'react';

import { getRedeemLookup, HotpotApiError, type HotpotShop, type RedeemLookup, redeemVoucher } from '#/lib/api.js';
import { resolveShopDetails, SHOP_DETAILS } from '#/lib/shops.js';

function formatSgt(iso: string | null | undefined) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Singapore',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')} SGT`;
}

function shopLabel(shop: HotpotShop | null | undefined) {
    if (!shop) return '—';
    return SHOP_DETAILS[shop]?.name ?? shop;
}

export const StaffRedeemPage = memo(function StaffRedeemPage({ code }: { code: string }) {
    const [lookup, setLookup] = useState<RedeemLookup | null>(null);
    const [loading, setLoading] = useState(true);
    const [shop, setShop] = useState<HotpotShop | ''>('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const next = await getRedeemLookup(code);
            setLookup(next);
            if (next.status === 'valid' && next.shops?.[0]) {
                setShop(next.shops[0]);
            }
        } catch {
            setLookup({ status: 'invalid', code });
        } finally {
            setLoading(false);
        }
    }, [code]);

    useEffect(() => {
        void load();
    }, [load]);

    const onConfirm = async () => {
        if (!shop || pending) return;
        setPending(true);
        setError(null);

        try {
            const result = await redeemVoucher(code, shop);
            setLookup({
                status: 'redeemed',
                code: result.code,
                prize_amount: result.prize_amount,
                currency: result.currency,
                redeemed_at: result.redeemed_at,
                redeemed_shop: result.redeemed_shop,
            });
        } catch (err) {
            if (err instanceof HotpotApiError) {
                if (err.code === 2644) {
                    await load();
                    return;
                }
                if (err.code === 2643) {
                    setLookup({ status: 'invalid', code });
                    return;
                }
                setError(err.messages[0] ?? err.message);
            } else {
                setError('failed');
            }
        } finally {
            setPending(false);
        }
    };

    const shops = resolveShopDetails(lookup?.shops);
    const prizeAmount = lookup?.prize_amount ?? 50;
    const currency = lookup?.currency ?? 'SGD';
    const prizeLabel = currency === 'SGD' ? `SG$${prizeAmount}` : `${currency} ${prizeAmount}`;

    return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
            <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] font-bold tracking-widest text-[#fff8eb]/70 uppercase">
                    Haidilao × Firefly
                </p>
                <h1 className="font-chango text-brand-cream text-2xl">
                    <Trans>Staff Redeem</Trans>
                </h1>
                <p className="font-mono text-xs font-bold text-[#fff8eb]/80">
                    <Trans>Code: {code.toUpperCase()}</Trans>
                </p>
            </div>

            <div className="bg-brand-cream comic-border-thick shadow-comic-lg space-y-5 rounded-3xl p-6">
                {loading ? (
                    <p className="font-fredoka text-center text-sm text-gray-600">
                        <Trans>Checking voucher…</Trans>
                    </p>
                ) : null}

                {!loading && lookup?.status === 'valid' ? (
                    <>
                        <div className="rounded-2xl border-2 border-green-700 bg-green-50 px-4 py-3 text-center">
                            <p className="font-chango text-sm text-green-800">
                                <Trans>Valid Voucher — {prizeLabel}</Trans>
                            </p>
                        </div>

                        <label className="block space-y-2">
                            <span className="font-mono text-[10px] font-bold tracking-wider text-gray-600 uppercase">
                                <Trans>Select store (required)</Trans>
                            </span>
                            <select
                                className="border-brand-border font-fredoka w-full rounded-xl border-2 bg-white px-3 py-3 text-sm font-semibold"
                                onChange={(event) => setShop(event.target.value as HotpotShop)}
                                value={shop}
                            >
                                <option disabled value="">
                                    —
                                </option>
                                {shops.map((item) => (
                                    <option key={item.shop} value={item.shop}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <button
                            className={classNames(
                                'font-bungee comic-border-thick shadow-comic w-full rounded-2xl px-4 py-4 text-sm text-white',
                                shop ? 'bg-brand-red hover:brightness-105' : 'cursor-not-allowed bg-gray-400',
                            )}
                            disabled={!shop || pending}
                            onClick={() => void onConfirm()}
                            type="button"
                        >
                            {pending ? <Trans>Confirming…</Trans> : <Trans>Confirm Redeem</Trans>}
                        </button>

                        <p className="font-fredoka text-center text-[11px] font-semibold text-amber-800">
                            <Trans>To be redeemed by staff only. Self-redemption will invalidate this reward.</Trans>
                        </p>
                    </>
                ) : null}

                {!loading && lookup?.status === 'redeemed' ? (
                    <>
                        <div className="rounded-2xl border-2 border-red-700 bg-red-50 px-4 py-3 text-center">
                            <p className="font-chango text-sm text-red-800">
                                <Trans>Already Redeemed</Trans>
                            </p>
                        </div>
                        <dl className="font-fredoka space-y-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <dt className="font-semibold text-gray-600">
                                    <Trans>Redeemed at</Trans>
                                </dt>
                                <dd className="font-mono text-xs font-bold">{formatSgt(lookup.redeemed_at)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="font-semibold text-gray-600">
                                    <Trans>Store</Trans>
                                </dt>
                                <dd className="font-bold">{shopLabel(lookup.redeemed_shop)}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="font-semibold text-gray-600">
                                    <Trans>Amount</Trans>
                                </dt>
                                <dd className="font-bold">{prizeLabel}</dd>
                            </div>
                        </dl>
                    </>
                ) : null}

                {!loading && lookup?.status === 'invalid' ? (
                    <div className="rounded-2xl border-2 border-gray-400 bg-gray-50 px-4 py-6 text-center">
                        <p className="font-chango text-sm text-gray-700">
                            <Trans>Invalid Voucher Code</Trans>
                        </p>
                    </div>
                ) : null}

                {error ? (
                    <p className="font-fredoka text-center text-xs font-semibold text-red-700">
                        {error === 'failed' ? <Trans>Redeem failed. Please try again.</Trans> : error}
                    </p>
                ) : null}
            </div>
        </main>
    );
});
