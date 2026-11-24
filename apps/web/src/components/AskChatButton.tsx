'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute } from '@dimensiondev/enums';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import type { ClientToolInvocation } from '@dimensiondev/ui/userClientTools';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openChatMiniWindow } from '#/controllers/openChatMiniWindow.js';
import { useHasChatAccess } from '#/hooks/useChatAccess.js';
import { captureChatEntryClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';

type AskChatKind =
    | 'post'
    | 'profile'
    | 'channel'
    | 'token'
    | 'wallet'
    | 'predictionEvent'
    | 'predictionTrader'
    | 'article'
    | 'perps';

interface AskChatButtonProps {
    kind: AskChatKind;
    /** Built on click, so the snapshot reflects the latest page data. */
    getTool: () => ClientToolInvocation;
    className?: string;
    buttonClassName?: string;
    /** Visible text next to the sparkle; icon-only when omitted. */
    label?: ReactNode;
}

/**
 * "Ask Firefly AI" on a detail page: a sparkle button with preset questions.
 * Picking one opens a new chat with the entity attached as a card — a preset
 * is sent right away, "Ask anything" only attaches the card (see the
 * `compose-ready` handoff in ChatEmbed and ChatMiniPanel). The chat opens in
 * the docked Firefly AI window when the page can host it, on /chat otherwise.
 */
export const AskChatButton = memo(function AskChatButton({
    kind,
    getTool,
    className,
    buttonClassName,
    label,
}: AskChatButtonProps) {
    const { t } = useLingui();
    const router = useRouter();
    const isChatEnabled = useHasChatAccess();
    const setHandoff = useChatHandoffStore.use.set();

    if (!isChatEnabled) return null;

    const presets: Record<AskChatKind, string[]> = {
        post: [t`Summarize this post`, t`Explain the context behind this post`, t`Assess the claims and risks`],
        profile: [t`Who is this?`, t`What have they been focused on lately?`, t`Show their on-chain activity`],
        channel: [
            t`What is this channel about?`,
            t`What are the recent hot topics here?`,
            t`Who are the notable members?`,
        ],
        token: [t`What is this token?`, t`What is driving its price lately?`, t`What are the risks?`],
        wallet: [t`Who owns this wallet?`, t`What has this wallet been doing on-chain lately?`, t`What does it hold?`],
        predictionEvent: [t`Explain this market`, t`What could move the odds?`, t`What is the latest news on this?`],
        predictionTrader: [
            t`Who is this trader?`,
            t`How have they been trading lately?`,
            t`What are their open positions?`,
        ],
        article: [t`Summarize this article`, t`What are the key takeaways?`, t`Assess the claims and risks`],
        perps: [
            t`Give me an overview of this market`,
            t`What do funding and open interest say?`,
            t`Are traders leaning long or short?`,
        ],
    };

    const ask = (prompt: string | undefined, preset: string) => {
        const tool = getTool();
        captureChatEntryClickEvent(tool.name, preset);
        const handoff = { tool, prompt, autoSend: !!prompt };
        // Docked beside the page where there is room for it; the full chat page otherwise.
        if (openChatMiniWindow(handoff)) return;
        setHandoff(handoff);
        router.push(PageRoute.Chat);
    };

    return (
        <MoreActionMenu
            loginRequired={false}
            className={className}
            tooltip={t`Ask Firefly AI`}
            // The shared menu trigger is labelled "More" by default.
            buttonProps={{ 'aria-label': t`Ask Firefly AI` }}
            button={
                <>
                    <FireflyAiIcon width={20} height={20} className="shrink-0" aria-label={t`Ask Firefly AI`} />
                    {label}
                </>
            }
            buttonClassName={cn('size-8 justify-center rounded-lg text-main', buttonClassName)}
        >
            <MenuGroup>
                {presets[kind].map((prompt, index) => (
                    <MenuItem key={prompt}>
                        {({ close }) => (
                            <MenuButton
                                onClick={() => {
                                    close();
                                    ask(prompt, String(index));
                                }}
                            >
                                <span className="text-left text-sm font-bold leading-5 text-main">{prompt}</span>
                            </MenuButton>
                        )}
                    </MenuItem>
                ))}
                <MenuItem>
                    {({ close }) => (
                        <MenuButton
                            onClick={() => {
                                close();
                                ask(undefined, 'custom');
                            }}
                        >
                            <span className="text-left text-sm font-bold leading-5 text-second">
                                <Trans>Ask anything…</Trans>
                            </span>
                        </MenuButton>
                    )}
                </MenuItem>
            </MenuGroup>
        </MoreActionMenu>
    );
});
