'use client';

import { PageRoute } from '@dimensiondev/enums';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { type HTMLProps, useContext } from 'react';

import { ActivityContext } from '#/components/Activity/ActivityContext.js';
import { useActivityShareUrl } from '#/components/Activity/hooks/useActivityShareUrl.js';
import { IS_ANDROID } from '#/constants/browser.js';
import { usePathname } from '#/esm/navigation.js';
import { useComeBack } from '#/hooks/useComeback.js';
import { captureActivityEvent } from '#/providers/telemetry/captureActivityEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface Props extends HTMLProps<'div'> {}

export function ActivityMobileNavigationBar({ children, className }: Props) {
    const pathname = usePathname();
    const comeback = useComeBack();
    const { name } = useContext(ActivityContext);
    const shareUrl = useActivityShareUrl(name);
    const routeChanged = useGlobalState.use.routeChanged();

    return (
        <>
            <div
                className={cn('fixed bottom-[calc(100%-44px)] left-0 z-20 h-[700px] w-full bg-primaryBottom', {
                    'dark:bg-[#181a20]': IS_ANDROID,
                })}
            />
            <div
                className={cn('sticky top-0 z-30 w-full overflow-x-hidden bg-primaryBottom pt-safe', {
                    'dark:bg-[#181a20]': IS_ANDROID,
                })}
            >
                <div
                    className={cn(
                        'grid h-[44px] w-full grid-cols-[36px_1fr_36px] items-center justify-between gap-2 bg-primaryBottom px-2.5 text-center text-lg font-bold',
                        {
                            'dark:bg-[#181a20]': IS_ANDROID,
                        },
                        className,
                    )}
                >
                    <div
                        className={cn('absolute bottom-full left-0 h-[500px] w-full bg-primaryBottom', {
                            'dark:bg-[#181a20]': IS_ANDROID,
                        })}
                    />
                    <IconButton
                        icon={ChevronLeftIcon}
                        label={t`Back`}
                        size="lg"
                        onClick={() => {
                            if (pathname !== PageRoute.Events && routeChanged) {
                                comeback();
                                return;
                            }
                            if (nativeBridgeProvider.supported) nativeBridgeProvider.request(SupportedMethod.BACK, {});
                            else comeback();
                        }}
                    />
                    <p className="w-full min-w-0 truncate">{children}</p>
                    <IconButton
                        icon={ShareIcon}
                        label={t`Share`}
                        size="lg"
                        onClick={() => {
                            captureActivityEvent(EventId.EVENT_SHARE_CLICK, {});
                            if (pathname === PageRoute.Events) {
                                nativeBridgeProvider.request(SupportedMethod.SHARE, { text: location.href });
                                return;
                            }
                            nativeBridgeProvider.request(SupportedMethod.SHARE, { text: shareUrl });
                        }}
                    />
                    <div className="absolute bottom-full h-[200px] w-full bg-primaryBottom dark:bg-[#262a34]" />
                </div>
            </div>
        </>
    );
}
