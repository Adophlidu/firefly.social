import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { formatTokenAmount, formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { memo, useCallback } from 'react';

import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import { NUMERIC_INPUT_REGEXP_PATTERN } from '#/constants/regexp.js';
import { TIP_USDT_PRESETS, useTipsPreferenceStore } from '#/store/useTipsPreferenceStore.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TokenAmountInput = memo(function TokenAmountInput() {
    const { token, amount, computedTokenAmount, selectedUsdtValue, latestCustomAmount, isSending, update } =
        useTipsStore();
    const setSelectedUsdtValue = useTipsPreferenceStore((state) => state.setSelectedUsdtValue);

    const handleAmountChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            const value = event.currentTarget.value;
            if (value && !new RegExp(NUMERIC_INPUT_REGEXP_PATTERN).test(value)) return;

            const amount_ = value.replaceAll(/[,。]/g, '.');
            const RE_MATCH_FRACTION_AMOUNT = new RegExp(`^\\.\\d{0,${token?.decimals ?? 18}}$`);
            const RE_MATCH_WHOLE_AMOUNT = new RegExp(`^\\d*\\.?\\d{0,${token?.decimals ?? 18}}$`);

            if (RE_MATCH_FRACTION_AMOUNT.test(amount_)) {
                update({ amount: `0${amount_}`, latestCustomAmount: `0${amount_}` });
            } else if (amount_ === '' || RE_MATCH_WHOLE_AMOUNT.test(amount_)) {
                update({ amount: amount_, latestCustomAmount: amount_ });
            }
        },
        [token?.decimals, update],
    );

    const handleInputFocus = useCallback(
        (event: React.FocusEvent<HTMLInputElement>) => {
            if (!amount && latestCustomAmount) {
                update({ amount: latestCustomAmount });
                // move cursor to the end of the input
                const input = event.currentTarget;
                setTimeout(() => {
                    input.setSelectionRange(input.value.length, input.value.length);
                }, 0);
            }
        },
        [amount, latestCustomAmount, update],
    );

    const presetsDisabled = !!token && !token.price;
    // The preset's token amount sits in the placeholder, so the field stays empty until the user types.
    const presetAmount =
        !amount && computedTokenAmount
            ? formatTokenAmount(computedTokenAmount, { roundingMode: BigNumber.ROUND_HALF_UP })
            : '';
    const placeholder = presetAmount || '0';
    const displayedAmount = amount || placeholder;

    return (
        <div>
            <div className="flex flex-col items-center pb-5 pt-1">
                <label className="flex max-w-full cursor-text items-baseline justify-center gap-2 font-bold text-main">
                    <span
                        className={cn(
                            // The track may shrink below the text so a long amount scrolls inside the input.
                            'inline-grid min-w-0 grid-cols-[minmax(0,max-content)] overflow-hidden',
                            displayedAmount.length > 10 ? 'text-[28px] leading-9' : 'text-[40px] leading-[48px]',
                        )}
                    >
                        {/* Sizes the grid to the text so the symbol stays beside the centered amount. */}
                        <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre">
                            {displayedAmount}
                        </span>
                        <input
                            aria-label={t`Custom amount`}
                            size={1}
                            className={cn(
                                'col-start-1 row-start-1 w-full min-w-0 border-none bg-transparent p-0 text-center font-bold text-main outline-none [font-size:inherit] [line-height:inherit] focus:outline-none focus:ring-0',
                                presetAmount ? 'placeholder:text-main' : 'placeholder:text-third',
                            )}
                            placeholder={placeholder}
                            value={amount}
                            readOnly={isSending}
                            autoComplete="off"
                            autoCorrect="off"
                            spellCheck="false"
                            inputMode="decimal"
                            pattern={NUMERIC_INPUT_REGEXP_PATTERN}
                            onChange={handleAmountChange}
                            onFocus={handleInputFocus}
                        />
                    </span>
                    {token?.symbol ? (
                        <span className="shrink-0 text-medium font-semibold uppercase text-second">{token.symbol}</span>
                    ) : null}
                </label>
                {token ? (
                    <div className="mt-2 flex h-5 max-w-full items-center gap-1.5 text-small text-second">
                        <TokenIcon token={token} tokenSize={18} chainSize={9} className="shrink-0" />
                        <span className="truncate">
                            <Trans>
                                Balance:{' '}
                                {`${token.amount ? formatTokenItemAmount(token.amount) : '-'} ${token.symbol?.toUpperCase()}`}
                            </Trans>
                        </span>
                    </div>
                ) : null}
            </div>
            <div className="grid grid-cols-4 gap-2">
                {TIP_USDT_PRESETS.map((usdt) => {
                    const selected = !presetsDisabled && !amount && selectedUsdtValue === usdt;
                    return (
                        <ClickableButton
                            key={usdt}
                            disabled={presetsDisabled || isSending}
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
