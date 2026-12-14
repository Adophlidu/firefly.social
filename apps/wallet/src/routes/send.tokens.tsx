import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router';
import { useEffect, useMemo, useRef } from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod/v3';

import { FlowStepper } from '#/components/FlowStepper.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import { SendTokenList } from '#/components/Send/SendTokenList.js';
import {
    type FormValues,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { aggregateSendTokens } from '#/helpers/send/aggregateSendTokens.js';
import { isValidRecipientAddress } from '#/helpers/send/isValidRecipientAddress.js';
import { sendAmountSearchParam } from '#/helpers/send/sendAmountSearchParam.js';
import { useSendAccountTokens } from '#/hooks/useSendAccountTokens.js';

const sendTokensSearchSchema = z.object({
    chain: z.coerce.number().optional(),
    token: z.string().optional(),
    to: z.string().optional(),
    amount: sendAmountSearchParam,
    account: z.enum(['tokens', 'predictions', 'perps', 'cards']).optional(),
});

export const Route = createFileRoute('/send/tokens')({
    validateSearch: sendTokensSearchSchema,
    component: SelectTokenPage,
});

/**
 * "Select Token" of the Send wizard (Figma 2290:5048 / 2365:4274): one row per
 * asset with the flow's step indicator above; multichain assets move to Select
 * Network while single-chain assets select their chain directly and jump to
 * Select Recipient. Reads the ui-v2 tokens — the `/send` layout carries the
 * scope.
 */
function SelectTokenPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const router = useRouter();
    const { account, setToken, setDraft } = useSendToken();
    const sendSearch = useSendStepSearch();
    const { data, isLoading } = useSendAccountTokens(account);
    const { setValue, getValues } = useFormContext<FormValues>();

    const tokens = useMemo(() => aggregateSendTokens(data), [data]);
    const steps = useMemo(() => buildSendFlowSteps({}), []);

    // A deep link with a concrete token+chain skips the wizard straight to the form.
    const didAutoAdvance = useRef(false);
    useEffect(() => {
        if (didAutoAdvance.current || isLoading || !search.token || !data.length) return;
        const wantChain = search.chain;
        const wantToken = search.token.toLowerCase();
        const match = data.find(
            (t) => (!wantChain || t.chainId === wantChain) && String(t.id).toLowerCase() === wantToken,
        );
        if (!match) return;
        didAutoAdvance.current = true;
        setToken(match);
        setValue('token', match);
        // A deep-linked recipient of the wrong chain family is dropped, not kept
        // as an invalid address the user has to notice (FW-8250).
        setValue('to', isValidRecipientAddress(search.to, match.networkType) ? search.to! : '', {
            shouldValidate: true,
        });
        setValue('amount', search.amount ?? '', { shouldValidate: true });
        // Replace, not push: the deep-link entry still carries `token`, so going
        // back to it would remount this page and auto-advance again (FW-8282).
        router.navigate({ to: RoutePath.Amount, search: sendSearch, replace: true });
    }, [data, isLoading, router, search.amount, search.chain, search.to, search.token, sendSearch, setToken, setValue]);

    return (
        <>
            <NavigationBar onBack={() => navigate({ to: '/', replace: true })}>
                <Trans>Select Token</Trans>
            </NavigationBar>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                <FlowStepper steps={steps} currentIndex={0} className="shrink-0" />
                {isLoading ? (
                    <div className="flex w-full flex-1 items-center justify-center py-20">
                        <LoadingIcon />
                    </div>
                ) : !data.length ? (
                    <NoResultsFallback size="md" illustration={NoDataIllustration} message={<Trans>No tokens</Trans>} />
                ) : (
                    <SendTokenList
                        tokens={tokens}
                        showBalances={account === undefined || account === 'tokens'}
                        onSelect={(token) => {
                            setDraft({
                                symbol: token.symbol,
                                name: token.name,
                                logoUrl: token.logoUrl,
                                networkType: token.networkType,
                                variants: token.variants,
                            });
                            if (token.variants.length === 1) {
                                const [onlyVariant] = token.variants;
                                setToken(onlyVariant);
                                setValue('token', onlyVariant);
                                setValue('amount', '', { shouldValidate: true });
                                if (!isValidRecipientAddress(getValues('to'), onlyVariant.networkType)) {
                                    setValue('to', '', { shouldValidate: true });
                                    setValue('recipient', undefined);
                                }
                                router.navigate({ to: RoutePath.SearchRecipients, search: sendSearch });
                                return;
                            }
                            router.navigate({ to: RoutePath.SelectNetwork, search: sendSearch });
                        }}
                    />
                )}
            </div>
        </>
    );
}
