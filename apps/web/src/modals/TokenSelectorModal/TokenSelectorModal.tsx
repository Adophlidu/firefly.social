import { NetworkType } from '@dimensiondev/enums';
import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useCallback, useState } from 'react';
import { useChainId } from 'wagmi';

import { SearchTokenPanel } from '#/components/Search/SearchTokenPanel.js';
import { openAddCustomERC20Modal } from '#/controllers/openAddCustomERC20Modal.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { formatDebankTokenToFungibleToken } from '#/helpers/formatToken.js';
import { useAccountByNetwork } from '#/hooks/useAccountByNetwork.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { TokenSelectorModalOpenProps, TokenSelectorModalRefType } from '#/modals/TokenSelectorModal/refs.js';
import type { Token } from '#/providers/types/Transfer.js';

interface Props {
    ref: React.Ref<TokenSelectorModalRefType>;
}

export function TokenSelectorModal({ ref }: Props) {
    const [props, setProps] = useState<TokenSelectorModalOpenProps>();
    const isConnectRequest = props?.isConnectRequest ?? true;

    const account = useAccountByNetwork(props?.networkType);

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'token-selector-modal',
        onOpen: (newProps) => setProps(newProps),
        onClose: () => setProps(undefined),
    });

    const onSelected = useCallback(
        (token: Token) => dispatch?.close(formatDebankTokenToFungibleToken(token)),
        [dispatch],
    );

    const chainId = useChainId();

    if (!props) return null;

    return (
        <Modal
            open={open}
            disableBackdropClose={props.disableBackdropClose}
            onClose={() => dispatch?.close(null)}
            dialogClassName="z-50"
            className="h-[70vh] w-[calc(100%-40px)] md:h-[620px] md:w-[600px]"
            panelClassName="flex min-h-0 flex-1 flex-col p-4 pt-0"
            title={<Trans>Select Token</Trans>}
            enableClose
            titleActions={
                props.networkType === NetworkType.Ethereum ? (
                    <IconButton
                        icon={AddCircleIcon}
                        label={t`Add custom token`}
                        size="lg"
                        iconProps={{ variant: 'filled' }}
                        className="text-main"
                        onClick={() => {
                            openAddCustomERC20Modal({
                                validChainIds: props.validChainIds,
                                initialChainId: props.initialAddTokenChainId ?? chainId,
                            });
                        }}
                    />
                ) : null
            }
        >
            <div className="min-h-0 flex-1">
                {account.isConnected || !isConnectRequest ? (
                    <SearchTokenPanel
                        networkType={props.networkType}
                        address={props.address}
                        validChainIds={props.validChainIds}
                        isSelected={props.isSelected}
                        onSelected={onSelected}
                    />
                ) : (
                    <div className="flex size-full items-center justify-center">
                        <ClickableButton
                            className="h-10 rounded-full border border-main px-3 text-lg font-bold leading-10 text-main"
                            onClick={() => {
                                switch (props.networkType) {
                                    case NetworkType.Ethereum:
                                    case NetworkType.Solana:
                                        openWalletConnectModal({ networkType: props.networkType });
                                        break;
                                    default:
                                        safeUnreachable(props.networkType);
                                }
                            }}
                        >
                            <Trans>Connect Wallet</Trans>
                        </ClickableButton>
                    </div>
                )}
            </div>
        </Modal>
    );
}
