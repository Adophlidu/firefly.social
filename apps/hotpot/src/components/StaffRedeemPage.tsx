'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useState } from 'react';

import { RedeemQrScanner } from '#/components/RedeemQrScanner.js';
import { getRedeemLookup, HotpotApiError, type HotpotShop, type RedeemLookup, redeemVoucher } from '#/lib/api.js';
import { parseRedeemCode } from '#/lib/parseRedeemCode.js';
import { readLastShop, resolveShopDetails, saveLastShop, SHOP_DETAILS } from '#/lib/shops.js';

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

// Giveaway and in-store voucher redemption window has closed.
const REDEEM_CLOSED = true;

export const StaffRedeemPage = memo(function StaffRedeemPage({ initialCode }: { initialCode?: string }) {
    const [code, setCode] = useState(() => (REDEEM_CLOSED ? null : initialCode ? parseRedeemCode(initialCode) : null));
    const [scanning, setScanning] = useState(false);
    const [lookup, setLookup] = useState<RedeemLookup | null>(null);
    const [loading, setLoading] = useState(() => !REDEEM_CLOSED && Boolean(initialCode));
    const [shop, setShop] = useState<HotpotShop | ''>('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [justRedeemed, setJustRedeemed] = useState(false);
    const [scanHint, setScanHint] = useState<string | null>(null);

    const resetToScan = useCallback(() => {
        setCode(null);
        setLookup(null);
        setShop('');
        setError(null);
        setJustRedeemed(false);
        setScanHint(null);
        setLoading(false);
        setScanning(false);
        if (typeof window !== 'undefined' && window.location.search.includes('code=')) {
            const url = new URL(window.location.href);
            url.searchParams.delete('code');
            window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
        }
    }, []);

    const load = useCallback(async (nextCode: string) => {
        setLoading(true);
        setError(null);
        setJustRedeemed(false);
        setLookup(null);

        try {
            const next = await getRedeemLookup(nextCode);
            setLookup(next);
            if (next.status === 'valid' && next.shops?.[0]) {
                setShop(readLastShop(next.shops) ?? '');
            } else {
                setShop('');
            }
        } catch {
            setLookup({ status: 'invalid', code: nextCode });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!code) return;
        void load(code);
    }, [code, load]);

    const onScanDetect = useCallback((raw: string) => {
        const parsed = parseRedeemCode(raw);
        setScanning(false);
        if (!parsed) {
            setScanHint('unreadable');
            return;
        }
        setScanHint(null);
        setCode(parsed);
    }, []);

    const onConfirm = async () => {
        if (!code || !shop || pending) return;
        setPending(true);
        setError(null);

        try {
            const result = await redeemVoucher(code, shop);
            saveLastShop(shop);
            setJustRedeemed(true);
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
                    await load(code);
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
    const displayCode = (lookup?.code ?? code ?? '').toUpperCase();

    return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
            <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] font-bold tracking-widest text-[#fff8eb]/70 uppercase">
                    Haidilao × Mask Network
                </p>
                <h1 className="font-chango text-brand-cream text-2xl">
                    <Trans>Staff Redeem</Trans>
                </h1>
                {displayCode ? (
                    <p className="font-mono text-xs font-bold text-[#fff8eb]/80">
                        <Trans>Code: {displayCode}</Trans>
                    </p>
                ) : (
                    <p className="font-fredoka text-sm font-semibold text-[#fff8eb]/80">
                        {REDEEM_CLOSED ? (
                            <Trans>This giveaway has ended</Trans>
                        ) : (
                            <Trans>Scan the customer&apos;s voucher QR to redeem</Trans>
                        )}
                    </p>
                )}
            </div>

            <div className="bg-brand-cream comic-border-thick shadow-comic-lg space-y-5 rounded-3xl p-6">
                {REDEEM_CLOSED ? (
                    <div className="rounded-2xl border-2 border-amber-700 bg-amber-50 px-4 py-4 text-center">
                        <p className="font-chango text-sm text-amber-900">
                            <Trans>This giveaway has ended</Trans>
                        </p>
                        <p className="font-fredoka mt-2 text-xs font-semibold text-amber-800">
                            <Trans>Voucher redemption is no longer available.</Trans>
                        </p>
                    </div>
                ) : null}

                {!REDEEM_CLOSED && scanning ? (
                    <RedeemQrScanner onCancel={() => setScanning(false)} onDetect={onScanDetect} />
                ) : null}

                {!scanning && !code ? (
                    <>
                        <button
                            className={cn(
                                'font-bungee comic-border-thick shadow-comic w-full rounded-2xl px-4 py-4 text-sm text-white',
                                REDEEM_CLOSED ? 'cursor-not-allowed bg-gray-400' : 'bg-brand-red hover:brightness-105',
                            )}
                            disabled={REDEEM_CLOSED}
                            onClick={() => {
                                if (REDEEM_CLOSED) return;
                                setScanHint(null);
                                setScanning(true);
                            }}
                            type="button"
                        >
                            <Trans>Scan QR code</Trans>
                        </button>
                        {scanHint === 'unreadable' ? (
                            <p className="font-fredoka text-center text-xs font-semibold text-red-700">
                                <Trans>Could not read a voucher code from that QR. Please try again.</Trans>
                            </p>
                        ) : null}
                    </>
                ) : null}

                {!scanning && code && loading ? (
                    <p className="font-fredoka text-center text-sm text-gray-600">
                        <Trans>Checking voucher…</Trans>
                    </p>
                ) : null}

                {!scanning && !loading && lookup?.status === 'valid' ? (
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
                                onChange={(event) => {
                                    const next = event.target.value as HotpotShop;
                                    setShop(next);
                                    saveLastShop(next);
                                }}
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
                            className={cn(
                                'font-bungee comic-border-thick shadow-comic w-full rounded-2xl px-4 py-4 text-sm text-white',
                                shop ? 'bg-brand-red hover:brightness-105' : 'cursor-not-allowed bg-gray-400',
                            )}
                            disabled={!shop || pending}
                            onClick={() => void onConfirm()}
                            type="button"
                        >
                            {pending ? <Trans>Confirming…</Trans> : <Trans>Confirm Redeem</Trans>}
                        </button>

                        <button
                            className="font-fredoka w-full text-center text-xs font-bold text-gray-600 underline"
                            onClick={resetToScan}
                            type="button"
                        >
                            <Trans>Scan another code</Trans>
                        </button>

                        <p className="font-fredoka text-center text-[11px] font-semibold text-amber-800">
                            <Trans>To be redeemed by staff only. Self-redemption will invalidate this reward.</Trans>
                        </p>
                    </>
                ) : null}

                {!scanning && !loading && lookup?.status === 'redeemed' ? (
                    <>
                        <div
                            className={cn(
                                'rounded-2xl border-2 px-4 py-3 text-center',
                                justRedeemed ? 'border-green-700 bg-green-50' : 'border-red-700 bg-red-50',
                            )}
                        >
                            <p className={cn('font-chango text-sm', justRedeemed ? 'text-green-800' : 'text-red-800')}>
                                {justRedeemed ? <Trans>Redeemed successfully</Trans> : <Trans>Already Redeemed</Trans>}
                            </p>
                            {justRedeemed ? (
                                <p className="font-fredoka mt-1 text-xs font-semibold text-green-800">
                                    <Trans>Voucher {prizeLabel} has been marked as used.</Trans>
                                </p>
                            ) : null}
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
                        <button
                            className="font-bungee comic-border-thick shadow-comic-sm bg-brand-red w-full rounded-2xl px-4 py-3 text-xs text-white hover:brightness-105"
                            onClick={resetToScan}
                            type="button"
                        >
                            <Trans>Scan next voucher</Trans>
                        </button>
                    </>
                ) : null}

                {!scanning && !loading && lookup?.status === 'invalid' ? (
                    <>
                        <div className="rounded-2xl border-2 border-gray-400 bg-gray-50 px-4 py-6 text-center">
                            <p className="font-chango text-sm text-gray-700">
                                <Trans>Invalid Voucher Code</Trans>
                            </p>
                        </div>
                        <button
                            className="font-bungee comic-border-thick shadow-comic-sm bg-brand-red w-full rounded-2xl px-4 py-3 text-xs text-white hover:brightness-105"
                            onClick={resetToScan}
                            type="button"
                        >
                            <Trans>Scan again</Trans>
                        </button>
                    </>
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
