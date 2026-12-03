'use client';

import { NetworkType } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Input } from '@dimensiondev/ui/Input';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { rpSupportedChains } from '@dimensiondev/web3/chains/redPacket';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { isZero, leftShift } from '@dimensiondev/web3/numbers';
import type { FungibleToken } from '@dimensiondev/web3/types';
import { isSameAddress, isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { isNativeTokenAddress, isZeroAddressSolana } from '@dimensiondev/web3/utils/isZeroAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { type ChangeEvent, memo, useCallback, useMemo } from 'react';

import { NUMERIC_INPUT_REGEXP_PATTERN } from '#/constants/regexp.js';
import { openAndWaitForCloseTokenSelectorModal } from '#/controllers/openTokenSelectorModal.js';
import { formatBalance } from '#/helpers/formatBalance.js';

const MIN_AMOUNT_LENGTH = 1;
const MAX_AMOUNT_LENGTH = 79;

interface FungibleTokenInputProps {
    token?: FungibleToken<number, number>;
    placeholder?: string;
    onTokenChange: (token: FungibleToken<number, number>) => void;
    amount: string;
    maxAmount?: string;
    maxAmountShares?: number;
    onAmountChange: (amount: string) => void;
    balance: string;
    networkType: NetworkType;
    account: string;
}

export const FungibleTokenInput = memo<FungibleTokenInputProps>(function FungibleTokenInput({
    token,
    onTokenChange,
    onAmountChange,
    maxAmountShares = 1,
    maxAmount,
    balance,
    amount,
    placeholder,
    networkType,
    account,
}) {
    const handleTokenChange = useCallback(async () => {
        if (!account) return;
        const picked = await openAndWaitForCloseTokenSelectorModal({
            networkType,
            address: account,
            validChainIds: rpSupportedChains.map((chain) => chain.id),
            isSelected: (item) => {
                switch (networkType) {
                    case NetworkType.Ethereum:
                        return (
                            isSameEthereumAddress(
                                isValidAddressEthereum(item.id) ? item.id : ETH_ZERO_ADDRESS,
                                token?.address,
                            ) && item.chainId === token?.chainId
                        );
                    case NetworkType.Solana:
                        return isSameAddress(item.id, token?.address);
                    default:
                        safeUnreachable(networkType);
                        return false;
                }
            },
            initialAddTokenChainId: token?.chainId,
        });
        if (!picked) return;
        onTokenChange(picked);
    }, [account, token, networkType, onTokenChange]);

    const isSolana = networkType === NetworkType.Solana;
    const isNativeToken = isSolana ? isZeroAddressSolana(token?.address) : isNativeTokenAddress(token?.address);

    const { RE_MATCH_WHOLE_AMOUNT, RE_MATCH_FRACTION_AMOUNT } = useMemo(
        () => ({
            RE_MATCH_FRACTION_AMOUNT: new RegExp(`^\\.\\d{0,${token?.decimals}}$`),
            RE_MATCH_WHOLE_AMOUNT: new RegExp(`^\\d*\\.?\\d{0,${token?.decimals}}$`), // d.ddd...d
        }),
        [token?.decimals],
    );
    const onChange = useCallback(
        (ev: ChangeEvent<HTMLInputElement>) => {
            const amount_ = ev.currentTarget.value.replaceAll(',', '.');
            if (RE_MATCH_FRACTION_AMOUNT.test(amount_)) onAmountChange(`0${amount_}`);
            else if (amount_ === '' || RE_MATCH_WHOLE_AMOUNT.test(amount_)) onAmountChange(amount_);
        },
        [onAmountChange, RE_MATCH_WHOLE_AMOUNT, RE_MATCH_FRACTION_AMOUNT],
    );

    const onMaxClick = useCallback(() => {
        if (!token) return;
        const amount = new BigNumber(maxAmount ?? balance).dividedBy(maxAmountShares).decimalPlaces(0, 1);
        const formattedBalance = formatBalance(amount, token.decimals, {
            significant: token.decimals,
            isPrecise: true,
            hasSeparators: false,
        });

        onAmountChange(
            (isZero(formattedBalance)
                ? new BigNumber(leftShift(amount, token.decimals).toPrecision(2)).toFormat()
                : formattedBalance) ?? '0',
        );
    }, [token, maxAmount, balance, maxAmountShares, onAmountChange]);

    return (
        <div className="rounded-2xl border border-transparent bg-bg px-4 py-2.5 focus-within:border-highlight focus-within:bg-lightBottom dark:focus-within:bg-darkBottom">
            <div className="flex items-center justify-end gap-x-1 text-small leading-[18px]">
                <span className="text-secondary">
                    {isNativeToken ? <Trans>Available Balance</Trans> : <Trans>Balance</Trans>}
                </span>
                <span className="font-bold text-main">{formatBalance(balance, token?.decimals) ?? '0'}</span>
                <ClickableButton
                    className="rounded-full bg-highlight px-1.5 py-0.5 text-micro font-bold leading-[14px] text-white"
                    onClick={onMaxClick}
                >
                    <Trans>MAX</Trans>
                </ClickableButton>
            </div>

            <div className="mt-2 flex items-center gap-x-2">
                <Input
                    value={amount}
                    onChange={onChange}
                    className="min-w-0 flex-1 border-0 bg-transparent px-0 text-base placeholder:text-secondary focus:border-0 focus:outline-0 focus:ring-0"
                    autoCorrect="off"
                    spellCheck="false"
                    placeholder={placeholder ?? t`Total amount shared among all winners`}
                    inputMode="decimal"
                    min={0}
                    minLength={MIN_AMOUNT_LENGTH}
                    maxLength={MAX_AMOUNT_LENGTH}
                    pattern={NUMERIC_INPUT_REGEXP_PATTERN}
                />

                {token ? (
                    <ClickableButton
                        className="flex shrink-0 items-center gap-x-1.5 rounded-lg px-2 py-1 text-main hover:bg-lightBg"
                        onClick={handleTokenChange}
                    >
                        <TokenIcon
                            key={token.id}
                            chainId={token.chainId}
                            name={token.name}
                            icon={token.logoURL}
                            size={24}
                            badgeSize={10}
                        />
                        <span className="text-sm font-bold leading-[18px]">{token.symbol}</span>
                        <ChevronDownIcon className="size-5 shrink-0" />
                    </ClickableButton>
                ) : null}
            </div>
        </div>
    );
});
