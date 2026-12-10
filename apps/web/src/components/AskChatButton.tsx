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
import { type AskChatKind, getAskChatPresets } from '#/helpers/getAskChatPresets.js';
import { useHasChatAccess } from '#/hooks/useChatAccess.js';
import { useChatPageContext } from '#/hooks/useChatPageContext.js';
import { captureChatEntryClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useChatHandoffStore } from '#/store/useChatHandoffStore.js';

interface AskChatButtonProps {
    kind: AskChatKind;
    /** Built on click, so the snapshot reflects the latest page data. */
    getTool: () => ClientToolInvocation;
    className?: string;
    buttonClassName?: string;
    /** Visible text next to the sparkle; icon-only when omitted. */
    label?: ReactNode;
    /** `sm` matches an `IconButton` of size sm (28px box, 16px glyph, hover fill), for toolbars. */
    size?: 'sm' | 'md';
    /**
     * The entity is the page's primary one (not a feed row or a quote): offer it as the docked
     * Firefly AI window's starter prompts while the button is mounted.
     */
    pageContext?: boolean;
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
    size = 'md',
    pageContext = false,
}: AskChatButtonProps) {
    const { t } = useLingui();
    const router = useRouter();
    const isChatEnabled = useHasChatAccess();
    const setHandoff = useChatHandoffStore.use.set();
    useChatPageContext(pageContext ? { kind, getTool } : null);

    if (!isChatEnabled) return null;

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
                    <FireflyAiIcon
                        width={size === 'sm' ? 16 : 24}
                        height={size === 'sm' ? 16 : 24}
                        className="shrink-0"
                        aria-label={t`Ask Firefly AI`}
                    />
                    {label}
                </>
            }
            buttonClassName={cn(
                'justify-center text-main',
                size === 'sm'
                    ? 'size-7 rounded-md transition-colors hover:bg-lightBg active:bg-lightBg'
                    : 'size-9 rounded-lg',
                buttonClassName,
            )}
        >
            <MenuGroup>
                {getAskChatPresets(kind).map((prompt, index) => (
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
