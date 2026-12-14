import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, Navigate, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router';
import { lazy, Suspense, useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { z } from 'zod/v3';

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
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const sendSearch = useSendStepSearch();
    const { control } = useFormContext<FormValues>();
    const token = useWatch({ control, name: 'token' });
    const { token: pickedToken } = useSendToken();

    const steps = useMemo(
        () =>
            buildSendFlowSteps({
                token: pickedToken,
                chainId: pickedToken?.chainId,
                chainName: pickedToken ? sendChainName(pickedToken.chainId, pickedToken.chain) : undefined,
            }),
        [pickedToken],
    );

    if (!token) {
        return <Navigate to={RoutePath.SelectToken} search={sendSearch} />;
    }

    return (
        <div className="flex h-svh w-full flex-col">
            {/* Back follows history — the amount step's back returns here with the
                form's `to` still set, so a target computed from it would move forward
                and trap the flow in a loop (FW-8282). Direct entry falls back to the
                previous wizard step. */}
            <NavigationBar
                onBack={() =>
                    canGoBack
                        ? router.history.back()
                        : navigate({ to: RoutePath.SelectNetwork, search: sendSearch, replace: true })
                }
            >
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
        account: z.enum(['tokens', 'predictions', 'perps', 'cards']).optional(),
    }),
});
