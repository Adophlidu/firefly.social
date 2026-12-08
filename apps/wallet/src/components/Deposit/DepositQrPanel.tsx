import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { AnimatePresence, motion } from 'motion/react';
import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { Image } from '#/components/Image.js';
import { ThemedQRCode } from '#/components/ThemedQRCode.js';

export interface DepositQrChain {
    chainId: number;
    chainName: string;
    /** Explicit logo URL (e.g. Tron); ChainIcon resolves by chainId when omitted. */
    icon?: string;
}

/** Optional token selector under the network (Predictions deposit QR). */
export interface DepositQrTokenOption {
    address: string;
    symbol: string;
    icon?: string;
}

function OptionMenu({ children }: { children: ReactNode }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="no-scrollbar absolute inset-x-0 top-full z-30 mt-1 max-h-[240px] overflow-y-auto overscroll-contain rounded-xl border border-ui-v2-border-subtle bg-ui-v2-surface-base shadow-[0_8px_64px_0_rgba(0,0,0,0.12)]"
        >
            {children}
        </motion.div>
    );
}

function SelectorCard({
    icon,
    title,
    open,
    onToggle,
    children,
}: {
    icon: ReactNode;
    title: string;
    open: boolean;
    onToggle: () => void;
    children?: ReactNode;
}) {
    return (
        <div className="relative min-w-0 flex-1">
            <button
                type="button"
                onClick={onToggle}
                className="flex h-11 w-full items-center justify-between rounded-xl border border-ui-v2-border-subtle bg-ui-v2-surface-base px-2.5 text-left transition-colors hover:bg-ui-v2-surface-elevated"
            >
                <span className="flex min-w-0 items-center gap-2">
                    {icon}
                    <span className="truncate text-sm font-bold leading-5 text-ui-v2-text-secondary">{title}</span>
                </span>
                <ChevronDownIcon
                    width={16}
                    height={16}
                    className={cn('shrink-0 text-ui-v2-text-tertiary transition-transform', {
                        'rotate-180': open,
                    })}
                />
            </button>
            <AnimatePresence>{open ? children : null}</AnimatePresence>
        </div>
    );
}

function TokenLogo({ icon, symbol }: { icon?: string; symbol: string }) {
    return (
        <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full">
            {icon ? (
                <Image unoptimized src={icon} alt={symbol} className="size-full object-cover" />
            ) : (
                <span className="text-micro font-bold text-ui-v2-text-primary">{symbol.slice(0, 3)}</span>
            )}
        </span>
    );
}

/** The QR's quiet-zone badge: a white disc carrying the chain or token mark. */
function QrCenterBadge({ children }: { children: ReactNode }) {
    return (
        <div className="absolute inset-0 m-auto flex size-[60px] items-center justify-center rounded-full bg-white dark:bg-black">
            {children}
        </div>
    );
}

