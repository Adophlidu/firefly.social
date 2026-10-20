'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo } from 'react';

import { TipsRoutePath } from '#/components/Tips/TipsModalRouter.js';
import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import { resolveNetworkProvider } from '#/helpers/resolveNetworkProvider.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TipsTokenInput = memo(function TipsTokenInput() {
    const router = useRouter();
    const { token, recipient } = useTipsStore();

    const [{ loading }, handleSelectToken] = useAsyncFn(async () => {
        if (!recipient) return;

        const networkProvider = resolveNetworkProvider(recipient.networkType);
        const account = await networkProvider.getAccount();
        if (!account) return;

        router.navigate({ to: TipsRoutePath.SELECT_TOKEN });
    }, [router, recipient]);

    return (
        <button
            type="button"
            className="flex h-16 w-full cursor-pointer items-center gap-3 rounded-2xl bg-input px-4 transition-colors hover:bg-line1 dark:bg-lightBg dark:hover:bg-bg"
            onClick={async () => {
                if (loading) return;
                await handleSelectToken();
            }}
        >
            {!token ? (
                <>
                    <span className="size-10 shrink-0 rounded-full border border-dashed border-secondaryLine" />
                    <span className="flex-1 text-left text-medium text-second">
                        <Trans>Choose a token to send</Trans>
                    </span>
                </>
            ) : (
                <>
                    <TokenIcon token={token} tokenSize={40} chainSize={16} className="shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col items-start text-left">
                        <span className="w-full truncate text-medium font-bold text-main">{token.name}</span>
                        <span className="mt-0.5 text-[13px] leading-[18px] text-second">
                            <Trans>
                                Balance:{' '}
                                {`${token.amount ? formatTokenItemAmount(token.amount) : '-'} ${token.symbol?.toUpperCase()}`}
                            </Trans>
                        </span>
                    </div>
                </>
            )}
            {loading ? (
                <LoadingIcon size={18} className="shrink-0 text-second" />
            ) : (
                <ChevronDownIcon width={18} height={18} className="shrink-0 text-second" />
            )}
        </button>
    );
});
