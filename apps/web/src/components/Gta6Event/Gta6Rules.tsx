import { Trans } from '@lingui/react/macro';
import { type CSSProperties, memo } from 'react';

import { Image } from '#/esm/Image.js';
import { formatEventTimestamp } from '#/helpers/formatTimestamp.js';

export const Gta6Rules = memo(function Gta6Rules({ endTime }: { endTime: number }) {
    const formattedEndTime = formatEventTimestamp(endTime, 'YYYY-MM-DD HH:mm');

    return (
        <section
            className="gta6-rise-in flex w-full flex-col gap-3"
            style={{ '--gta6-delay': '200ms' } as CSSProperties}
        >
            <div className="flex items-center gap-2">
                <Image
                    src="/image/gta6/rules.svg"
                    alt=""
                    width={20}
                    height={20}
                    unoptimized
                    loading="eager"
                    className="shrink-0"
                />
                <h2 className="font-gta6Chivo text-[24px] font-bold leading-[30px] tracking-[0.6px] text-white max-md:text-[20px]">
                    <Trans>Rewards & Rules</Trans>
                </h2>
            </div>

            <div className="relative flex w-full flex-col gap-3 overflow-hidden rounded-[20px] border border-[rgba(255,42,133,0.4)] bg-[#1d1636] p-6 shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] max-md:p-4">
                <div
                    aria-hidden
                    className="gta6-corner-glow absolute bottom-[-40px] right-[-40px] size-[176px] rounded-full bg-[rgba(255,42,133,0.1)] blur-3xl"
                />

                <div className="relative flex">
                    <span className="rounded-[12px] border border-[rgba(255,210,63,0.3)] bg-[rgba(255,210,63,0.2)] px-2.5 py-0.5 font-gta6Outfit text-[11px] font-bold leading-4 text-[#ffd23f]">
                        <Trans>Event Duration: Now until {formattedEndTime} UTC</Trans>
                    </span>
                </div>

                <p className="relative text-[18px] font-medium leading-[29.25px] text-white max-md:text-[15px] max-md:leading-6">
                    <Trans>
                        Trade the eligible GTA 6 Polymarket markets on Firefly for three ways to win—rank #1 in valid
                        trading volume, finish #1 in net PnL, or get randomly drawn as 1 lucky winner among users who
                        trade <span className="text-[#00f0ff]">$10+</span> on eligible markets via Firefly. Each winner
                        gets to choose their prize: a{' '}
                        <span className="text-[#ffd23f]">
                            US PSN Gift Card, US Xbox Gift Card, or the equivalent in USDC
                        </span>
                        !
                    </Trans>
                </p>

                <ul className="relative flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium leading-[18px] text-[#94a3b8]">
                    <li>
                        <Trans>✦ Final results are subject to Firefly’s official announcement.</Trans>
                    </li>
                    <li>
                        <Trans>✦ Wash trading or self-dealing will result in disqualification.</Trans>
                    </li>
                </ul>
            </div>
        </section>
    );
});
