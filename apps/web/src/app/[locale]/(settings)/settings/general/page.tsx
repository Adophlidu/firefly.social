'use client';

import type { ThemeMode } from '@dimensiondev/enums';
import { CurrencyType, Locale } from '@dimensiondev/enums';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { SettingRow } from '@dimensiondev/ui/SettingRow';
import { Switch } from '@dimensiondev/ui/Switch';
import { ThemeOptionCard, type ThemeOptionVariant } from '@dimensiondev/ui/ThemeOptionCard';
import { cn } from '@dimensiondev/utils/cn';
import { FESTIVE_SKIN_CHANGE_EVENT, isFestiveSkinAvailable } from '@dimensiondev/utils/festiveSkin';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useSyncExternalStore } from 'react';

import { changeCookies } from '#/actions/changeCookies.js';
import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { useLocale } from '#/hooks/useLocale.js';
import { supportedLocales } from '#/i18n/core.js';
import { logger } from '#/libs/Logger.js';
import { type DisplayCurrencyPreference, useDisplayCurrencyStore } from '#/store/useDisplayCurrencyStore.js';
import { useFestiveSkinStore } from '#/store/useFestiveSkinStore.js';
import { useThemeModeStore } from '#/store/useThemeModeStore.js';

function GroupHeader({ title, description }: { title: ReactNode; description: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold leading-5 text-main">{title}</h2>
            <p className="text-medium leading-[18px] text-second">{description}</p>
        </div>
    );
}

function subscribeFestiveAvailability(onChange: () => void) {
    // The QA preview key arrives through `storage`; the season itself turns over at midnight,
    // when FestiveSkinSync flips the attribute and announces it.
    window.addEventListener('storage', onChange);
    window.addEventListener(FESTIVE_SKIN_CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener('storage', onChange);
        window.removeEventListener(FESTIVE_SKIN_CHANGE_EVENT, onChange);
    };
}

/** Client-only: the season follows the visitor's local calendar, so the server renders `false`. */
function useFestiveSkinAvailable() {
    return useSyncExternalStore(
        subscribeFestiveAvailability,
        () => isFestiveSkinAvailable(),
        () => false,
    );
}

