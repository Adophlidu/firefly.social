'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { captureTipsSwitchWalletEvent } from '#/providers/telemetry/captureTipsEvent.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export function TipsRecipientListView() {
    const router = useRouter();
    const { recipientList, recipient: selectedRecipient, identity, update } = useTipsStore();

    const handleSelectRecipient = (recipient: FireflyTipsProfile) => {
        if (!isSameAddress(recipient.address, selectedRecipient?.address)) {
            // A token belongs to one network, so it cannot follow the tip to a wallet on another.
            if (selectedRecipient?.networkType !== recipient.networkType) {
                update({ recipient, token: null });
            } else {
                update({ recipient });
            }
            captureTipsSwitchWalletEvent(identity, recipient.address);
        }
        router.history.back();
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1">
                <div className="no-scrollbar h-full space-y-1 overflow-y-auto pb-6">
                    {recipientList.map((recipient) => {
                        const selected = isSameAddress(recipient.address, selectedRecipient?.address);
                        return (
                            <ClickableButton
                                key={recipient.address}
                                aria-pressed={selected}
                                className={cn(
                                    'flex h-16 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-bg',
                                    selected ? 'bg-bg' : '',
                                )}
                                onClick={() => handleSelectRecipient(recipient)}
                            >
                                <RecipientAvatar recipient={recipient} />
                                <RecipientInfo recipient={recipient} showAddressLink />
                                {selected ? (
                                    <CheckIcon width={18} height={18} className="shrink-0 text-highlight" />
                                ) : null}
                            </ClickableButton>
                        );
                    })}
                </div>
                {/* The scrollbar is hidden, so the fade is what tells the list goes on. */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-bgModal to-transparent" />
            </div>
            <p className="flex-none px-3 pt-2 text-left text-xs leading-[18px] text-second">
                <Trans>Associated wallet may be outdated or inaccurate. Please verify before sending.</Trans>
            </p>
        </div>
    );
}
