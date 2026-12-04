import EvmDashIcon from '@dimensiondev/assets/evm-dash.svg';
import { NetworkType } from '@dimensiondev/enums';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { cn } from '@dimensiondev/utils/cn';
import { getChainIcon } from '@dimensiondev/web3/chains/getChainIcon';
import { solana } from '@dimensiondev/web3/chains/sol';
import { memo, useState } from 'react';

import { Image } from '#/components/Image.js';
import type { FireflyTipsProfile } from '#/providers/types/Firefly.js';

const icon = getChainIcon(solana.id);

interface RecipientAvatarProps {
    recipient: FireflyTipsProfile;
}

export const RecipientAvatar = memo<RecipientAvatarProps>(function RecipientAvatar({ recipient }) {
    const ensAvatar = recipient.ens ? recipient.avatar : undefined;
    // Image returns null (without onError) when the URL is already in the shared
    // failure tracker, so keep the wallet glyph underneath as the always-visible fallback.
    const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
    const showAvatar = !!ensAvatar && ensAvatar !== failedAvatar;
    const isEvm = recipient.networkType === NetworkType.Ethereum;

    return (
        <div className="relative size-10 shrink-0">
            <div className="relative flex size-full items-center justify-center overflow-hidden rounded-full bg-highlight/10 text-highlight">
                <WalletIcon variant="filled" width={22} height={22} />
                {showAvatar && ensAvatar ? (
                    <Image
                        width={40}
                        height={40}
                        alt={recipient.displayName || 'Tip'}
                        src={ensAvatar}
                        fallback={false}
                        className="absolute inset-0 size-full object-cover"
                        onError={() => setFailedAvatar(ensAvatar)}
                    />
                ) : null}
            </div>
            <div
                className={cn(
                    'absolute -bottom-0.5 -right-0.5 z-1 flex size-4 items-center justify-center overflow-hidden rounded-full border border-white',
                    isEvm ? 'bg-[#312B37]' : '',
                )}
            >
                {isEvm ? (
                    <EvmDashIcon width={14} height={14} />
                ) : icon ? (
                    <Image width={14} height={14} className="size-full" alt={recipient.networkType} src={icon} />
                ) : null}
            </div>
        </div>
    );
});
