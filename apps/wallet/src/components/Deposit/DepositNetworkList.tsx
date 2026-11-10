import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';
import { ChainIcon } from '#/components/ChainIcon.js';

export interface DepositNetworkOption {
    chainId: number;
    chainName: string;
    /** Explicit logo URL (e.g. Tron); ChainIcon resolves by chainId when omitted. */
    icon?: string;
}

/**
 * "Select Network" list of the deposit flow (Figma 2938:3565): a pill search
 * field over flat, uncarded chain rows. Reads the ui-v2 tokens — mount inside a
 * `.ui-v2` scope.
 */
export const DepositNetworkList = memo(function DepositNetworkList({
    networks,
    onSelect,
}: {
    networks: DepositNetworkOption[];
    onSelect: (chainId: number) => void;
}) {
    const [keyword, setKeyword] = useState('');

    const filtered = keyword
        ? networks.filter((network) => network.chainName.toLowerCase().includes(keyword.trim().toLowerCase()))
        : networks;

    return (
        <div className="flex flex-1 flex-col gap-3 overflow-hidden">
            <div className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-ui-v2-surface-base px-2.5">
                <SearchIcon width={20} height={20} className="size-5 shrink-0 text-ui-v2-text-primary" aria-hidden />
                <input
                    type="search"
                    value={keyword}
                    placeholder={t`Search network`}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent text-medium font-medium text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
                    onChange={(event) => setKeyword(event.target.value)}
                />
            </div>
            <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
                {filtered.length ? (
                    filtered.map((network) => (
                        <button
                            key={network.chainId}
                            type="button"
                            className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                            onClick={() => onSelect(network.chainId)}
                        >
                            <ChainIcon chainId={network.chainId} icon={network.icon} size={40} />
                            <span className="min-w-0 flex-1 truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                {network.chainName}
                            </span>
                        </button>
                    ))
                ) : (
                    <NoResultsFallback
                        icon={<NoDataIllustration width={120} height={96} className="text-third" />}
                        className="mt-8"
                        message={<Trans>No networks found</Trans>}
                    />
                )}
            </div>
        </div>
    );
});
