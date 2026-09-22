import InfoIcon from '@dimensiondev/assets/info-outline.svg';
import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { useAtomValue } from 'jotai';
import { memo } from 'react';
import QRCode from 'react-qr-code';

import { Button } from '#/components/Button.js';
import { evmWalletAddressAtom } from '#/store/embeddedWallets.js';

export const WalletQrCode = memo(function WalletQrCode() {
    const evmAddress = useAtomValue(evmWalletAddressAtom);
    const [copied, handleCopy] = useCopyText(evmAddress || '');

    if (!evmAddress) return null;

    return (
        <div className="space-y-4">
            <p className="text-center text-sm text-main">
                <Trans>Scan this code or copy your wallet address to receive funds on Ethereum.</Trans>
            </p>
            <div className="mx-auto flex size-[200px] items-center justify-center rounded-xl border border-main">
                <QRCode value={evmAddress} size={180} />
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-lightBg p-4">
                <InfoIcon className="size-5 shrink-0" />
                <span className="min-w-0 flex-1 text-sm text-main">
                    <Trans>Make sure to send funds on Ethereum.</Trans>
                </span>
            </div>
            <div className="flex h-14 items-center justify-between rounded-xl border border-line px-3">
                <span className="text-sm text-main">{formatAddressEthereum(evmAddress, 6)}</span>
                <Button
                    variant="outline"
                    className="h-7 border-highlight text-sm text-highlight hover:bg-highlight/20"
                    onClick={() => handleCopy()}
                >
                    {copied ? <Trans>Copied</Trans> : <Trans>Copy</Trans>}
                </Button>
            </div>
        </div>
    );
});
