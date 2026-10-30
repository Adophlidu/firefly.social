'use client';

import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ChatReadOnlyTip } from '@dimensiondev/ui/ChatReadOnlyTip';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NotFound, type NotFoundLinkProps } from '@dimensiondev/ui/NotFound';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import type { MessageStreamEvent } from 'eve/client';
import { useEveAgent } from 'eve/react';
import NextLink from 'next/link.js';
import { type ReactNode, useEffect, useState } from 'react';

import { MessageList } from '#/components/MessageList.js';
import { EVE_HOST } from '#/constants.js';
import { type ChatShare, getShare, ShareNotFoundError } from '#/lib/api.js';
import { createChatReducer } from '#/lib/chatReducer.js';
import { isEmbedded } from '#/lib/iframeBridge.js';

// next/link has no `exports` map entry for this subpath, so nodenext-style
// resolution needs the explicit `.js` — which then resolves to the CJS
// interop shape, not the plain default export. Same pattern as ChatPage.
const Link = NextLink as unknown as typeof NextLink.default;

const chatReducer = createChatReducer();

interface SharePageProps {
    shareId: string;
}

type ShareLoadState =
    | { status: 'loading' }
    | { status: 'ready'; share: ChatShare }
    | { status: 'missing' }
    | { status: 'error' };

/**
 * Navigates the HOST document to `/chat`, not the iframe. An in-frame `/`
 * would leave the address bar on `/chat/share/…` and keep ChatAccessGate's
 * public-share bypass open around a full chat session. A plain `<a href>`
 * is rejected by `@next/next/no-html-link-for-pages`, so the embedded path
 * assigns `window.top` instead.
 */
function HostChatLink({ href, className, children }: NotFoundLinkProps) {
    if (isEmbedded()) {
        return (
            <button
                type="button"
                className={className}
                onClick={() => {
                    window.top?.location.assign('/chat');
                }}
            >
                {children}
            </button>
        );
    }
    return (
        <Link href={href} className={className}>
            {children}
        </Link>
    );
}

/**
 * Public snapshot of a shared thread. Events come from GET /api/shares/:id
 * (no auth); `useEveAgent` mounts with `resume: false` so nothing reconnects
 * and the viewer cannot reply — see firefly_agent's doc/api.md.
 */
export function SharePage({ shareId }: SharePageProps) {
    const [state, setState] = useState<ShareLoadState>({ status: 'loading' });

    useEffect(() => {
        let cancelled = false;
        setState({ status: 'loading' });
        getShare(shareId)
            .then((share) => {
                if (cancelled) return;
                setState({ status: 'ready', share });
            })
            .catch((error: unknown) => {
                if (cancelled) return;
                setState({ status: error instanceof ShareNotFoundError ? 'missing' : 'error' });
            });
        return () => {
            cancelled = true;
        };
    }, [shareId]);

    let body: ReactNode;
    if (state.status === 'missing') {
        body = (
            <div className="flex size-full flex-col">
                <NotFound
                    text={t`Shared conversation not found.`}
                    search={{ text: t`Start a new chat`, href: '/' }}
                    LinkComponent={HostChatLink}
                />
            </div>
        );
    } else if (state.status === 'error') {
        body = (
            <div className="flex size-full flex-col">
                <NotFound text={t`Could not load this shared conversation.`} LinkComponent={HostChatLink} />
            </div>
        );
    } else if (state.status === 'ready') {
        body = (
            <ShareSession key={state.share.share.shareId} title={state.share.share.title} events={state.share.events} />
        );
    } else {
        body = (
            <div className="flex size-full items-center justify-center">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    return <div className="chat-shell relative h-dvh w-full bg-primaryBottom">{body}</div>;
}

function ShareSession({ title, events }: { title: string | null; events: readonly MessageStreamEvent[] }) {
    const agent = useEveAgent({
        host: EVE_HOST,
        headers: async () => ({}),
        reducer: chatReducer,
        initialEvents: events,
        resume: false,
    });

    return (
        <div className="flex size-full min-h-0 flex-col overflow-hidden">
            {title ? (
                <div className="flex items-center justify-center p-4 md:px-6">
                    <h1 className="min-w-0 truncate text-center text-medium font-bold leading-[22px] text-main">
                        {title}
                    </h1>
                </div>
            ) : (
                <div className="h-4" />
            )}
            <MessageList
                messages={agent.data.messages}
                events={agent.events}
                status={agent.status}
                onRespond={() => {}}
                onReload={() => {}}
                readOnly
                hideActivityChrome
                showTodayTimeSeparators
                className="min-h-0 flex-1 px-4 pb-4 md:px-6"
            />
            <div className="flex w-full flex-col items-center px-4 pb-4 md:px-6">
                <p className="mb-2 max-w-2xl text-center text-caption text-second">
                    <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
                </p>
                <ChatReadOnlyTip className="mt-1" icon={<ShareIcon width={16} height={16} className="text-second" />}>
                    <Trans>This is a shared copy. You can view it, but you can’t reply.</Trans>
                </ChatReadOnlyTip>
            </div>
        </div>
    );
}