function SeasonalSettings() {
    const preference = useFestiveSkinStore.use.preference();
    const setPreference = useFestiveSkinStore.use.setPreference();
    const sound = useFestiveSkinStore.use.sound();
    const setSound = useFestiveSkinStore.use.setSound();
    const skinOn = preference !== 'off';

    return (
        <section className="flex flex-col gap-4">
            <GroupHeader
                title={<Trans>Seasonal</Trans>}
                description={<Trans>Festive touches that come and go with the holidays.</Trans>}
            />
            <div className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
                <SettingRow
                    className="px-4 py-3"
                    title={<Trans>Christmas skin</Trans>}
                    description={<Trans>A winter look for Firefly, until January 2.</Trans>}
                    control={
                        <Switch checked={skinOn} onChange={(checked) => setPreference(checked ? 'auto' : 'off')} />
                    }
                />
                <SettingRow
                    className="px-4 py-3"
                    title={<Trans>Sound effects</Trans>}
                    description={<Trans>Soft sounds for the skin's festive moments.</Trans>}
                    control={<Switch checked={skinOn ? sound : false} disabled={!skinOn} onChange={setSound} />}
                />
            </div>
        </section>
    );
}

const CURRENCY_OPTIONS: Array<{ value: DisplayCurrencyPreference; label: ReactNode }> = [
    { value: 'auto', label: <Trans>Auto (follow language)</Trans> },
    { value: CurrencyType.USD, label: <Trans>US Dollar (USD)</Trans> },
    { value: CurrencyType.EUR, label: <Trans>Euro (EUR)</Trans> },
    { value: CurrencyType.CNY, label: <Trans>Chinese Yuan (CNY)</Trans> },
    { value: CurrencyType.HKD, label: <Trans>Hong Kong Dollar (HKD)</Trans> },
    { value: CurrencyType.JPY, label: <Trans>Japanese Yen (JPY)</Trans> },
    { value: CurrencyType.KRW, label: <Trans>Korean Won (KRW)</Trans> },
];

export default function General() {
    const setThemeMode = useThemeModeStore.use.setThemeMode();
    const mode = useThemeModeStore.use.themeMode();
    const setDisplayCurrency = useDisplayCurrencyStore.use.setDisplayCurrency();
    const displayCurrency = useDisplayCurrencyStore.use.currency();
    const locale = useLocale();
    const festiveSkinAvailable = useFestiveSkinAvailable();

    return (
        <SettingsSection title={<Trans>General</Trans>}>
            <div className="flex w-full max-w-[640px] flex-col gap-8 self-start">
                <section className="flex flex-col gap-4">
                    <GroupHeader
                        title={<Trans>Display</Trans>}
                        description={<Trans>Choose how Firefly looks to you.</Trans>}
                    />
                    <div role="radiogroup" className="grid grid-cols-3 gap-3 sm:gap-4">
                        {[
                            { value: 'default', variant: 'system', label: <Trans>System</Trans> },
                            { value: 'light', variant: 'light', label: <Trans>Light</Trans> },
                            { value: 'dark', variant: 'dark', label: <Trans>Dark</Trans> },
                        ].map((option) => (
                            <ThemeOptionCard
                                key={option.value}
                                variant={option.variant as ThemeOptionVariant}
                                label={option.label}
                                selected={mode === option.value}
                                onClick={() => setThemeMode(option.value as ThemeMode)}
                            />
                        ))}
                    </div>
                </section>

                {festiveSkinAvailable ? <SeasonalSettings /> : null}

                <section className="flex flex-col gap-4">
                    <GroupHeader
                        title={<Trans>Language</Trans>}
                        description={<Trans>Choose the language used across Firefly.</Trans>}
                    />
                    <div
                        role="radiogroup"
                        className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line"
                    >
                        {getEnumAsArray(Locale).map((option) => {
                            const selected = option.value === locale;
                            return (
                                <ClickableButton
                                    key={option.value}
                                    role="radio"
                                    aria-checked={selected}
                                    className={cn(
                                        'flex h-12 items-center justify-between gap-3 px-4 text-left text-medium leading-[18px] text-main transition-colors hover:bg-bg',
                                        selected ? 'font-bold' : 'font-normal',
                                    )}
                                    onClick={async () => {
                                        if (selected) return;
                                        logger.warn('[18n] change locale', option.value);

                                        const data = new FormData();
                                        data.append('locale', option.value);
                                        await changeCookies(data);
                                    }}
                                >
                                    <span className="truncate">{supportedLocales[option.value]}</span>
                                    {selected ? (
                                        <CheckIcon className="shrink-0 text-highlight" width={20} height={20} />
                                    ) : null}
                                </ClickableButton>
                            );
                        })}
                    </div>
                </section>

                <section className="flex flex-col gap-4">
                    <GroupHeader
                        title={<Trans>Currency</Trans>}
                        description={<Trans>Choose the currency used for token prices on the token detail page.</Trans>}
                    />
                    <div
                        role="radiogroup"
                        className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line"
                    >
                        {CURRENCY_OPTIONS.map((option) => {
                            const selected = option.value === displayCurrency;
                            return (
                                <ClickableButton
                                    key={option.value}
                                    role="radio"
                                    aria-checked={selected}
                                    className={cn(
                                        'flex h-12 items-center justify-between gap-3 px-4 text-left text-medium leading-[18px] text-main transition-colors hover:bg-bg',
                                        selected ? 'font-bold' : 'font-normal',
                                    )}
                                    onClick={() => setDisplayCurrency(option.value)}
                                >
                                    <span className="truncate">{option.label}</span>
                                    {selected ? (
                                        <CheckIcon className="shrink-0 text-highlight" width={20} height={20} />
                                    ) : null}
                                </ClickableButton>
                            );
                        })}
                    </div>
                </section>
            </div>
        </SettingsSection>
    );
}
