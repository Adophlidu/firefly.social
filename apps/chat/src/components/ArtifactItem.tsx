'use client';

import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { UploadIcon } from '@dimensiondev/icons/UploadIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuActionItem } from '@dimensiondev/ui/MenuActionItem';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { cn } from '@dimensiondev/utils/cn';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { type ComponentType, memo, useEffect, useRef, useState } from 'react';

import { artifactKindLabel } from '#/lib/artifactKindLabel.js';
import type { Artifact } from '#/lib/artifacts.js';

export type ArtifactAction = 'open' | 'download' | 'ask' | 'replace' | 'delete';

const TITLE_MAX_LENGTH = 200;

export type ArtifactView = 'grid' | 'list';

// Shared with the upload row. A finished file replaces that row in place, so the shells have to match or the library jumps.
export const artifactListItemClassName = 'group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-lightBg';
export const artifactListIconClassName =
    'flex size-10 shrink-0 items-center justify-center rounded-lg bg-lightBg text-second group-hover:bg-bg';
export const artifactGridItemClassName =
    'group flex flex-col overflow-hidden rounded-2xl border border-line bg-primaryBottom transition-shadow hover:shadow-popover';
export const artifactGridPreviewClassName =
    'relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-lightBg';
export const artifactGridFooterClassName = 'flex items-center gap-2 p-3';
export const artifactGridIconClassName =
    'flex size-9 shrink-0 items-center justify-center rounded-lg bg-lightBg text-second';
export const artifactTitleClassName = 'truncate text-medium font-bold text-main';
export const artifactMetaClassName = 'truncate text-xs text-second';

// IconButton hovers with lightBg, which is 8% white in dark mode and the same
// fill as the thumbnail, so the chip disappears. bg02 stays opaque in both themes.
const artifactAskButtonClassName = 'border border-line bg-primaryBottom text-main hover:bg-bg02 active:bg-bg02';
// Same reveal as the recent-artifact actions. Touch screens have no hover, so the button stays visible there.
const artifactAskRevealClassName = cn(
    'pointer-events-none opacity-0 transition-opacity',
    'group-hover:pointer-events-auto group-hover:opacity-100',
    'group-focus-within:pointer-events-auto group-focus-within:opacity-100',
    '[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100',
);

const KIND_ICONS: Readonly<Record<string, ComponentType<{ className?: string }>>> = {
    image: ImageIcon,
    pdf: DocumentIcon,
    spreadsheet: TableIcon,
    document: DocumentTextIcon,
    presentation: ChartBarIcon,
    html: GlobeIcon,
    text: DocumentTextIcon,
    data: CodeIcon,
};

export function ArtifactKindIcon({ kind, className }: { kind: string; className?: string }) {
    const Icon = KIND_ICONS[kind] ?? DocumentIcon;
    return <Icon className={className} />;
}

interface ArtifactItemProps {
    artifact: Artifact;
    view: ArtifactView;
    busy: boolean;
    onAction: (artifact: Artifact, action: ArtifactAction) => void;
    onRename: (artifact: Artifact, title: string) => void;
}

