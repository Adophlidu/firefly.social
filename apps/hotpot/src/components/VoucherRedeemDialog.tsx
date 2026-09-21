'use client';

import { Trans, useLingui } from '@lingui/react/macro';
import NextImage from 'next/image.js';
import { memo, useEffect, useRef } from 'react';
import QRCode from 'react-qr-code';

import { useHotpotData } from '#/contexts/HotpotDataContext.js';
import { resolveShopDetails, SHOP_DETAILS } from '#/lib/shops.js';

// TS7's NodeNext resolution reads the default export as the whole module namespace here
// (see apps/web/src/esm/Image.ts, which hits the same thing).
const Image = NextImage as unknown as typeof NextImage.default;

const FIREFLY_LOGO_SRC = '/firefly-hotpot-iframe/images/firefly-logo.png';

function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const image = new window.Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = src;
    });
}

async function saveVoucherQrCode(qrCode: HTMLDivElement | null) {
    const svg = qrCode?.querySelector('svg');
    if (!svg) return;

    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 560;
    const context = canvas.getContext('2d');
    if (!context) return;

    const qrCodeUrl = URL.createObjectURL(
        new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
    );
    const [qrCodeImage, logoImage] = await Promise.all([loadImage(qrCodeUrl), loadImage(FIREFLY_LOGO_SRC)]);
    URL.revokeObjectURL(qrCodeUrl);
    if (!qrCodeImage) return;

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(qrCodeImage, 0, 0, canvas.width, canvas.height);

    if (logoImage) {
        context.fillRect(210, 210, 140, 140);
        context.drawImage(logoImage, 220, 220, 120, 120);
    }

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'firefly-hotpot-voucher-qr.png';
    link.click();
    URL.revokeObjectURL(downloadUrl);
}

function formatPrize(amount: number, currency: string) {
    if (currency === 'SGD') return `SG$ ${amount.toFixed(2)}`;
    return `${currency} ${amount.toFixed(2)}`;
}

