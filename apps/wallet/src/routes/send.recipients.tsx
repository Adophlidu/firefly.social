import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router';
import { lazy, Suspense, useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { FlowStepper } from '#/components/FlowStepper.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { buildSendFlowSteps } from '#/components/Send/SendFlowSteps.js';
import {
    type FormValues,
    RoutePath,
    useSendStepSearch,
    useSendToken,
} from '#/components/SendTransactionModal/types.js';
import { sendChainName } from '#/helpers/send/sendChainName.js';

const SearchRecipientView = lazy(() =>
    import('#/components/SendTransactionModal/SearchRecipientView.js').then((m) => ({
        default: m.SearchRecipientView,
    })),
);

/**
 * "Select Recipient" of the Send wizard. The NavigationBar and FlowStepper are
 * rendered here rather than inside the lazy view, so loading the view's chunk
 * swaps only the content below the flow steps instead of the whole page.
 */
function SelectRecipientPage() {
    const navigate = useNavigate();
    const sendSearch = useSendStepSearch();
    const { control } = useFormContext<FormValues>();
    const token = useWatch({ control, name: 'token' });
    const to = useWatch({ control, name: 'to' });
    const { token: pickedToken } = useSendToken();

    const steps = useMemo(
        () =>
            buildSendFlowSteps({
                token: pickedToken,
                chainId: pickedToken?.chainId,
                chainName: pickedToken ? sendChainName(pickedToken.chainId) : undefined,
            }),
        [pickedToken],
    );
    // Back returns one wizard step: the form while re-editing its recipient,
    // the network picker when the recipient is being chosen for the first time.
    const backTo = to ? RoutePath.Amount : RoutePath.SelectNetwork;

    if (!token) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }

    return (
        <div className="flex h-svh w-full flex-col">
            <NavigationBar onBack={() => navigate({ to: backTo, search: sendSearch, replace: true })}>
                <Trans>Select Recipient</Trans>
            </NavigationBar>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-hidden px-4 pb-2 pt-3">
                <FlowStepper
                    steps={steps}
                    currentIndex={2}
                    className="shrink-0"
                    onStepClick={(index) =>
                        navigate({
                            to: index === 0 ? RoutePath.SelectToken : RoutePath.SelectNetwork,
                            search: sendSearch,
                        })
                    }
                />
                <Suspense
                    fallback={
                        <div className="flex min-h-0 w-full flex-1 items-center justify-center">
                            <LoadingIcon />
                        </div>
                    }
                >
                    <SearchRecipientView />
                </Suspense>
            </div>
        </div>
    );
}

export const Route = createFileRoute('/send/recipients')({
    component: SelectRecipientPage,
    validateSearch: z.object({
        keyword: z.string().optional(),
        account: z.enum(['tokens', 'predictions', 'perps']).optional(),
    }),
});
