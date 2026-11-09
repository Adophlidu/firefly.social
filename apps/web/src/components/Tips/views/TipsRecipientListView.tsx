'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { TipsRoutePath } from '#/helpers/tipsFlow.js';
import { captureTipsSwitchWalletEvent } from '#/providers/telemetry/captureTipsEvent.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export function TipsRecipientListView() {
    const router = useRouter();
    const { recipientList, recipient: selectedRecipient, identity, update } = useTipsStore();

    const handleSelectRecipient = (recipient: FireflyTipsProfile) => {
        if (!isSameAddress(recipient.address, selectedRecipient?.address)) {
            if (selectedRecipient?.networkType !== recipient.networkType) {
                update({ recipient, token: null });
            } else {
                update({ recipient });
            }
            captureTipsSwitchWalletEvent(identity, recipient.address);
        }
        router.navigate({ to: TipsRoutePath.SELECT_TOKEN });
    };

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                <p className="flex items-start gap-2 rounded-xl bg-bg px-3 py-2.5 text-left text-xs leading-[18px] text-second">
                    <InfoCircleIcon width={16} height={16} className="mt-px shrink-0" />
                    <Trans>Associated wallet may be outdated or inaccurate. Please verify before sending.</Trans>
                </p>
                <div className="mt-3 space-y-1">
                    {recipientList.map((recipient) => {
                        const selected = isSameAddress(recipient.address, selectedRecipient?.address);

                        return (
                            <ClickableButton
                                key={recipient.address}
                                className={cn(
                                    'flex h-16 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 transition-colors',
                                    selected ? 'bg-input dark:bg-lightBg' : 'hover:bg-bg',
                                )}
                                onClick={() => handleSelectRecipient(recipient)}
                            >
                                <RecipientAvatar recipient={recipient} />
                                <RecipientInfo recipient={recipient} showAddressLink />
                                <span className="flex size-5 shrink-0 items-center justify-center">
                                    {selected ? <CheckIcon width={20} height={20} className="text-highlight" /> : null}
                                </span>
                            </ClickableButton>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
