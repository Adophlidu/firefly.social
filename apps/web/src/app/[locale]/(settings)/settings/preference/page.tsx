'use client';

import { ExploreSwitchType } from '@dimensiondev/enums';
import { SettingRow } from '@dimensiondev/ui/SettingRow';
import { Switch } from '@dimensiondev/ui/Switch';
import { Trans } from '@lingui/react/macro';

import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { useExploreDataSwitchConfig } from '#/hooks/useExploreDataSwitchConfig.js';

export default function PreferencePage() {
    const { loading, status, toggleSwitch } = useExploreDataSwitchConfig(ExploreSwitchType.TruthSocial);

    return (
        <SettingsSection title={<Trans>Content preference</Trans>}>
            <div className="relative w-full">
                <SettingRow
                    className="rounded-lg border border-line px-3 py-2"
                    title={<Trans>Truth Social</Trans>}
                    description={<Trans>Posts from Trump on Truth Social (Explore, profile)</Trans>}
                    control={
                        <Switch
                            disabled={loading}
                            checked={status}
                            loading={loading}
                            onChange={() => {
                                toggleSwitch(!status);
                            }}
                        />
                    }
                />
            </div>
        </SettingsSection>
    );
}
