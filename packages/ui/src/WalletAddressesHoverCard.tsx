'use client';

import '#/Tooltip.css';
import '#/EntityHoverCard.css';

import EvmIcon from '@dimensiondev/assets/evm.svg';
import SolanaIcon from '@dimensiondev/assets/solana-gradient.svg';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import { type ComponentType, type ForwardRefExoticComponent, memo, type SVGProps } from 'react';

import { ClickableArea } from '#/ClickableArea.js';
import { ClickableButton } from '#/ClickableButton.js';
import { CopyTextButton } from '#/CopyTextButton.js';

const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;

export interface WalletAddressesHoverCardProps {
    evmAddress?: string | null;
    solanaAddress?: string | null;
    /** Accessible name of the trigger; passed in because apps/wallet doesn't extract packages/ui strings. */
    label: string;
    /** Called after an address is copied, e.g. to show an "Address copied" snackbar. */
    onCopied?: (address: string) => void;
    className?: string;
}

function AddressRow({
    icon: Icon,
    address,
    onCopied,
}: {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    address: string;
    onCopied?: (address: string) => void;
}) {
    return (
        <div className="flex items-center gap-2">
            <Icon width={20} height={20} className="text-main shrink-0" aria-hidden />
            <span className="text-main font-mono text-sm" title={address}>
                {formatAddress(address, 4)}
            </span>
            <CopyTextButton text={address} onCopied={onCopied} className="text-second" />
        </div>
    );
}

/**
 * Wallet glyph that shows the account's EVM and Solana addresses, each with a copy button, on
 * hover (tap on touch screens). Renders nothing without an address (FW-8439).
 */
export const WalletAddressesHoverCard = memo(function WalletAddressesHoverCard({
    evmAddress,
    solanaAddress,
    label,
    onCopied,
    className,
}: WalletAddressesHoverCardProps) {
    if (!evmAddress && !solanaAddress) return null;

    const content = (
        // Clicks inside the card must not reach a clickable card that hosts the trigger.
        <ClickableArea className="border-secondaryLine bg-primaryBottom flex flex-col gap-3 rounded-2xl border px-4 py-3 shadow-lg">
            {evmAddress ? <AddressRow icon={EvmIcon} address={evmAddress} onCopied={onCopied} /> : null}
            {solanaAddress ? <AddressRow icon={SolanaIcon} address={solanaAddress} onCopied={onCopied} /> : null}
        </ClickableArea>
    );

    return (
        <Tippy
            content={content}
            placement="bottom-end"
            interactive
            interactiveBorder={12}
            appendTo={() => document.body}
            arrow={false}
            offset={[0, 8]}
            duration={[150, 100]}
            delay={[100, 0]}
            animation="entity-hover"
            trigger="mouseenter focus click"
            className="tippy-card"
            popperOptions={{ strategy: 'fixed' }}
        >
            <ClickableButton
                aria-label={label}
                className={cn(
                    'text-second hover:bg-lightBg flex size-7 shrink-0 items-center justify-center rounded-md',
                    className,
                )}
            >
                <WalletIcon width={20} height={20} />
            </ClickableButton>
        </Tippy>
    );
});
