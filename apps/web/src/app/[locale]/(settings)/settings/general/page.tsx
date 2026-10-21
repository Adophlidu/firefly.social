'use client';

import type { ThemeMode } from '@dimensiondev/enums';
import { Locale } from '@dimensiondev/enums';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { changeCookies } from '#/actions/changeCookies.js';
import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { ThemeOptionCard } from '#/app/[locale]/(settings)/components/ThemeOptionCard.js';
import { useLocale } from '#/hooks/useLocale.js';
import { supportedLocales } from '#/i18n/core.js';
import { logger } from '#/libs/Logger.js';
import { useThemeModeStore } from '#/store/useThemeModeStore.js';

function GroupHeader({ title, description }: { title: ReactNode; description: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold leading-5 text-main">{title}</h2>
            <p className="text-medium leading-[18px] text-second">{description}</p>
        </div>
    );
}

export default function General() {
    const setThemeMode = useThemeModeStore.use.setThemeMode();
    const mode = useThemeModeStore.use.themeMode();
    const locale = useLocale();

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
                            { value: 'default', variant: 'system', label: <Trans>Follow System</Trans> },
                            { value: 'light', variant: 'light', label: <Trans>Light Mode</Trans> },
                            { value: 'dark', variant: 'dark', label: <Trans>Dark Mode</Trans> },
                        ].map((option) => (
                            <ThemeOptionCard
                                key={option.value}
                                variant={option.variant as 'system' | 'light' | 'dark'}
                                label={option.label}
                                selected={mode === option.value}
                                onClick={() => setThemeMode(option.value as ThemeMode)}
                            />
                        ))}
                    </div>
                </section>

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
            </div>
        </SettingsSection>
    );
}
