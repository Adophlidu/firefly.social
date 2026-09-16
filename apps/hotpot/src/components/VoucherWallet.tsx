import { memo } from 'react';

export const VoucherWallet = memo(function VoucherWallet() {
    return (
        <section className="space-y-6" data-purpose="voucher-redemption-ticket" id="voucher-wallet">
            <div className="space-y-2 text-center">
                <div className="bg-brand-cream comic-border-thick inline-block rounded-md px-3 py-1 font-mono text-xs font-bold uppercase">
                    OFFICIAL MEAL PASS
                </div>
                <h2 className="font-chango text-brand-cream comic-stroke text-3xl sm:text-4xl">
                    海底捞官方电子代金券凭证
                </h2>
                <p className="font-fredoka text-brand-cream text-base font-medium">
                    凭此电子凭证于新加坡门店直接向店员展示即可全额抵扣 SG$50
                </p>
            </div>

            {/* Vintage Restaurant Scalloped Voucher Card */}
            <div className="mx-auto max-w-3xl">
                <div className="bg-brand-parchment comic-border-thick shadow-comic-xl ticket-notch-l ticket-notch-r relative overflow-hidden rounded-3xl">
                    {/* Voucher Top Header Banner */}
                    <div className="bg-brand-deepred text-brand-yellow border-brand-border flex flex-wrap items-center justify-between gap-2 border-b-4 p-4 sm:p-5">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">🍲</span>
                            <div>
                                <span className="font-chango text-lg tracking-wide">HAIDILAO SINGAPORE × FIREFLY</span>
                                <p className="text-brand-cream/80 font-mono text-[10px]">
                                    OFFICIAL DINING PASS · TOKEN2049 EDITION
                                </p>
                            </div>
                        </div>
                        <div className="bg-brand-yellow text-brand-deepred comic-border-thick rounded px-2.5 py-1 font-mono text-xs font-black">
                            VALID IN SINGAPORE
                        </div>
                    </div>

                    {/* Voucher Inner Content */}
                    <div className="space-y-6 p-6 sm:p-8">
                        <div className="flex flex-col items-start justify-between gap-4 border-b-2 border-dashed border-gray-400 pb-6 sm:flex-row sm:items-center">
                            <div>
                                <div className="font-mono text-xs font-bold text-gray-500">
                                    REDEEMABLE AMOUNT / 抵扣面额
                                </div>
                                <div className="font-chango text-brand-red text-4xl tracking-tight sm:text-5xl">
                                    SG$ 50.00
                                </div>
                                <div className="font-fredoka mt-1 text-xs font-semibold text-gray-700">
                                    无门槛堂食代金券 · 全菜单抵扣
                                </div>
                            </div>
                            <div className="text-right sm:text-right">
                                <div className="font-mono text-xs font-bold text-gray-500">HOLDER ADDRESS</div>
                                <div className="text-brand-border font-mono text-sm font-bold">0x9A4b...C821</div>
                                <div className="mt-1 font-mono text-xs font-bold text-green-700">
                                    ● 链上状态: 已经确认可用
                                </div>
                            </div>
                        </div>

                        {/* Applicable Store Locations */}
                        <div className="space-y-2">
                            <div className="font-bungee text-brand-deepred text-xs">
                                APPLICABLE STORE LOCATIONS (适用新加坡直营门店):
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="bg-brand-cream comic-border-thick space-y-0.5 rounded-xl p-2.5 text-xs">
                                    <div className="text-brand-border font-bold">📍 Marina Bay Sands</div>
                                    <div className="font-mono text-[11px] text-gray-600">The Shoppes, L1-01</div>
                                </div>
                                <div className="bg-brand-cream comic-border-thick space-y-0.5 rounded-xl p-2.5 text-xs">
                                    <div className="text-brand-border font-bold">📍 Bugis+</div>
                                    <div className="font-mono text-[11px] text-gray-600">Bugis+, Level 4 (#04-01)</div>
                                </div>
                                <div className="bg-brand-cream comic-border-thick space-y-0.5 rounded-xl p-2.5 text-xs">
                                    <div className="text-brand-border font-bold">📍 Marina Square</div>
                                    <div className="font-mono text-[11px] text-gray-600">Marina Square, #01-19</div>
                                </div>
                            </div>
                        </div>

                        {/* Barcode & QR Code Section */}
                        <div className="comic-border-thick shadow-comic-sm flex flex-col items-center justify-between gap-6 rounded-2xl bg-white p-5 sm:flex-row">
                            <div className="space-y-2 text-center sm:text-left">
                                <div className="text-brand-deepred font-mono text-xs font-bold">
                                    核销条形码 (VOUCHER BARCODE)
                                </div>
                                {/* Simulated Retro Barcode */}
                                <div className="flex h-12 w-48 items-center justify-between rounded border border-gray-400 bg-gray-100 bg-repeat-x px-1 py-2 sm:w-64">
                                    <span className="font-mono text-xs font-bold tracking-widest text-black">
                                        ||| | |||| || | ||||| |||| |
                                    </span>
                                </div>
                                <div className="font-mono text-[11px] text-gray-500">HDL-SG-2049-88392-FF</div>
                                <p className="font-fredoka text-[11px] font-medium text-gray-600">
                                    请向服务员出示此条码或右侧动态二维码完成扣减
                                </p>
                            </div>
                            {/* QR Code Mock with Hotpot Center */}
                            <div className="flex flex-col items-center">
                                <div className="bg-brand-parchment comic-border-thick relative flex h-28 w-28 items-center justify-center rounded-xl p-2 shadow-sm">
                                    {/* QR code pixel grid representation */}
                                    <div className="flex h-full w-full items-center justify-center border border-gray-300 bg-white p-1 text-center font-mono text-[9px] leading-none font-bold">
                                        [HDL-SG50-QR]
                                        <br />
                                        VALID
                                    </div>
                                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                        <span className="bg-brand-yellow border-brand-border rounded-full border px-1 text-lg">
                                            🍲
                                        </span>
                                    </div>
                                </div>
                                <span className="mt-1 font-mono text-[10px] font-bold text-gray-500">
                                    动态安全核销码
                                </span>
                            </div>
                        </div>

                        {/* Wallet Action Buttons */}
                        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                            <button className="font-fredoka comic-border-thick shadow-comic-sm flex flex-1 items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-xs font-bold text-white hover:bg-gray-800 sm:text-sm">
                                <span>Add to Apple Wallet</span>
                            </button>
                            <button className="text-brand-border font-fredoka comic-border-thick shadow-comic-sm flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold hover:bg-gray-100 sm:text-sm">
                                <span>💳</span>
                                <span>Save to Google Pay</span>
                            </button>
                        </div>
                    </div>

                    {/* Bottom Security Stamp */}
                    <div className="bg-brand-parchment border-t-2 border-dashed border-gray-300 px-6 py-3 text-center">
                        <span className="font-mono text-[11px] font-bold tracking-wider text-gray-600">
                            OFFICIAL VERIFICATION CODE: HDL-FIREFLY-TOKEN2049-0921-27
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
});
