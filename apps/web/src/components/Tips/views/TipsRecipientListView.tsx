'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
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
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                <div className="space-y-1">
                    {recipientList.map((recipient) => (
                        <ClickableButton
                            key={recipient.address}
                            className="flex h-16 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-bg"
                            onClick={() => handleSelectRecipient(recipient)}
                        >
                            <RecipientAvatar recipient={recipient} />
                            <RecipientInfo recipient={recipient} showAddressLink />
                        </ClickableButton>
                    ))}
                </div>
                <p className="mt-3 px-3 text-left text-xs leading-[18px] text-second">
                    <Trans>Associated wallet may be outdated or inaccurate. Please verify before sending.</Trans>
                </p>
            </div>
        </div>
    );
}
