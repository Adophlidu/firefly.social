import { HistoryIcon } from '@dimensiondev/icons/HistoryIcon';
import { QuestionCircleIcon } from '@dimensiondev/icons/QuestionCircleIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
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
                className={cn(
                    'flex transform-gpu flex-col overflow-hidden rounded-xl bg-lightBottom transition-all dark:bg-darkBottom',
                    location.pathname === '/requirement-rules'
                        ? 'min-h-[400px] min-w-[400px]'
                        : 'min-h-[620px] min-w-[600px]',
                )}
            >
                <ModalTitle
                    title={title}
                    enableClose={isMain || isFinalView}
                    enableBack
                    onClose={closeRedPacketModal}
                    onBack={() => router.history.back()}
                    actions={
                        isMain ? (
                            <IconButton
                                icon={HistoryIcon}
                                label={t`History`}
                                size="lg"
                                className="text-main"
                                onClick={() => router.history.push('/history')}
                            />
                        ) : isRequirements ? (
                            <IconButton
                                icon={QuestionCircleIcon}
                                label={t`More Details`}
                                size="lg"
                                className="text-main"
                                onClick={() => router.history.push('/requirement-rules')}
                            />
                        ) : null
                    }
                />
                <Outlet />
            </div>
        </RedPacketProvider>
    );
}
