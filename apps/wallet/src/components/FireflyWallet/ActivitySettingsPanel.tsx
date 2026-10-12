import { Switch } from '@dimensiondev/ui/Switch';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useAtom } from 'jotai';
import { memo, useState } from 'react';

import FilterIcon from '#/assets/firefly-wallet/filter.svg';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { activitySettingsAtom } from '#/store/activitySettings.js';

function SettingRow({
    label,
    description,
    checked,
    onChange,
}: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
                <div className="text-[15px] font-medium leading-[22px] text-ui-v2-text-primary">{label}</div>
                <div className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">{description}</div>
            </div>
            <Switch
                checked={checked}
                onChange={onChange}
                aria-label={label}
                size="small"
                tone="none"
                className="h-5 w-9 bg-ui-v2-surface-elevated data-[checked]:bg-ui-v2-action-primary dark:data-[checked]:bg-ui-v2-action-primary"
                thumbClassName="size-4 bg-white group-data-[checked]:translate-x-[18px] dark:bg-white"
            />
        </div>
    );
}

/**
 * Activity Settings (Figma 2871:24048): a bottom sheet, opened by the filter
 * icon next to the network pill, with local toggles for hiding
 * microtransactions and unusual activities.
 */
export const ActivitySettingsPanel = memo(function ActivitySettingsPanel({ className }: { className?: string }) {
    const [settings, setSettings] = useAtom(activitySettingsAtom);
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                aria-label={t`Activities Settings`}
                aria-expanded={open}
                className={classNames(
                    'flex size-9 cursor-pointer items-center justify-center rounded-full text-ui-v2-text-primary duration-100 hover:bg-ui-v2-surface-base',
                    className,
                )}
                onClick={() => setOpen(true)}
            >
                <FilterIcon width={24} height={24} />
            </button>
            <DialogOrDrawer
                open={open}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setOpen(false);
                }}
            >
                <DialogOrDrawerContent className="ui-v2" bodyClassName="px-4 pb-4">
                    <DialogOrDrawerHeader closeButton className="px-0 py-4 text-left">
                        <DialogOrDrawerTitle className="text-base font-semibold leading-6">
                            <Trans>Activities Settings</Trans>
                        </DialogOrDrawerTitle>
                    </DialogOrDrawerHeader>
                    <div className="space-y-3">
                        <SettingRow
                            label={t`Hide microtransactions`}
                            description={t`Filter out transactions less than $0.1`}
                            checked={settings.hideMicrotransactions}
                            onChange={(value) => setSettings((prev) => ({ ...prev, hideMicrotransactions: value }))}
                        />
                        <SettingRow
                            label={t`Hide unusual activities`}
                            description={t`Filter out unusual transfers to wallet`}
                            checked={settings.hideUnusualActivities}
                            onChange={(value) => setSettings((prev) => ({ ...prev, hideUnusualActivities: value }))}
                        />
                    </div>
                </DialogOrDrawerContent>
            </DialogOrDrawer>
        </>
    );
});
