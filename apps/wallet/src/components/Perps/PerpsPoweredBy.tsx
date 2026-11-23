import HyperliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { Drawer, DrawerContent, DrawerTitle } from '#/components/ui/drawer.js';

interface Props {
    /** The user's trading address; the drawer links to it on Hyperliquid when present. */
    address?: string;
    /** Firefly's service fee per order, already formatted (e.g. "0.05%"). */
    feeRate?: string;
}

function Point({ title, children }: { title: ReactNode; children: ReactNode }) {
    return (
        <li className="flex flex-col gap-1">
            <span className="text-base font-medium leading-5 text-main">{title}</span>
            <span className="text-small font-medium leading-[17px] text-second">{children}</span>
        </li>
    );
}

/**
 * The line under the order button saying where the order and the funds go. A shortcut can land
 * a user on the order form cold, so it answers "who am I trading with" before they commit.
 */
export const PerpsPoweredBy = memo(function PerpsPoweredBy({ address, feeRate }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                className="mx-auto mt-2 flex items-center gap-1 text-xs leading-4 text-second"
                onClick={() => setOpen(true)}
            >
                <HyperliquidIcon width={14} height={14} className="shrink-0 text-[#00C2A8]" />
                <span className="underline decoration-dotted underline-offset-2">
                    <Trans>Powered by Hyperliquid</Trans>
                </span>
            </button>
            <Drawer open={open} onOpenChange={setOpen}>
                <DrawerContent
                    className="mx-auto w-full max-w-[800px] rounded-t-[36px] border border-secondaryLine bg-bgModal text-main shadow-[0_16px_20px_rgba(0,0,0,0.1)] dark:shadow-none"
                    bodyClassName="px-4 pb-6"
                >
                    <div className="mx-auto mb-4 mt-2 h-1 w-10 rounded-full bg-third" />
                    <DrawerTitle className="text-left text-xl font-bold first:mr-0">
                        <Trans>Trading on Firefly</Trans>
                    </DrawerTitle>
                    <ul className="mt-4 flex flex-col gap-4">
                        <Point title={<Trans>Funds stay in your own wallet</Trans>}>
                            {address ? (
                                <Trans>
                                    Firefly never holds your funds. Your account on Hyperliquid:{' '}
                                    <a
                                        href={`https://app.hyperliquid.xyz/explorer/address/${address}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 text-main underline underline-offset-2"
                                    >
                                        {formatAddressEthereum(address, 4)}
                                        <ExternalLinkIcon width={12} height={12} />
                                    </a>
                                </Trans>
                            ) : (
                                <Trans>Firefly never holds your funds.</Trans>
                            )}
                        </Point>
                        <Point title={<Trans>Orders are matched on Hyperliquid</Trans>}>
                            <Trans>Same prices and liquidity as the official app.</Trans>
                        </Point>
                        {feeRate ? (
                            <Point title={<Trans>Transparent fees</Trans>}>
                                <Trans>A {feeRate} service fee per order, plus Hyperliquid's own trading fees.</Trans>
                            </Point>
                        ) : null}
                    </ul>
                </DrawerContent>
            </Drawer>
        </>
    );
});
