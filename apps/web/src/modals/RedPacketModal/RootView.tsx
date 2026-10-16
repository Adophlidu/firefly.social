import { HistoryIcon } from '@dimensiondev/icons/HistoryIcon';
import { QuestionCircleIcon } from '@dimensiondev/icons/QuestionCircleIcon';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { Outlet, useLocation, useRouter, useRouterState } from '@tanstack/react-router';

import { closeRedPacketModal } from '#/controllers/openRedPacketModal.js';
import { RedPacketProvider } from '#/modals/RedPacketModal/RedPacketContext.js';

export function RootView() {
    const router = useRouter();
    const { matches, location } = useRouterState();

    const isMain = location.pathname === '/main';
    const isFinalView = !!useLocation().search._FINAL_VIEW_;
    const isRequirements = location.pathname === '/requirements';

    const contextTitle = [...matches].find((x) => x.context.title)?.context.title;

    const title = contextTitle ?? <Trans>Lucky Drop</Trans>;

    return (
        <RedPacketProvider>
            <div
                className={classNames(
                    'flex transform-gpu flex-col overflow-hidden rounded-xl bg-primaryBottom transition-all',
                    location.pathname === '/requirement-rules'
                        ? 'min-h-[400px] min-w-[400px]'
                        : 'min-h-[620px] min-w-[600px]',
                )}
            >
                <div className="flex items-center justify-center gap-2 rounded-t-xl p-4">
                    {isMain || isFinalView ? (
                        <CloseButton
                            className="!p-0"
                            onClick={() => {
                                closeRedPacketModal();
                            }}
                        />
                    ) : (
                        <BackButton
                            onClick={() => {
                                router.history.back();
                            }}
                        />
                    )}

                    <div className="shrink grow basis-0 text-center text-lg font-bold leading-snug text-main">
                        {title}
                    </div>
                    <div className="relative size-6">
                        {isMain ? (
                            <HistoryIcon
                                width={24}
                                height={24}
                                className="cursor-pointer"
                                onClick={() => router.history.push('/history')}
                            />
                        ) : isRequirements ? (
                            <QuestionCircleIcon
                                className="size-6 cursor-pointer"
                                onClick={() => router.history.push('/requirement-rules')}
                            />
                        ) : null}
                    </div>
                </div>
                <Outlet />
            </div>
        </RedPacketProvider>
    );
}
