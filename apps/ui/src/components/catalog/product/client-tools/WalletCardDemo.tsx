'use client';

import { WalletCard, type WalletCardData } from '@dimensiondev/ui/WalletCard';
import { memo } from 'react';

import { demoAvatarURL } from '#/helpers/demoAvatar.js';

const VITALIK = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

const LINKED: WalletCardData = {
    name: 'vitalik.eth',
    avatar: demoAvatarURL('vitalik.eth', 300),
    address: '0xd8dA…6045',
    netWorthUsd: 913_912,
    connections: ['twitter', 'farcaster', 'lens', 'bsky'],
    href: `https://firefly.social/profile/wallet/${VITALIK}`,
};

const BARE: WalletCardData = {
    name: '0x1f2d…d0cf',
    address: '0x1f2d…d0cf',
    connections: [],
    href: 'https://firefly.social/profile/wallet/0x1f2dd6d473f3e824cd2f8a89d9c69fb96f6ad0cf',
};

export const WalletCardLinkedDemo = memo(function WalletCardLinkedDemo() {
    return (
        <div className="w-full max-w-lg">
            <WalletCard target={{ address: VITALIK, kind: 'evm' }} data={LINKED} />
        </div>
    );
});

export const WalletCardBareDemo = memo(function WalletCardBareDemo() {
    return (
        <div className="w-full max-w-lg">
            <WalletCard target={{ address: VITALIK, kind: 'evm' }} data={BARE} />
        </div>
    );
});

export const WalletCardPendingDemo = memo(function WalletCardPendingDemo() {
    return (
        <div className="w-full max-w-lg">
            <WalletCard target={{ address: VITALIK, kind: 'evm' }} data={LINKED} pending />
        </div>
    );
});

export const WalletCardErrorDemo = memo(function WalletCardErrorDemo() {
    // The zero address returns an empty profile → the card shows its error state.
    return (
        <div className="w-full max-w-lg">
            <WalletCard target={{ address: '0x0000000000000000000000000000000000000000', kind: 'evm' }} />
        </div>
    );
});
