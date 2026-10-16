'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { BanknoteIcon } from '@dimensiondev/icons/BanknoteIcon';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { ClipboardIcon } from '@dimensiondev/icons/ClipboardIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { FireIcon } from '@dimensiondev/icons/FireIcon';
import { GiftIcon } from '@dimensiondev/icons/GiftIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { ThumbDownIcon } from '@dimensiondev/icons/ThumbDownIcon';
import { ThumbUpIcon } from '@dimensiondev/icons/ThumbUpIcon';
import { TrophyIcon } from '@dimensiondev/icons/TrophyIcon';
import { UnlockIcon } from '@dimensiondev/icons/UnlockIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { UsersIcon } from '@dimensiondev/icons/UsersIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type { SnapAccentColor, SnapIconProps } from '@dimensiondev/workers-snap';
import type { ComponentType } from 'react';

import { ACCENT_TEXT_MAP, useSnapContext } from '#/post-links/snap/SnapContext.js';

function iconTextClass(color: SnapIconProps['color'], themeAccent: SnapAccentColor): string {
    if (!color) return 'text-secondary';
    if (color === 'inherit') return 'text-inherit';
    if (color === 'accent') return ACCENT_TEXT_MAP[themeAccent];
    return ACCENT_TEXT_MAP[color];
}

const SIZE_PX: Record<NonNullable<SnapIconProps['size']>, number> = { sm: 16, md: 24 };

type SvgIcon = ComponentType<{ width?: number; height?: number }>;

// Curated icon name → Firefly icon component. Resolved once at module load.
// The Farcaster snap icon set will be resolved by the client in native apps;
// on web we render a matching Firefly icon as a graceful fallback.
const ICON_MAP: Record<string, SvgIcon> = {
    'thumbs-up': ThumbUpIcon,
    'thumbs-down': ThumbDownIcon,
    'refresh-cw': RefreshIcon,
    'external-link': ExternalLinkIcon,
    'message-circle': ChatIcon,
    coins: BanknoteIcon,
    star: StarIcon,
    heart: HeartIcon,
    fire: FireIcon,
    check: CheckIcon,
    x: CloseIcon,
    plus: AddIcon,
    minus: SubtractIcon,
    flame: FireIcon,
    trophy: TrophyIcon,
    clock: ClockIcon,
    calendar: CalendarIcon,
    lock: LockIcon,
    unlock: UnlockIcon,
    wallet: WalletIcon,
    chart: ChartBarIcon,
    gift: GiftIcon,
    bell: NotificationIcon,
    info: InfoCircleIcon,
    warning: WarningTriangleIcon,
    error: CloseIcon,
    success: CheckIcon,
    user: UserIcon,
    users: UsersIcon,
    globe: GlobeIcon,
    link: LinkIcon,
    share: ShareIcon,
    search: SearchIcon,
    settings: SettingsIcon,
    edit: EditIcon,
    trash: DeleteIcon,
    copy: ClipboardIcon,
    download: DownloadIcon,
    upload: ShareIcon,
    zap: LightningIcon,
    'arrow-up': ArrowUpIcon,
    'arrow-down': ArrowDownIcon,
    'arrow-left': ArrowLeftIcon,
    'arrow-right': ArrowRightIcon,
    'chevron-right': ChevronRightIcon,
    'chevron-left': ChevronLeftIcon,
    'chevron-up': ChevronUpIcon,
    'chevron-down': ChevronDownIcon,
};

function Icon({ name, px = 24 }: { name: string; px?: number }) {
    const IconComponent = ICON_MAP[name];
    if (!IconComponent) return <>{name.slice(0, 2)}</>;
    return <IconComponent width={px} height={px} />;
}

interface Props {
    props: SnapIconProps;
}

export function SnapIcon({ props: { name, size = 'md', color } }: Props) {
    const { accent } = useSnapContext();
    return (
        <span
            className={classNames('inline-flex items-center justify-center text-base', iconTextClass(color, accent))}
            aria-label={name}
        >
            <Icon name={name} px={SIZE_PX[size]} />
        </span>
    );
}
