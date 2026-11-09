'use client';

import { LogOutIcon } from '@dimensiondev/icons/LogOutIcon';
import { FireflyMonochromeLogo } from '@dimensiondev/ui/FireflyMonochromeLogo';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface ChatIncognitoShellProps {
    onExit: () => void;
    children: ReactNode;
}

/**
 * The incognito page: a bar in place of the blank chat's header, at the same height so the
 * composer stays put. Opaque because the host lifts this transparent frame over its sidebar.
 */
export const ChatIncognitoShell = memo(function ChatIncognitoShell({ onExit, children }: ChatIncognitoShellProps) {
    const { t } = useLingui();

    return (
        <div className="flex h-dvh w-full flex-col bg-primaryBottom text-main">
            <div className="flex h-[66px] shrink-0 items-center justify-between px-4 md:px-6">
                <div className="flex items-center gap-2 text-medium font-bold leading-[22px]">
                    <FireflyMonochromeLogo width={20} height={20} aria-hidden />
                    <Trans>Incognito</Trans>
                </div>
                <IconButton icon={LogOutIcon} label={t`Exit incognito`} className="text-main" onClick={onExit} />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
        </div>
    );
});
