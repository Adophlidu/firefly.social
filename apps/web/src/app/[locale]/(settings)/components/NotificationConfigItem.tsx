'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { SettingRow } from '@dimensiondev/ui/SettingRow';
import { Switch } from '@dimensiondev/ui/Switch';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Checkbox } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { toggleSwitchNotificationConfig } from '#/app/[locale]/(settings)/settings/notification-settings/toggleSwitchNotificationConfig.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { NotificationPlatform, NotificationPushType } from '#/providers/types/Firefly.js';

interface NotificationConfigItemProps {
    label: ReactNode;
    description: ReactNode;
    value: boolean;
    platform: NotificationPlatform;
    pushType: NotificationPushType;
    unsupported?: boolean;
    disabled?: boolean;
    className?: string;
}

function useToggleNotificationConfig({
    value,
    platform,
    pushType,
    unsupported,
}: Omit<NotificationConfigItemProps, 'label' | 'description'>) {
    return useAsyncFn(async () => {
        try {
            if (unsupported) return;
            await toggleSwitchNotificationConfig({
                value,
                platform,
                pushType,
            });
        } catch (error) {
            enqueueErrorMessage(<Trans>Failed to update notification settings</Trans>, { error });
            throw error;
        }
    }, [value, platform, pushType, unsupported]);
}

const notificationLabelMap: Record<string, ReactNode> = {
    Tips: <Trans>Tips</Trans>,
    Likes: <Trans>Likes</Trans>,
    Reports: <Trans>Reports</Trans>,
    Tokens: <Trans>Tokens</Trans>,
    'Hide small transactions(<$100)': <Trans>Hide small transactions (&lt;$100)</Trans>,
    Swaps: <Trans>Swaps</Trans>,
    'Quote your swap': <Trans>Quote your swap</Trans>,
    'Copy trade your swap': <Trans>Copy trade your swap</Trans>,
    'Like your swap': <Trans>Like your swap</Trans>,
    'Quote your tip': <Trans>Quote your tip</Trans>,
    'Like your tip': <Trans>Like your tip</Trans>,
    Prediction: <Trans>Prediction</Trans>,
    'Like your prediction': <Trans>Like your prediction</Trans>,
    'Web3 activities': <Trans>Web3 activities</Trans>,
    Perpetuals: <Trans>Perpetuals</Trans>,
    'Liquidation warning': <Trans>Liquidation warning</Trans>,
    Liquidated: <Trans>Liquidated</Trans>,
    'Take Profit or Stop Loss order executes': <Trans>Take Profit or Stop Loss order executes</Trans>,
    'Open order filled': <Trans>Open order filled</Trans>,
};
const notificationDescriptionMap: Record<string, ReactNode> = {
    'firefly.eth tipped you 100 USDC': <Trans>firefly.eth tipped you 100 USDC</Trans>,
    'firefly.eth liked your tips': <Trans>firefly.eth liked your tips</Trans>,
    'firefly.eth reposted your tips': <Trans>firefly.eth reposted your tips</Trans>,
    'Significant movements in token prices': <Trans>Significant movements in token prices</Trans>,
    'Block transactions under $100': <Trans>Block transactions under $100</Trans>,
    'firefly.eth liked your transaction': <Trans>firefly.eth liked your transaction</Trans>,
    'firefly.eth swapped 1850 USDC for 0.5 ETH': <Trans>firefly.eth swapped 1850 USDC for 0.5 ETH</Trans>,
    'Get notified when users you follow make swap transactions.': (
        <Trans>Get notified when users you follow make swap transactions.</Trans>
    ),
    'Get notified when you receive a tip.': <Trans>Get notified when you receive a tip.</Trans>,
    'Get notified when users you follow place predictions on Polymarket.': (
        <Trans>Get notified when users you follow place predictions on Polymarket.</Trans>
    ),
    'Receive alerts for significant movements in token prices': (
        <Trans>Receive alerts for significant movements in token prices</Trans>
    ),
    'Get notified when someone likes your Article, NFT or DAO activities.': (
        <Trans>Get notified when someone likes your Article, NFT or DAO activities.</Trans>
    ),
    'Stay updated on position risks, order fills, and liquidations.': (
        <Trans>Stay updated on position risks, order fills, and liquidations.</Trans>
    ),
};

export function NotificationConfigItem({
    label,
    description,
    disabled,
    className,
    ...rest
}: NotificationConfigItemProps) {
    const [{ loading }, onSwitch] = useToggleNotificationConfig(rest);

    return (
        <SettingRow
            className={cn(disabled ? 'cursor-not-allowed opacity-50' : '', className)}
            title={typeof label === 'string' ? notificationLabelMap[label] || label : label}
            description={
                typeof description === 'string' ? notificationDescriptionMap[description] || description : description
            }
            control={
                <Tooltip
                    content={rest.unsupported ? <Trans>Seems like this feature is not supported!</Trans> : null}
                    disabled={!rest.unsupported}
                >
                    <Switch
                        disabled={loading || disabled}
                        loading={loading}
                        checked={rest.value}
                        onChange={onSwitch}
                        className={cn(rest.unsupported ? 'opacity-50' : '')}
                    />
                </Tooltip>
            }
        />
    );
}

export function NotificationChildConfigItem({ label, description, disabled, ...rest }: NotificationConfigItemProps) {
    const [{ loading }, onSwitch] = useToggleNotificationConfig(rest);

    return (
        <ClickableButton
            disabled={loading || disabled}
            onClick={onSwitch}
            className="flex w-full items-start gap-2 border-b border-line py-2 text-left last:border-none last:pb-0"
        >
            <Tooltip
                content={rest.unsupported ? <Trans>Seems like this feature is not supported!</Trans> : null}
                disabled={!rest.unsupported}
            >
                <Checkbox aria-readonly checked={rest.value} className="mt-[3px]">
                    {loading ? <LoadingIcon size="md" /> : <CircleCheckboxIcon size={20} checked={rest.value} />}
                </Checkbox>
            </Tooltip>
            <div className="min-w-0 flex-1">
                <p className="break-words text-base font-bold text-main">
                    {typeof label === 'string' ? notificationLabelMap[label] || label : label}
                </p>
            </div>
        </ClickableButton>
    );
}
