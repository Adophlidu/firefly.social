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
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuActionItem } from '@dimensiondev/ui/MenuActionItem';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { type ComponentType, memo, useEffect, useState } from 'react';

import { type Artifact, getArtifactSignedUrl } from '#/lib/artifacts.js';

export type ArtifactAction = 'open' | 'download' | 'ask' | 'rename' | 'delete';

export type ArtifactView = 'grid' | 'list';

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

function useKindLabel(kind: string): string {
    const { t } = useLingui();
    switch (kind) {
        case 'image':
            return t`Image`;
        case 'pdf':
            return t`PDF`;
        case 'spreadsheet':
            return t`Spreadsheet`;
        case 'document':
            return t`Document`;
        case 'presentation':
            return t`Presentation`;
        case 'html':
            return t`Web page`;
        case 'text':
            return t`Text`;
        case 'data':
            return t`Data`;
        default:
            return t`File`;
    }
}

/** A signed URL for image thumbnails; other kinds show their icon. */
function useThumbnailUrl(artifact: Artifact, enabled: boolean): string | null {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!enabled || artifact.kind !== 'image') return;
        let cancelled = false;
        void getArtifactSignedUrl(artifact)
            .then((next) => {
                if (!cancelled) setUrl(next);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [artifact, enabled]);
    return enabled ? url : null;
}

interface ArtifactItemProps {
    artifact: Artifact;
    view: ArtifactView;
    busy: boolean;
    onAction: (artifact: Artifact, action: ArtifactAction) => void;
}

export const ArtifactItem = memo(function ArtifactItem({ artifact, view, busy, onAction }: ArtifactItemProps) {
    const { t, i18n } = useLingui();
    const kindLabel = useKindLabel(artifact.kind);
    const thumbnail = useThumbnailUrl(artifact, view === 'grid');
    const [thumbnailFailed, setThumbnailFailed] = useState(false);
    const KindIcon = KIND_ICONS[artifact.kind] ?? DocumentIcon;
    const updated = formatRelativeTime(artifact.updatedAt, { locale: i18n.locale });
    const open = () => {
        if (!busy) onAction(artifact, 'open');
    };

    const menu = (
        <MoreActionMenu
            tooltip={t`More`}
            buttonClassName="size-8 justify-center rounded-lg text-second hover:bg-bg"
            button={<MoreIcon className="size-5" />}
        >
            <MenuGroup className="min-w-44">
                <MenuActionItem
                    icon={<DownloadIcon className="size-4" />}
                    onSelect={() => onAction(artifact, 'download')}
                >
                    <Trans>Download</Trans>
                </MenuActionItem>
                <MenuActionItem icon={<FireflyAiIcon className="size-4" />} onSelect={() => onAction(artifact, 'ask')}>
                    <Trans>Ask Firefly AI</Trans>
                </MenuActionItem>
                <MenuActionItem icon={<EditIcon className="size-4" />} onSelect={() => onAction(artifact, 'rename')}>
                    <Trans>Rename</Trans>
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

    if (view === 'list') {
        return (
            <li className="group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-lightBg">
                <button {...openButtonProps} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lightBg text-second group-hover:bg-bg">
                        {busy ? <LoadingIcon size="sm" /> : <KindIcon className="size-5" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-medium font-bold text-main">{artifact.title}</span>
                        <span className="truncate text-xs text-second">
                            {kindLabel} · {formatFileSize(artifact.sizeBytes)}
                        </span>
                    </span>
                    <span className="shrink-0 text-xs text-second max-sm:hidden">{updated}</span>
                </button>
                {menu}
            </li>
        );
    }

    return (
        <li className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-primaryBottom transition-shadow hover:shadow-popover">
            <button
                {...openButtonProps}
                className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-lightBg"
            >
                {thumbnail && !thumbnailFailed ? (
                    // A signed Blob URL, short-lived and outside next/image's allowed hosts.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={thumbnail}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                        onError={() => setThumbnailFailed(true)}
                    />
                ) : (
                    <KindIcon className="size-10 text-second" />
                )}
                {busy ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-primaryBottom/60">
                        <LoadingIcon size="md" className="text-main" />
                    </span>
                ) : null}
            </button>
            <div className="flex items-center gap-2 p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-lightBg text-second">
                    <KindIcon className="size-5" />
                </span>
                <button {...openButtonProps} className="flex min-w-0 flex-1 flex-col text-left">
                    <span className="truncate text-medium font-bold text-main">{artifact.title}</span>
                    <span className="truncate text-xs text-second">
                        <Trans>Updated {updated}</Trans>
                    </span>
                </button>
                {menu}
            </div>
        </li>
    );
});