export const VoucherRedeemDialog = memo(function VoucherRedeemDialog() {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const qrCodeRef = useRef<HTMLDivElement>(null);
    const { t } = useLingui();
    const { me, activity, voucherDialogOpen, setVoucherDialogOpen } = useHotpotData();

    const voucher = me?.voucher;
    const canShow = me?.status === 'won' && Boolean(voucher);
    const shops = resolveShopDetails(activity?.shops);
    const redeemedShop = voucher?.redeemed_shop;
    const redeemedShopName = redeemedShop ? (SHOP_DETAILS[redeemedShop]?.name ?? redeemedShop) : null;
    const prizeLabel = voucher
        ? formatPrize(voucher.prize_amount, voucher.currency)
        : formatPrize(activity?.default_prize_amount ?? 50, activity?.currency ?? 'SGD');
    // Encode only the voucher code — never redeem_url. /haidilaoredeem is a staff-only
    // surface; putting it in the QR would leak that path to winners.
    const qrValue = voucher?.code ?? '';

    useEffect(() => {
        if (!canShow) {
            dialogRef.current?.close();
            setVoucherDialogOpen(false);
        }
    }, [canShow, setVoucherDialogOpen]);

    useEffect(() => {
        if (!canShow) return;
        if (voucherDialogOpen) dialogRef.current?.showModal();
        else dialogRef.current?.close();
    }, [canShow, voucherDialogOpen]);

    if (!canShow || !voucher) return null;

    return (
        <>
            <button
                className="bg-brand-yellow text-brand-border font-chango comic-border-thick shadow-comic hover:shadow-comic-hover fixed right-4 bottom-4 z-30 flex cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-sm transition hover:translate-x-0.5 hover:translate-y-0.5 sm:right-8 sm:bottom-8"
                onClick={() => setVoucherDialogOpen(true)}
                type="button"
            >
                <Trans>My Voucher</Trans>
            </button>

            <dialog
                className="bg-brand-parchment border-brand-border m-auto w-[calc(100%-2rem)] max-w-[342px] overflow-hidden rounded-[18px] border-[2.25px] p-0 shadow-[9px_9px_0_#1a1818] backdrop:bg-black/60 open:flex open:flex-col sm:max-w-[578px]"
                onClick={(event) => {
                    if (event.target === dialogRef.current) {
                        dialogRef.current.close();
                        setVoucherDialogOpen(false);
                    }
                }}
                onClose={() => setVoucherDialogOpen(false)}
                ref={dialogRef}
            >
                <div className="relative">
                    <div className="border-brand-border pointer-events-none absolute top-1/2 left-[-12px] z-10 size-6 -translate-y-1/2 rounded-full border-r-[2.25px] bg-[#b8281f] shadow-[inset_-2.25px_0_0_rgba(0,0,0,0.2)] sm:top-[221px] sm:bg-[#d3281e]" />
                    <div className="border-brand-border pointer-events-none absolute top-1/2 right-[-12px] z-10 size-6 -translate-y-1/2 rounded-full border-l-[2.25px] bg-[#b8281f] shadow-[inset_2.25px_0_0_rgba(0,0,0,0.2)] sm:top-[221px] sm:bg-[#d3281e]" />

                    <div className="border-brand-border flex h-[79px] items-center justify-center border-b-[3px] bg-[#a40800] px-[15px] py-[15px] sm:h-[66px] sm:justify-start sm:pr-[15px] sm:pl-6">
                        <div className="flex flex-col items-center sm:items-start">
                            <p className="font-chango text-brand-yellow text-center text-[15px] leading-[21px] tracking-[0.34px] whitespace-nowrap sm:text-left">
                                <span className="block sm:inline">HAIDILAO SINGAPORE</span>
                                <span className="block sm:inline"> × </span>
                                <span className="block sm:inline">MASK NETWORK</span>
                            </p>
                            <p className="hidden font-mono text-[10px] leading-[11px] font-bold whitespace-nowrap text-[#fff8eb]/80 sm:block">
                                OFFICIAL DINING PASS · TOKEN2049 SINGAPORE EDITION
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-[18px] px-6 pt-6 pb-[14px]">
                        <div className="flex flex-col-reverse items-center gap-6 border-b-[1.5px] border-dashed border-gray-400 pb-[19.5px] sm:flex-row sm:justify-between sm:gap-0">
                            <div className="flex flex-col items-center gap-[15px] text-center sm:items-start sm:text-left">
                                <div className="font-mono text-xs leading-3 font-bold text-[#6b7280]">
                                    <Trans>REDEEMABLE AMOUNT</Trans>
                                </div>
                                <div className="font-chango text-brand-red text-[40px] leading-9 tracking-[-0.9px] whitespace-nowrap">
                                    {prizeLabel}
                                </div>
                                {voucher.redeemed_at ? (
                                    <p className="max-w-[250px] text-[9px] leading-3 font-medium text-[#374151]">
                                        {redeemedShopName ? (
                                            <Trans>
                                                Redeemed at {redeemedShopName}. Code: {voucher.code}
                                            </Trans>
                                        ) : (
                                            <Trans>Redeemed. Code: {voucher.code}</Trans>
                                        )}
                                    </p>
                                ) : (
                                    <p className="max-w-[250px] text-[9px] leading-3 font-medium text-[#374151]">
                                        <Trans>
                                            Show this e-voucher to staff at a Singapore branch to redeem the full{' '}
                                            {prizeLabel} no-minimum-spend dine-in voucher. Code: {voucher.code}
                                        </Trans>
                                    </p>
                                )}
                                <button
                                    className="bg-brand-yellow text-brand-border font-bungee rounded-xl border-[3px] px-[19px] py-[11px] text-xs leading-4 uppercase shadow-[3px_3px_0_#1a1818]"
                                    onClick={() => void saveVoucherQrCode(qrCodeRef.current)}
                                    type="button"
                                >
                                    <Trans>save qr code →</Trans>
                                </button>
                            </div>

                            <div className="bg-brand-parchment border-brand-border relative flex size-[190px] flex-shrink-0 items-center justify-center rounded-[20px] border-[5px] p-[8px] shadow-[0_1.5px_1.5px_rgba(0,0,0,0.05)] sm:size-[174px] sm:rounded-[18.65px] sm:border-[4.66px] sm:p-[17px]">
                                <div
                                    className="flex size-[153px] items-center justify-center overflow-hidden bg-white sm:size-[140px]"
                                    ref={qrCodeRef}
                                >
                                    <QRCode
                                        bgColor="#ffffff"
                                        className="size-[153px] sm:size-[140px]"
                                        fgColor="#1a1818"
                                        level="H"
                                        value={qrValue}
                                    />
                                </div>
                                <div className="pointer-events-none absolute inset-0 m-auto flex size-[38px] items-center justify-center overflow-hidden bg-white sm:size-[35px]">
                                    <Image
                                        alt={t`Firefly`}
                                        className="size-[33px] max-w-none flex-none object-contain sm:size-[30px]"
                                        height={33}
                                        src={FIREFLY_LOGO_SRC}
                                        width={33}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col items-center gap-1.5 sm:h-[66px] sm:items-start">
                            <div className="font-bungee text-brand-deepred text-center text-[9px] leading-3 sm:text-left">
                                <Trans>APPLICABLE STORE LOCATIONS :</Trans>
                            </div>
                            <div className="grid w-full grid-cols-1 justify-items-center gap-[9px] sm:grid-cols-3 sm:justify-items-stretch">
                                {shops.map((store) => (
                                    <div
                                        className="bg-brand-cream border-brand-border w-full max-w-[169px] space-y-[1.5px] rounded-[9px] border-[2.25px] p-[9.75px] sm:max-w-none"
                                        key={store.shop}
                                    >
                                        <div className="font-hans text-brand-border text-[9px] leading-3 font-bold">
                                            📍 {store.name}
                                        </div>
                                        <div className="font-mono text-[8.25px] leading-3 font-bold text-gray-600">
                                            {store.detail}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="bg-brand-parchment rounded-b-[18px] border-t-[1.5px] border-dashed border-gray-300 px-[18px] pt-[15px] pb-[9px]">
                        <p className="text-left text-[6px] leading-[10px] tracking-[0.41px] text-gray-600">
                            <Trans>
                                Event disclaimer: participation constitutes consent for Mask Network to quote or repost
                                participants&apos; publicly posted event content for related promotion. Mask Network and
                                Haidilao Singapore bear no responsibility for voucher redemption, platform technical
                                issues, or voucher usage disputes. Information submitted for registration (including X
                                account, product account/wallet address, and post links) is used only for event
                                execution and eligibility verification, and is handled per Mask Network&apos;s privacy
                                policy. Mask Network reserves the right to modify, suspend, or terminate the event in
                                case of technical failure, fraud, or other necessity.
                            </Trans>
                        </p>
                    </div>
                </div>
            </dialog>
        </>
    );
});
