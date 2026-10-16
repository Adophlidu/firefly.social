import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import type { RecentRecipient } from '#/store/send/recentRecipients.js';

/**
 * "Recent" section of the Send recipient page (Figma 2290:5594): the account's
 * last recipients; picking one fills the form like a search result would. Reads
 * the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const RecentRecipientsList = memo(function RecentRecipientsList({
    recipients,
    onSelect,
}: {
    recipients: RecentRecipient[];
    onSelect: (recipient: RecentRecipient) => void;
}) {
    if (!recipients.length) return null;
    return (
        <div className="flex w-full flex-col">
            <div className="px-1 py-2 text-sm font-medium text-ui-v2-text-subdued">
                <Trans>Recent</Trans>
            </div>
            {recipients.map((recipient) => (
                <button
                    key={`${recipient.networkType}-${recipient.address}`}
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-2.5 py-3 text-left"
                    onClick={() => onSelect(recipient)}
                >
                    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ui-v2-action-primary text-white">
                        {recipient.avatar ? (
                            <img
                                src={recipient.avatar}
                                alt={recipient.label ?? recipient.address}
                                className="size-full object-cover"
                            />
                        ) : (
                            <WalletIcon width={20} height={20} aria-hidden />
                        )}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                            {recipient.label ?? formatTokenAddress(recipient.address)}
                        </span>
                        {recipient.label ? (
                            <span className="block truncate font-mono text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                                {formatTokenAddress(recipient.address)}
                            </span>
                        ) : null}
                    </span>
                </button>
            ))}
        </div>
    );
});
