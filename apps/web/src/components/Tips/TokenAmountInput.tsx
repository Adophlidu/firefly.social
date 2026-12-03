import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { isGreaterThan, multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo, useCallback } from 'react';

import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import { NUMERIC_INPUT_REGEXP_PATTERN } from '#/constants/regexp.js';
import { resolveTipPresetAmount, TipsRoutePath } from '#/helpers/tipsFlow.js';
import { TIP_USDT_PRESETS, useTipsPreferenceStore } from '#/store/useTipsPreferenceStore.js';
import { useTipsStore } from '#/store/useTipsStore.js';

interface TokenAmountInputProps {
    /** The default token is still being looked up. */
    tokenLoading?: boolean;
}

export const TokenAmountInput = memo<TokenAmountInputProps>(function TokenAmountInput({ tokenLoading = false }) {
    const router = useRouter();
    const { token, amount, computedTokenAmount, selectedUsdtValue, isSending, update } = useTipsStore();
    const setSelectedUsdtValue = useTipsPreferenceStore((state) => state.setSelectedUsdtValue);

    const handleAmountChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            const value = event.currentTarget.value;
            if (value && !new RegExp(NUMERIC_INPUT_REGEXP_PATTERN).test(value)) return;

            const amount_ = value.replaceAll(/[,。]/g, '.');
            const RE_MATCH_FRACTION_AMOUNT = new RegExp(`^\\.\\d{0,${token?.decimals ?? 18}}$`);
            const RE_MATCH_WHOLE_AMOUNT = new RegExp(`^\\d*\\.?\\d{0,${token?.decimals ?? 18}}$`);

            // Typing takes over from the preset, so an emptied field stays empty.
            if (RE_MATCH_FRACTION_AMOUNT.test(amount_)) {
                update({ amount: `0${amount_}`, selectedUsdtValue: undefined });
            } else if (amount_ === '' || RE_MATCH_WHOLE_AMOUNT.test(amount_)) {
                update({ amount: amount_, selectedUsdtValue: undefined });
            }
        },
        [token?.decimals, update],
    );

    const presetsDisabled = !!token && !token.price;
    // The field always holds the amount that will be sent: what was typed, or what the active preset converts to.
    const value = computedTokenAmount;
    const sizingText = value || '0';

    const hasKnownBalance = !!token && !token.custom && token.amount !== undefined;
    const exceedsBalance = (tokenAmount: string) =>
        hasKnownBalance && !!tokenAmount && isGreaterThan(tokenAmount, token.amount);
    const insufficient = exceedsBalance(value);
    // An active preset is the USD value by definition; converting the rounded token amount back would show $0.9998.
    const usdValue =
        !token?.price || !value
            ? null
            : !amount && selectedUsdtValue
              ? `${selectedUsdtValue}`
              : formatPrice(multipliedBy(token.price, value).toString());

    return (
        <div>
            <div className="flex flex-col items-center pb-5 pt-1">
                <div className="flex max-w-full items-center justify-center gap-2.5">
                    <label
                        className={cn(
                            // The track may shrink below the text so a long amount scrolls inside the input.
                            'inline-grid min-w-0 cursor-text grid-cols-[minmax(0,max-content)] overflow-hidden font-bold text-main',
                            sizingText.length > 10 ? 'text-[28px] leading-9' : 'text-[40px] leading-[48px]',
                        )}
                    >
                        {/* Sizes the grid to the text so the token stays beside the centered amount. */}
                        <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre">
                            {sizingText}
                        </span>
                        <input
                            aria-label={t`Amount`}
                            size={1}
                            className="col-start-1 row-start-1 w-full min-w-0 border-none bg-transparent p-0 text-center font-bold text-main outline-none [font-size:inherit] [line-height:inherit] placeholder:text-third focus:outline-none focus:ring-0"
                            placeholder="0"
                            value={value}
                            readOnly={isSending}
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck="false"
                            inputMode="decimal"
                            onChange={handleAmountChange}
                        />
                    </label>
                    <ClickableButton
                        disabled={isSending || (tokenLoading && !token)}
                        className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-input pl-1.5 pr-2 text-medium font-semibold text-main transition-colors hover:bg-line1 dark:bg-lightBg dark:hover:bg-bg"
                        onClick={() => {
                            router.navigate({ to: TipsRoutePath.SELECT_TOKEN });
                        }}
                    >
                        {token ? (
                            <>
                                <TokenIcon token={token} tokenSize={24} chainSize={10} className="shrink-0" />
                                <span className="max-w-24 truncate uppercase">{token.symbol}</span>
                            </>
                        ) : tokenLoading ? (
                            <LoadingIcon size="sm" className="mx-1" />
                        ) : (
                            <span className="pl-1.5">
                                <Trans>Select Token</Trans>
                            </span>
                        )}
                        <ChevronDownIcon width={16} height={16} className="shrink-0 text-second" />
                    </ClickableButton>
                </div>
                <div className="mt-2 flex h-5 max-w-full items-center gap-1.5 text-small text-second">
                    {usdValue ? (
                        <>
                            <span className="shrink-0">≈ ${usdValue}</span>
                            <span aria-hidden>·</span>
                        </>
                    ) : null}
                    {token ? (
                        <span className={cn('truncate', insufficient ? 'text-danger' : '')}>
                            <Trans>
                                Balance:{' '}
                                {`${token.amount ? formatTokenItemAmount(token.amount) : '-'} ${token.symbol?.toUpperCase()}`}
                            </Trans>
                        </span>
                    ) : null}
                </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
                {TIP_USDT_PRESETS.map((usdt) => {
                    const selected = !presetsDisabled && !amount && selectedUsdtValue === usdt;
                    const unaffordable =
                        !selected && exceedsBalance(resolveTipPresetAmount(usdt, token?.price, token?.decimals));
                    return (
                        <ClickableButton
                            key={usdt}
                            disabled={presetsDisabled || isSending || unaffordable}
                            aria-pressed={selected}
                            className={cn(
                                'h-10 rounded-full text-medium font-semibold transition-colors',
                                selected
                                    ? 'bg-main text-primaryBottom'
                                    : 'bg-input text-main hover:bg-line1 dark:bg-lightBg dark:hover:bg-bg',
                            )}
                            onClick={() => {
                                update({ selectedUsdtValue: usdt, amount: '' });
                                setSelectedUsdtValue(usdt);
                            }}
                        >
                            ${usdt}
                        </ClickableButton>
                    );
                })}
            </div>
        </div>
    );
});
