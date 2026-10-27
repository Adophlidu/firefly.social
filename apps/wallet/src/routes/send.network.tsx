import { Trans } from '@lingui/react/macro';
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { FlowStepper } from '#/components/FlowStepper.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import { SendNetworkList } from '#/components/Send/SendNetworkList.js';
import {
    type FormValues,
    RoutePath,
    sendSearchSchema,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { isValidRecipientAddress } from '#/helpers/send/isValidRecipientAddress.js';
import { multichainTokenKey } from '#/helpers/send/multichainTokenKeys.js';
import { useSendAccountTokens } from '#/hooks/useSendAccountTokens.js';

export const Route = createFileRoute('/send/network')({
    validateSearch: sendSearchSchema,
    component: SelectNetworkPage,
});

/**
 * "Select Network" of the Send wizard (Figma 2290:5224 / 2365:4366): the chain
 * variants of the token picked on the previous step, with the per-chain balance
 * on the tokens account. Reads the ui-v2 tokens — the `/send` layout carries
 * the scope.
 */
function SelectNetworkPage() {
    const navigate = useNavigate();
    const sendSearch = useSendStepSearch();
    const { account, draft, setToken } = useSendToken();
    const { setValue, getValues } = useFormContext<FormValues>();
    const { data, isLoading } = useSendAccountTokens(account);

    // The draft carries the symbol picked on Select Token; match its variants by
    // the grouping key so EVM and Solana variants of a symbol never mix. Rows
    // picked outside `useSendAccountTokens` (perps search results) carry their
    // variants on the draft instead.
    const variants = useMemo(
        () =>
            draft
                ? draft.variants?.length
                    ? draft.variants
                    : data.filter((token) => multichainTokenKey(token) === multichainTokenKey(draft))
                : [],
        [data, draft],
    );
    const steps = useMemo(() => buildSendFlowSteps({ token: draft }), [draft]);

    if (!draft) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }

    return (
        <>
            <NavigationBar onBack={() => navigate({ to: RoutePath.SelectToken, search: sendSearch })}>
                <Trans>Select Network</Trans>
            </NavigationBar>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                <FlowStepper
                    steps={steps}
                    currentIndex={1}
                    className="shrink-0"
                    onStepClick={() => navigate({ to: RoutePath.SelectToken, search: sendSearch })}
                />
                {isLoading ? (
                    <LoadingPanel />
                ) : (
                    <SendNetworkList
                        variants={variants}
                        showBalances={account === undefined || account === 'tokens'}
                        onSelect={(token) => {
                            setToken(token);
                            setValue('token', token);
                            setValue('amount', '', { shouldValidate: true });
                            // A recipient picked for another chain family (EVM ⇄ Solana)
                            // cannot follow the token onto this network (FW-8250).
                            if (!isValidRecipientAddress(getValues('to'), token.networkType)) {
                                setValue('to', '', { shouldValidate: true });
                                setValue('recipient', undefined);
                            }
                            navigate({ to: RoutePath.SearchRecipients, search: sendSearch });
                        }}
                    />
                )}
            </div>
        </>
    );
}