export const ArtifactItem = memo(function ArtifactItem({
    artifact,
    view,
    busy,
    onAction,
    onRename,
}: ArtifactItemProps) {
    const { t, i18n } = useLingui();
    const kindLabel = artifactKindLabel(artifact.kind);
    const thumbnail = artifact.thumbnail ?? null;
    const [thumbnailFailed, setThumbnailFailed] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const renameDoneRef = useRef(false);
    const updated = formatRelativeTime(artifact.updatedAt, { locale: i18n.locale });
    const open = () => {
        if (!busy) onAction(artifact, 'open');
    };

    useEffect(() => {
        if (!editing) return;
        // Closing the menu moves focus away. Focus on the next turn so the caret stays
        // in the filename.
        const timer = window.setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [editing]);

    const startRename = () => {
        renameDoneRef.current = false;
        setDraftTitle(artifact.title);
        setEditing(true);
    };

    const finishRename = (title: string | null) => {
        if (renameDoneRef.current) return;
        renameDoneRef.current = true;
        setEditing(false);
        if (title) onRename(artifact, title);
    };

    const commitDraft = () => {
        const title = draftTitle.trim();
        finishRename(title && title !== artifact.title ? title : null);
    };

    const titleInput = (
        <input
            ref={inputRef}
            type="text"
            value={draftTitle}
            maxLength={TITLE_MAX_LENGTH}
            autoComplete="off"
            spellCheck={false}
            aria-label={t`File name`}
            className="w-full min-w-0 border-b border-main bg-transparent p-0 text-medium font-bold text-main outline-none"
            onChange={(event) => setDraftTitle(event.currentTarget.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    commitDraft();
                } else if (event.key === 'Escape') {
                    event.preventDefault();
                    finishRename(null);
                }
            }}
        />
    );

    const askButton = (
        <IconButton
            icon={FireflyAiIcon}
            label={t`Ask Firefly AI`}
            shape="square"
            className={cn('absolute end-2 top-2 z-10', artifactAskRevealClassName, artifactAskButtonClassName)}
            tooltipProps={{ appendTo: () => document.body }}
            onClick={() => onAction(artifact, 'ask')}
        />
    );

    const menu = (
        <MoreActionMenu
            tooltip={t`More`}
            buttonClassName="size-8 justify-center rounded-lg text-second hover:bg-bg"
            button={<MoreIcon className="size-5" />}
        >
            <MenuGroup className="min-w-44">
                {view === 'list' ? (
                    <MenuActionItem
                        icon={<FireflyAiIcon className="size-4" />}
                        onSelect={() => onAction(artifact, 'ask')}
                    >
                        <Trans>Ask Firefly AI</Trans>
                    </MenuActionItem>
                ) : null}
                <MenuActionItem
                    icon={<DownloadIcon className="size-4" />}
                    onSelect={() => onAction(artifact, 'download')}
                >
                    <Trans>Download</Trans>
                </MenuActionItem>
                <MenuActionItem icon={<EditIcon className="size-4" />} onSelect={startRename}>
                    <Trans>Rename</Trans>
                </MenuActionItem>
                <MenuActionItem icon={<UploadIcon className="size-4" />} onSelect={() => onAction(artifact, 'replace')}>
                    <Trans>Upload new version</Trans>
                </MenuActionItem>
                <MenuActionItem
                    danger
                    icon={<DeleteIcon className="size-4" />}
                    onSelect={() => onAction(artifact, 'delete')}
                >
                    <Trans>Delete</Trans>
                </MenuActionItem>
            </MenuGroup>
        </MoreActionMenu>
    );

    const openButtonProps = {
        type: 'button' as const,
        onClick: open,
        'aria-busy': busy,
        'aria-label': t`Open ${artifact.title}`,
    };

    const fileMeta = (
        <span className={artifactMetaClassName}>
            {kindLabel} · {formatFileSize(artifact.sizeBytes)}
        </span>
    );

    const thumbnailImage =
        thumbnail && !thumbnailFailed ? (
            // An inline data URL from the agent; next/image has nothing to optimize.
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={thumbnail}
                alt=""
                loading="lazy"
                className="size-full object-cover"
                onError={() => setThumbnailFailed(true)}
            />
        ) : null;

    if (view === 'list') {
        const listThumbnail = thumbnailImage ? (
            <span className="size-full overflow-hidden rounded-lg">{thumbnailImage}</span>
        ) : (
            <ArtifactKindIcon kind={artifact.kind} className="size-5" />
        );
        return (
            <li className={artifactListItemClassName}>
                {editing ? (
                    <>
                        <span className={artifactListIconClassName}>
                            {busy ? <LoadingIcon size="sm" /> : listThumbnail}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                            {titleInput}
                            {fileMeta}
                        </span>
                        <span className="shrink-0 text-xs text-second max-sm:hidden">{updated}</span>
                    </>
                ) : (
                    <button {...openButtonProps} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className={artifactListIconClassName}>
                            {busy ? <LoadingIcon size="sm" /> : listThumbnail}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                            <span className={artifactTitleClassName}>{artifact.title}</span>
                            {fileMeta}
                        </span>
                        <span className="shrink-0 text-xs text-second max-sm:hidden">{updated}</span>
                    </button>
                )}
                {menu}
            </li>
        );
    }

    const preview = (
        <>
            {thumbnailImage ?? <ArtifactKindIcon kind={artifact.kind} className="size-10 text-second" />}
            {busy ? (
                <span className="absolute inset-0 flex items-center justify-center bg-primaryBottom/60">
                    <LoadingIcon size="md" className="text-main" />
                </span>
            ) : null}
        </>
    );
    return (
        <li className={cn(artifactGridItemClassName, 'relative')}>
            {editing ? (
                <div className={artifactGridPreviewClassName}>{preview}</div>
            ) : (
                <button {...openButtonProps} className={artifactGridPreviewClassName}>
                    {preview}
                </button>
            )}
            {askButton}
            <div className={artifactGridFooterClassName}>
                <span className={artifactGridIconClassName}>
                    <ArtifactKindIcon kind={artifact.kind} className="size-5" />
                </span>
                {editing ? (
                    <span className="flex min-w-0 flex-1 flex-col text-left">
                        {titleInput}
                        <span className={artifactMetaClassName}>
                            <Trans>Updated {updated}</Trans>
                        </span>
                    </span>
                ) : (
                    <button {...openButtonProps} className="flex min-w-0 flex-1 flex-col text-left">
                        <span className={artifactTitleClassName}>{artifact.title}</span>
                        <span className={artifactMetaClassName}>
                            <Trans>Updated {updated}</Trans>
                        </span>
                    </button>
                )}
                {menu}
            </div>
        </li>
    );
});
