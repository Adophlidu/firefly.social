'use client';

import { HoverCardShell } from '@dimensiondev/ui/hover-card/HoverCardParts';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MiniAppIcon } from '@dimensiondev/ui/post-links/MiniAppIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo, useMemo, useState } from 'react';

import { getMiniAppInfo, type MiniAppEntry, usePostMiniApps } from '#/components/Frame/hooks/usePostMiniApps.js';
import { useOpenMiniApp } from '#/components/Frame/V2/Card.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { isFrameV2 } from '#/helpers/frame.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { useExpandedMiniAppStore } from '#/store/useExpandedMiniAppStore.js';
import type { FrameV2 } from '#/types/frame.js';

const BUTTON_CLASS =
    'inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 hover:bg-link/[0.2] disabled:opacity-60';

/** Tippy skin for Mini App cards: transparent box so HoverCardShell supplies the surface. */
const HOVER_CARD_TOOLTIP = { className: 'tippy-card', arrow: false as const };

type MiniAppInfo = ReturnType<typeof getMiniAppInfo>;

/** Hover card for a Mini App: its embed image, name and hostname. */
const MiniAppPreview = memo(function MiniAppPreview({ app }: { app: MiniAppInfo }) {
    const [failed, setFailed] = useState(false);

    return (
        <HoverCardShell className="w-60 gap-1.5 p-2">
            {app.previewUrl && !failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    className="w-full rounded-md object-cover"
                    style={{ aspectRatio: app.previewAspectRatio }}
                    src={app.previewUrl}
                    alt={app.name}
                    onError={() => setFailed(true)}
                />
            ) : null}
            <span className="flex min-w-0 items-center gap-1.5 leading-5">
                <MiniAppIcon app={app} className="size-4 rounded" />
                <span className="truncate font-bold">{app.name}</span>
            </span>
            <span className="truncate leading-4 opacity-60">{app.hostname}</span>
        </HoverCardShell>
    );
});

interface MiniAppProps {
    post: Post;
    disabled?: boolean;
}

const MiniAppLaunchButton = memo(function MiniAppLaunchButton({
    entry,
    post,
    disabled,
}: MiniAppProps & { entry: MiniAppEntry }) {
    const { t } = useLingui();
    const onOpen = useOpenMiniApp(post, entry.frame as FrameV2);
    const app = useMemo(() => getMiniAppInfo(entry), [entry]);

    return (
        <Tooltip
            placement="top"
            disabled={disabled}
            content={<MiniAppPreview app={app} />}
            {...HOVER_CARD_TOOLTIP}
        >
            <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                disabled={disabled}
                className={BUTTON_CLASS}
                aria-label={t`Open ${app.name}`}
                data-prevent-progress="true"
                onClick={onOpen}
            >
                <MiniAppIcon app={app} className="size-[18px] rounded-[5px]" />
            </motion.button>
        </Tooltip>
    );
});

interface MenuRowProps {
    entry: MiniAppEntry;
    post: Post;
    close: () => void;
}

function MiniAppMenuRow({ entry, onSelect }: { entry: MiniAppEntry; onSelect: () => void }) {
    const app = useMemo(() => getMiniAppInfo(entry), [entry]);
    return (
        <Tooltip placement="left" content={<MiniAppPreview app={app} />} {...HOVER_CARD_TOOLTIP}>
            <div>
                <MenuItem>
                    <MenuListItem
                        icon={<MiniAppIcon app={app} className="size-4 rounded" />}
                        title={app.name}
                        description={app.hostname}
                        onClick={onSelect}
                    />
                </MenuItem>
            </div>
        </Tooltip>
    );
}

const MiniAppV2MenuRow = memo(function MiniAppV2MenuRow({ entry, post, close }: MenuRowProps) {
    const onOpen = useOpenMiniApp(post, entry.frame as FrameV2);
    return (
        <MiniAppMenuRow
            entry={entry}
            onSelect={() => {
                close();
                onOpen();
            }}
        />
    );
});

/** V1 frames have no viewer modal; they open as the full card in the post body. */
const MiniAppV1MenuRow = memo(function MiniAppV1MenuRow({ entry, post, close }: MenuRowProps) {
    const expand = useExpandedMiniAppStore((state) => state.expand);
    return (
        <MiniAppMenuRow
            entry={entry}
            onSelect={() => {
                close();
                expand(post.source, post.postId);
            }}
        />
    );
});

const MiniAppMenu = memo(function MiniAppMenu({ apps, post, disabled }: MiniAppProps & { apps: MiniAppEntry[] }) {
    const { t } = useLingui();
    const icons = useMemo(() => apps.slice(0, 2).map(getMiniAppInfo), [apps]);

    return (
        <MoreActionMenu
            source={post.source}
            loginRequired={false}
            disabled={disabled}
            buttonClassName="!text-second"
            buttonProps={{ 'aria-label': t`Mini Apps` }}
            tooltip={apps.length > 1 ? <Trans>Mini Apps</Trans> : <MiniAppPreview app={icons[0]} />}
            tooltipProps={apps.length > 1 ? { disabled } : { disabled, ...HOVER_CARD_TOOLTIP }}
            button={
                <motion.div whileTap={{ scale: 0.9 }} className={BUTTON_CLASS}>
                    {icons.map((app, index) => (
                        <MiniAppIcon
                            key={`${app.name}-${index}`}
                            app={app}
                            className={cn('size-4 rounded', { '-ml-1.5 ring-2 ring-primaryBottom': index > 0 })}
                        />
                    ))}
                </motion.div>
            }
        >
            {({ close }) => (
                <MenuGroup dense>
                    {apps.map((entry) =>
                        isFrameV2(entry.frame) ? (
                            <MiniAppV2MenuRow key={entry.url} entry={entry} post={post} close={close} />
                        ) : (
                            <MiniAppV1MenuRow key={entry.url} entry={entry} post={post} close={close} />
                        ),
                    )}
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});

/**
 * Action-bar entry for a feed post's Mini Apps, so they take no vertical space in the body.
 * A single V2 Mini App opens straight into the viewer; otherwise a menu lists them.
 */
export const MiniApp = memo<MiniAppProps>(function MiniApp({ post, disabled }) {
    const apps = usePostMiniApps(post);

    if (!apps.length) return null;
    if (apps.length === 1 && isFrameV2(apps[0].frame)) {
        return <MiniAppLaunchButton entry={apps[0]} post={post} disabled={disabled} />;
    }
    return <MiniAppMenu apps={apps} post={post} disabled={disabled} />;
});
