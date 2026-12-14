import { createFileRoute, Outlet } from '@tanstack/react-router';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { CardsAccountGuard } from '#/components/Cards/CardsAccountGuard.js';
import { type FormValues, sendSearchSchema, SendTokenContext } from '#/components/SendTransactionModal/types.js';
import type { SendDraftToken } from '#/helpers/send/aggregateSendTokens.js';
import type { Token } from '#/providers/types/Transfer.js';

export const Route = createFileRoute('/send')({
    validateSearch: sendSearchSchema,
    component: SendLayout,
});

function SendLayout() {
    const { account } = Route.useSearch();
    const [token, setToken] = useState<Token | null>(null);
    const [draft, setDraft] = useState<SendDraftToken | null>(null);
    const methods = useForm<FormValues>({
        defaultValues: {
            to: '',
            amount: '',
        },
        mode: 'onChange',
    });

    return (
        <div className="ui-v2 flex h-svh w-full flex-col overflow-hidden">
            <SendTokenContext.Provider value={{ token, setToken, draft, setDraft, account }}>
                <FormProvider {...methods}>
                    {/* A Cards send needs the Cards account; the guard offers Connect until it exists. */}
                    {account === 'cards' ? (
                        <CardsAccountGuard>
                            <Outlet />
                        </CardsAccountGuard>
                    ) : (
                        <Outlet />
                    )}
                </FormProvider>
            </SendTokenContext.Provider>
        </div>
    );
}
