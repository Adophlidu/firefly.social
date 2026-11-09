'use client';

import { LogOutIcon } from '@dimensiondev/icons/LogOutIcon';
import { FireflyMonochromeLogo } from '@dimensiondev/ui/FireflyMonochromeLogo';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface ChatIncognitoFrameProps {
    onExit: () => void;
    children: ReactNode;
}

/** The inverted frame around an incognito chat. ChatSession's `--chat-blank-shift` assumes its bar and margin. */
export const ChatIncognitoFrame = memo(function ChatIncognitoFrame({ onExit, children }: ChatIncognitoFrameProps) {
    const { t } = useLingui();

    return (
        <div className="flex h-dvh w-full flex-col bg-main text-primaryBottom">
            <div className="flex h-11 shrink-0 items-center justify-between pl-4 pr-2.5">
                <div className="flex items-center gap-2 text-medium font-bold leading-[22px]">
                    <FireflyMonochromeLogo width={20} height={20} aria-hidden />
                    <Trans>Incognito</Trans>
                </div>
                <IconButton
                    icon={LogOutIcon}
                    label={t`Exit incognito`}
                    className="text-primaryBottom hover:bg-primaryBottom/10"
                    onClick={onExit}
                />
            </div>
            <div className="mx-1.5 mb-1.5 min-h-0 flex-1 overflow-hidden rounded-xl bg-primaryBottom text-main">
                {children}
            </div>
        </div>
    );
});
