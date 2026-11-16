'use client';

import { PageRoute } from '@dimensiondev/enums';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { usePathname } from '#/esm/navigation.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

export function SettingsHeader() {
    const { updateSidebarOpen } = useNavigatorState();
    const pathname = usePathname();

    if (pathname !== PageRoute.Settings) return null;
    return (
        <header className="hidden w-full items-center gap-4 px-6 py-3 text-main max-md:flex">
            <IconButton
                icon={MenuIcon}
                label={t`Menu`}
                size="lg"
                onClick={() => {
                    updateSidebarOpen(true);
                }}
            />
            <h1 className="flex h-10 flex-1 items-center justify-center">
                <span className="text-[18px] font-bold leading-6">
                    <Trans>Settings</Trans>
                </span>
            </h1>
            <div className="size-9 shrink-0" />
        </header>
    );
}
