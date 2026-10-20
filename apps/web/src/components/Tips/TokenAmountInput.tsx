import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, useCallback } from 'react';

import { NUMERIC_INPUT_REGEXP_PATTERN } from '#/constants/regexp.js';
import { useTipsStore } from '#/store/useTipsStore.js';

const usdtValueConfigs = [{ usdt: 1 }, { usdt: 5 }, { usdt: 10 }, { usdt: 50 }];

export const TokenAmountInput = memo(function TokenAmountInput() {
    const isMedium = useIsMedium();
    const { token, amount, selectedUsdtValue, latestCustomAmount, update } = useTipsStore();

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

    return (
        <div>
            <div className="grid grid-cols-4 gap-2">
                {usdtValueConfigs.map((config) => {
                    const selected = !presetsDisabled && !amount && selectedUsdtValue === config.usdt;
                    return (
                        <ClickableButton
                            key={config.usdt}
                            disabled={presetsDisabled}
                            className={cn(
                                'h-10 rounded-full border text-medium font-semibold transition-colors',
                                selected
                                    ? 'border-main bg-main text-primaryBottom'
                                    : 'border-secondaryLine text-main hover:border-main',
                            )}
                            onClick={() => {
                                update({ selectedUsdtValue: config.usdt, amount: '' });
                            }}
                        >
                            ${config.usdt}
                        </ClickableButton>
                    );
                })}
            </div>
            <label
                className={cn(
                    'mt-2 flex h-12 cursor-text items-center gap-2 rounded-2xl border bg-input px-4 transition-colors focus-within:border-highlight dark:bg-lightBg',
                    amount ? 'border-main' : 'border-transparent',
                )}
            >
                <input
                    className="min-w-0 flex-1 border-none bg-transparent p-0 text-medium font-medium text-main outline-none placeholder:font-normal placeholder:text-second focus:outline-none focus:ring-0"
                    placeholder={isMedium ? t`Custom token amount` : t`Custom amount`}
                    value={amount}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck="false"
                    inputMode="decimal"
                    pattern={NUMERIC_INPUT_REGEXP_PATTERN}
                    onChange={handleAmountChange}
                    onFocus={handleInputFocus}
                />
                {token?.symbol ? (
                    <span className="shrink-0 text-sm font-medium uppercase text-second">{token.symbol}</span>
                ) : null}
            </label>
        </div>
    );
});
