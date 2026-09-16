'use client';

import { memo, useRef } from 'react';

const STORE_LOCATIONS = [
    { name: 'Marina Bay Sands', detail: 'The Shoppes, L1-01' },
    { name: 'Bugis+', detail: 'Bugis+, Level 4 (#04-01)' },
    { name: 'Marina Square', detail: 'Marina Square, #01-19' },
];

const QR_PATTERN = Array.from({ length: 64 }, (_, index) => (index * 37 + Math.floor(index / 8) * 13) % 5 === 0);

export const VoucherRedeemDialog = memo(function VoucherRedeemDialog() {
    const dialogRef = useRef<HTMLDialogElement>(null);

    return (
        <>
            <button
                className="bg-brand-yellow text-brand-border font-chango comic-border-thick shadow-comic hover:shadow-comic-hover fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full px-5 py-3 text-sm transition hover:translate-x-0.5 hover:translate-y-0.5 sm:right-8 sm:bottom-8"
                onClick={() => dialogRef.current?.showModal()}
                type="button"
            >
                🎫 我的代金券
            </button>

            <dialog
                className="bg-brand-parchment comic-border-thick shadow-comic-xl m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl p-0 backdrop:bg-black/60 open:flex open:flex-col"
                ref={dialogRef}
            >
                <div className="relative">
                    <button
                        aria-label="Close"
                        className="bg-brand-cream comic-border-thick text-brand-border absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm"
                        onClick={() => dialogRef.current?.close()}
                        type="button"
                    >
                        ✕
                    </button>

                    {/* Voucher Top Header Banner */}
                    <div className="border-brand-border rounded-t-3xl border-b-4 bg-[#a40800] p-4 sm:p-5">
                        <div>
                            <div className="font-chango text-brand-yellow text-sm tracking-wide sm:text-base">
                                HAIDILAO SINGAPORE × MASK NETWORK
                            </div>
                            <p className="text-brand-cream/80 font-mono text-[10px]">
                                OFFICIAL DINING PASS · TOKEN2049 SINGAPORE EDITION
                            </p>
                        </div>
                    </div>

                    {/* Voucher Inner Content */}
                    <div className="space-y-6 p-6 sm:p-8">
                        <div className="flex flex-col items-start justify-between gap-6 border-b-2 border-dashed border-gray-400 pb-6 sm:flex-row">
                            <div className="space-y-3">
                                <div className="font-mono text-xs font-bold text-gray-500">REDEEMABLE AMOUNT</div>
                                <div className="font-chango text-brand-red text-4xl tracking-tight">SG$ 50.00</div>
                                <p className="font-fredoka max-w-[220px] text-xs font-semibold text-gray-700">
                                    凭此电子凭证于新加坡门店直接向店员展示即可全额抵扣 SG$50无门槛堂食代金券
                                </p>
                                <button
                                    className="bg-brand-yellow text-brand-border font-bungee comic-border-thick shadow-comic-sm rounded-xl px-4 py-2 text-xs"
                                    type="button"
                                >
                                    save qr code →
                                </button>
                            </div>

                            {/* QR Code Mock with Hotpot Center */}
                            <div className="bg-brand-parchment comic-border-thick relative flex h-32 w-32 flex-shrink-0 items-center justify-center rounded-2xl p-3 shadow-sm">
                                <div className="grid h-full w-full grid-cols-8 gap-px overflow-hidden rounded bg-white p-1">
                                    {QR_PATTERN.map((filled, index) => (
                                        <span className={filled ? 'bg-brand-border rounded-[1px]' : ''} key={index} />
                                    ))}
                                </div>
                                <div className="bg-brand-purple border-brand-border pointer-events-none absolute inset-0 m-auto flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs">
                                    🔥
                                </div>
                            </div>
                        </div>

                        {/* Applicable Store Locations */}
                        <div className="space-y-2">
                            <div className="font-bungee text-brand-deepred text-xs">APPLICABLE STORE LOCATIONS:</div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {STORE_LOCATIONS.map((store) => (
                                    <div
                                        className="bg-brand-cream comic-border-thick space-y-0.5 rounded-xl p-2.5 text-xs"
                                        key={store.name}
                                    >
                                        <div className="text-brand-border font-bold">📍 {store.name}</div>
                                        <div className="font-mono text-[11px] text-gray-600">{store.detail}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Bottom Security Stamp */}
                    <div className="bg-brand-parchment rounded-b-3xl border-t-2 border-dashed border-gray-300 px-6 py-3">
                        <p className="font-fredoka text-center text-[11px] leading-relaxed text-gray-600">
                            活动声明: 参与本活动即表示同意 Mask Network
                            引用或转发参与者公开发布的活动内容，用于本活动相关宣传。Mask Network
                            及新加坡海底捞不对代金券兑换、平台技术问题或代金券使用争议承担责任。报名所提交的信息（包括 X
                            账号、产品账号/钱包地址及动态链接）仅用于活动执行与资格核实，并依照 Mask Network
                            隐私政策处理。Mask Network 保留因技术故障、作弊或其他必要情况修改、暂停或终止活动的权利。
                        </p>
                    </div>
                </div>
            </dialog>
        </>
    );
});