/**
 * The deposit QR panel (Figma 2930:3010 / 2290:4433): the network (and, for the
 * whitelisted accounts, token) selector above the QR, which carries the selected
 * chain/token mark in its center. Address, amounts and the warning live in
 * DepositQrDetails. Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const DepositQrPanel = memo(function DepositQrPanel({
    chains,
    selectedChainId,
    onChangeChain,
    tokens,
    selectedTokenAddress,
    onChangeToken,
    address,
    tokenIcon,
    tokenSymbol,
    onMenuOpenChange,
}: {
    chains: DepositQrChain[];
    selectedChainId: number | null;
    onChangeChain: (chainId: number) => void;
    tokens?: DepositQrTokenOption[];
    selectedTokenAddress?: string | null;
    onChangeToken?: (address: string) => void;
    address: string | null;
    tokenIcon?: string;
    tokenSymbol?: string;
    onMenuOpenChange?: (open: boolean) => void;
}) {
    const [openMenu, setOpenMenu] = useState<'chain' | 'token' | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const isMenuOpen = openMenu !== null;

    useEffect(() => {
        if (!isMenuOpen) return;
        onMenuOpenChange?.(true);
        return () => onMenuOpenChange?.(false);
    }, [isMenuOpen, onMenuOpenChange]);

    useEffect(() => {
        if (!openMenu) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpenMenu(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [openMenu]);

    const selectedChain = useMemo(
        () => chains.find((chain) => chain.chainId === selectedChainId) ?? null,
        [chains, selectedChainId],
    );
    const selectedToken = useMemo(
        () =>
            tokens?.find((token) => token.address.toLowerCase() === (selectedTokenAddress ?? '').toLowerCase()) ?? null,
        [tokens, selectedTokenAddress],
    );
    const badgeIcon = selectedToken?.icon ?? tokenIcon;

    const tokenCard =
        tokens?.length && onChangeToken ? (
            <SelectorCard
                icon={<TokenLogo icon={selectedToken?.icon} symbol={selectedToken?.symbol ?? ''} />}
                title={selectedToken?.symbol ?? ''}
                open={openMenu === 'token'}
                onToggle={() => setOpenMenu(openMenu === 'token' ? null : 'token')}
            >
                <OptionMenu>
                    {tokens.map((token) => (
                        <button
                            key={token.address}
                            type="button"
                            className="flex w-full items-center gap-2 px-4 py-[11px]"
                            onClick={() => {
                                onChangeToken(token.address);
                                setOpenMenu(null);
                            }}
                        >
                            <TokenLogo icon={token.icon} symbol={token.symbol} />
                            <span className="truncate text-sm font-semibold text-ui-v2-text-primary">
                                {token.symbol}
                            </span>
                            {token.address.toLowerCase() === (selectedTokenAddress ?? '').toLowerCase() ? (
                                <CheckCircleIcon variant="filled" className="ml-auto size-5 text-ui-v2-text-primary" />
                            ) : null}
                        </button>
                    ))}
                </OptionMenu>
            </SelectorCard>
        ) : null;
    const chainCard = (
        <SelectorCard
            icon={<ChainIcon chainId={selectedChain?.chainId} icon={selectedChain?.icon} size={24} />}
            title={selectedChain?.chainName ?? ''}
            open={openMenu === 'chain'}
            onToggle={() => setOpenMenu(openMenu === 'chain' ? null : 'chain')}
        >
            <OptionMenu>
                {chains.map((chain) => (
                    <button
                        key={chain.chainId}
                        type="button"
                        className="flex w-full items-center gap-2 px-4 py-[11px]"
                        onClick={() => {
                            onChangeChain(chain.chainId);
                            setOpenMenu(null);
                        }}
                    >
                        <ChainIcon chainId={chain.chainId} icon={chain.icon} size={20} />
                        <span className="truncate text-sm font-semibold text-ui-v2-text-primary">
                            {chain.chainName}
                        </span>
                        {chain.chainId === selectedChainId ? (
                            <CheckCircleIcon variant="filled" className="ml-auto size-5 text-ui-v2-text-primary" />
                        ) : null}
                    </button>
                ))}
            </OptionMenu>
        </SelectorCard>
    );

    return (
        <div ref={containerRef} className="flex w-full flex-col items-center gap-4">
            {tokenCard ? (
                // The whitelisted accounts pick token and network side by side
                // (Figma 2290:4433)...
                <div className="flex w-full gap-3">
                    {tokenCard}
                    {chainCard}
                </div>
            ) : (
                // ...while the tokens account has a single full-width network
                // selector (Figma 2930:3010).
                <div className="flex w-full">{chainCard}</div>
            )}

            <div className="relative size-[240px] shrink-0 overflow-hidden bg-white dark:bg-black">
                {address ? (
                    <ThemedQRCode value={address} size={240} />
                ) : (
                    <LoadingIcon className="absolute inset-0 m-auto size-5 text-ui-v2-text-secondary" />
                )}
                {tokenSymbol ? (
                    <QrCenterBadge>
                        {badgeIcon ? (
                            <Image
                                unoptimized
                                src={badgeIcon}
                                alt={tokenSymbol}
                                className="size-[45px] rounded-full object-cover"
                            />
                        ) : (
                            <span className="text-base font-bold text-ui-v2-text-primary">
                                {tokenSymbol.slice(0, 3)}
                            </span>
                        )}
                    </QrCenterBadge>
                ) : (
                    <QrCenterBadge>
                        <ChainIcon chainId={selectedChain?.chainId} icon={selectedChain?.icon} size={45} />
                    </QrCenterBadge>
                )}
            </div>
        </div>
    );
});
