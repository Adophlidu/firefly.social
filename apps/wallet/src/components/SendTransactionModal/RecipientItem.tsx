import LinkIcon from '@dimensiondev/assets/link-square.svg';
import WalletIcon from '@dimensiondev/assets/wallet.fill.svg';
import type { SocialSource } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { omitBy } from 'lodash-es';
import type { HTMLProps, ReactNode } from 'react';
import { mainnet } from 'viem/chains';

import { Image } from '#/components/Image.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';

export interface RecipientItemProps extends Pick<HTMLProps<'div'>, 'className'> {
    address: string;
    avatar?: string;
    ens?: string;
    /**
     * Address the `ens` name resolved to in the search index — kept through the
     * dedup merge so the wallet pick can verify the name still matches the
     * chosen wallet (FW-8236). Data-only; never rendered.
     */
    ensAddress?: string;
    sources?: SocialSource[];
    source?: SocialSource;
    handle?: string;
    username?: string;
    explorerLink?: boolean;
    showSources?: boolean;
    fireflyId?: string;
    id?: string;
    forceAddress?: boolean;
    /**
     * Render the address as the title with the ENS/social name below it — set
     * when the pick itself was a pasted address or ENS (FW-8232), so the pasted
     * value stays the anchor instead of the resolved identity's name.
     */
    addressPrimary?: boolean;
    tags?: ReactNode[];
}

/**
 * A recipient row of the Send flow (Figma 2290:5594 / 2290:5652): avatar with
 * its social-source badge, name and mono address below. Reads the ui-v2 tokens —
 * mount inside a `.ui-v2` scope.
 */
export function RecipientItem({
    address,
    avatar,
    ens,
    ensAddress,
    sources,
    source,
    handle,
    username,
    className,
    explorerLink,
    showSources = false,
    forceAddress = false,
    addressPrimary = false,
    tags,
    ...props
}: RecipientItemProps) {
    return (
        <div className={classNames('flex w-full flex-row text-left', className)} {...props}>
            <div className="relative mr-2.5 size-10">
                {(!forceAddress || ens) && avatar ? (
                    <Image src={avatar} alt={address} width={40} height={40} className="size-10 rounded-full" />
                ) : (
                    <div className="flex size-10 items-center justify-center rounded-xl bg-ui-v2-action-primary text-white">
                        <WalletIcon width={24} height={24} />
                    </div>
                )}
                {!forceAddress && source ? (
                    <SocialSourceIcon
                        source={source}
                        size={15}
                        className="absolute -right-2 bottom-0 z-10 rounded-full border border-ui-v2-surface-base"
                    />
                ) : null}
            </div>
            {addressPrimary ? (
                <div className="flex w-full flex-1 flex-col items-center justify-center gap-0.5 text-[13px]">
                    <div className="w-full truncate pr-3 font-mono text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                        {formatAddress(address, 6)}
                    </div>
                    <div className="w-full truncate pr-3 text-[13px] font-medium leading-4 text-ui-v2-text-tertiary">
                        {ens || username || (handle ? `@${handle}` : null)}
                    </div>
                </div>
            ) : forceAddress || (!username && !ens) ? (
                <div className="flex w-full flex-1 flex-col items-center justify-center gap-0.5 text-[13px]">
                    {forceAddress && ens ? (
                        <>
                            <div className="w-full truncate pr-3 text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                                {ens}
                            </div>
                            <div className="w-full truncate pr-3 font-mono text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                                {formatAddress(address, 6)}
                            </div>
                        </>
                    ) : (
                        <div
                            className={classNames(
                                'w-full break-all pr-3 text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary',
                                tags?.length ? 'truncate' : 'line-clamp-2 whitespace-pre-wrap',
                            )}
                        >
                            {tags?.length ? formatAddress(address, 6) : address}
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex flex-1 flex-col items-start gap-0.5">
                    <div className="h-[22px] truncate text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                        {username || ens}
                    </div>
                    <div className="h-4 leading-4 text-ui-v2-text-tertiary">
                        {handle ? (
                            <span className="text-[13px] font-medium">@{handle}</span>
                        ) : (
                            <span className="font-mono text-xs font-medium">{formatAddress(address, 4)}</span>
                        )}
                    </div>
                </div>
            )}
            <div className="ml-auto flex items-center space-x-2">
                {tags?.length ? (
                    <div className="flex items-center space-x-1">
                        {tags.map((tag, index) => (
                            <div
                                key={index}
                                className="flex h-6 items-center whitespace-nowrap rounded bg-walletBg px-2 text-[13px] font-medium leading-6 text-highlight"
                            >
                                {tag}
                            </div>
                        ))}
                    </div>
                ) : null}
                {!forceAddress && showSources && sources?.length ? (
                    <div className="flex flex-row items-center -space-x-1">
                        {sources?.map((source) => (
                            <SocialSourceIcon
                                source={source}
                                key={source}
                                width={20}
                                height={20}
                                className="shrink-0"
                            />
                        ))}
                    </div>
                ) : explorerLink ? (
                    <ExplorerLink address={address} />
                ) : null}
            </div>
        </div>
    );
}

function ExplorerLink({ address }: { address: string }) {
    const link = getBlockExplorersURL(mainnet.id, address, 'address');
    if (!link) return null;
    return (
        <a href={link} target="_blank" rel="noopener noreferrer" className="my-auto ml-auto text-ui-v2-text-tertiary">
            <LinkIcon width={20} height={20} />
        </a>
    );
}

export function isOnlyAddress(recipient: RecipientItemProps) {
    return Object.keys(omitBy(recipient, (x) => x === undefined || x === null)).length === 1 && 'address' in recipient;
}

export function isSocialRecipient(recipient: RecipientItemProps | undefined) {
    return !!recipient?.source;
}
