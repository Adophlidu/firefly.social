import styles from '#/components/FireflyHotpot/FireflyHotpot.module.css';

export function VoucherWallet() {
    return (
        <section className="space-y-6" id="voucher-wallet">
            <div className="space-y-2 text-center">
                <div className="inline-block rounded-md border-[3.5px] border-hotpot-border bg-hotpot-cream px-3 py-1 font-hotpotMono text-xs font-bold uppercase">
                    OFFICIAL MEAL PASS
                </div>
                <h2
                    className={`font-hotpotChango text-3xl text-hotpot-cream min-[640px]:text-4xl ${styles.comicStroke}`}
                >
                    海底捞官方电子代金券凭证
                </h2>
                <p className="font-hotpotFredoka text-base font-medium text-hotpot-cream">
                    凭此电子凭证于新加坡门店直接向店员展示即可全额抵扣 SG$50
                </p>
            </div>

            {/* Vintage Restaurant Scalloped Voucher Card */}
            <div className="mx-auto max-w-3xl">
                <div
                    className={`relative overflow-hidden rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-parchment shadow-hotpotComicXl ${styles.ticketNotchL} ${styles.ticketNotchR}`}
                >
                    {/* Voucher Top Header Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-4 border-hotpot-border bg-hotpot-deepred p-4 text-hotpot-yellow min-[640px]:p-5">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">🍲</span>
                            <div>
                                <span className="font-hotpotChango text-lg tracking-wide">
                                    HAIDILAO SINGAPORE × FIREFLY
                                </span>
                                <p className="font-hotpotMono text-[10px] text-hotpot-cream/80">
                                    OFFICIAL DINING PASS · TOKEN2049 EDITION
                                </p>
                            </div>
                        </div>
                        <div className="rounded border-[3.5px] border-hotpot-border bg-hotpot-yellow px-2.5 py-1 font-hotpotMono text-xs font-black text-hotpot-deepred">
                            VALID IN SINGAPORE
                        </div>
                    </div>

                    {/* Voucher Inner Content */}
                    <div className="space-y-6 p-6 min-[640px]:p-8">
                        <div className="flex flex-col items-start justify-between gap-4 border-b-2 border-dashed border-gray-400 pb-6 min-[640px]:flex-row min-[640px]:items-center">
                            <div>
                                <div className="font-hotpotMono text-xs font-bold text-gray-500">
                                    REDEEMABLE AMOUNT / 抵扣面额
                                </div>
                                <div className="font-hotpotChango text-4xl tracking-tight text-hotpot-red min-[640px]:text-5xl">
                                    SG$ 50.00
                                </div>
                                <div className="mt-1 font-hotpotFredoka text-xs font-semibold text-gray-700">
                                    无门槛堂食代金券 · 全菜单抵扣
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="font-hotpotMono text-xs font-bold text-gray-500">HOLDER ADDRESS</div>
                                <div className="font-hotpotMono text-sm font-bold text-hotpot-border">
                                    0x9A4b...C821
                                </div>
                                <div className="mt-1 font-hotpotMono text-xs font-bold text-green-700">
                                    ● 链上状态: 已经确认可用
                                </div>
                            </div>
                        </div>

                        {/* Applicable Store Locations */}
                        <div className="space-y-2">
                            <div className="font-hotpotBungee text-xs text-hotpot-deepred">
                                APPLICABLE STORE LOCATIONS (适用新加坡直营门店):
                            </div>
                            <div className="grid grid-cols-1 gap-3 min-[640px]:grid-cols-3">
                                <div className="space-y-0.5 rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-2.5 text-xs">
                                    <div className="font-bold text-hotpot-border">📍 Marina Bay Sands</div>
                                    <div className="font-hotpotMono text-[11px] text-gray-600">The Shoppes, L1-01</div>
                                </div>
                                <div className="space-y-0.5 rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-2.5 text-xs">
                                    <div className="font-bold text-hotpot-border">📍 Bugis+</div>
                                    <div className="font-hotpotMono text-[11px] text-gray-600">
                                        Bugis+, Level 4 (#04-01)
                                    </div>
                                </div>
                                <div className="space-y-0.5 rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-2.5 text-xs">
                                    <div className="font-bold text-hotpot-border">📍 Marina Square</div>
                                    <div className="font-hotpotMono text-[11px] text-gray-600">
                                        Marina Square, #01-19
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Barcode & QR Code Section */}
                        <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border-[3.5px] border-hotpot-border bg-white p-5 shadow-hotpotComicSm min-[640px]:flex-row">
                            <div className="space-y-2 text-center min-[640px]:text-left">
                                <div className="font-hotpotMono text-xs font-bold text-hotpot-deepred">
                                    核销条形码 (VOUCHER BARCODE)
                                </div>
                                {/* Simulated Retro Barcode */}
                                <div className="flex h-12 w-48 items-center justify-between rounded border border-gray-400 bg-gray-100 bg-repeat-x px-1 py-2 min-[640px]:w-64">
                                    <span className="font-hotpotMono text-xs font-bold tracking-widest text-black">
                                        ||| | |||| || | ||||| |||| |
                                    </span>
                                </div>
                                <div className="font-hotpotMono text-[11px] text-gray-500">HDL-SG-2049-88392-FF</div>
                                <p className="font-hotpotFredoka text-[11px] font-medium text-gray-600">
                                    请向服务员出示此条码或右侧动态二维码完成扣减
                                </p>
                            </div>
                            {/* QR Code Mock with Hotpot Center */}
                            <div className="flex flex-col items-center">
                                <div className="relative flex size-28 items-center justify-center rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-2 shadow-sm">
                                    {/* QR code pixel grid representation */}
                                    <div className="flex size-full items-center justify-center border border-gray-300 bg-white p-1 text-center font-hotpotMono text-[9px] font-bold leading-none">
                                        [HDL-SG50-QR]
                                        <br />
                                        VALID
                                    </div>
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                        <span className="rounded-full border border-hotpot-border bg-hotpot-yellow px-1 text-lg">
                                            🍲
                                        </span>
                                    </div>
                                </div>
                                <span className="mt-1 font-hotpotMono text-[10px] font-bold text-gray-500">
                                    动态安全核销码
                                </span>
                            </div>
                        </div>

                        {/* Wallet Action Buttons */}
                        <div className="flex flex-col gap-3 pt-2 min-[640px]:flex-row">
                            <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border-[3.5px] border-hotpot-border bg-black px-4 py-3 font-hotpotFredoka text-xs font-bold text-white shadow-hotpotComicSm hover:bg-gray-800 min-[640px]:text-sm">
                                <span>Add to Apple Wallet</span>
                            </button>
                            <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border-[3.5px] border-hotpot-border bg-white px-4 py-3 font-hotpotFredoka text-xs font-bold text-hotpot-border shadow-hotpotComicSm hover:bg-gray-100 min-[640px]:text-sm">
                                <span>💳</span>
                                <span>Save to Google Pay</span>
                            </button>
                        </div>
                    </div>

                    {/* Bottom Security Stamp */}
                    <div className="border-t-2 border-dashed border-gray-300 bg-hotpot-parchment px-6 py-3 text-center">
                        <span className="font-hotpotMono text-[11px] font-bold tracking-wider text-gray-600">
                            OFFICIAL VERIFICATION CODE: HDL-FIREFLY-TOKEN2049-0921-27
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
