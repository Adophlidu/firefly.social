import type { ComponentType } from 'react';

import type { GuidelineRule } from '#/app/guidelines/RuleList.js';
import { ALERT_RULES, AlertGuidelines } from '#/components/catalog/guidelines/AlertGuidelines.js';
import { BADGE_RULES, BadgeGuidelines } from '#/components/catalog/guidelines/BadgeGuidelines.js';
import { BUTTON_RULES, ButtonGuidelines } from '#/components/catalog/guidelines/ButtonGuidelines.js';
import { EMPTY_STATE_RULES, EmptyStateGuidelines } from '#/components/catalog/guidelines/EmptyStateGuidelines.js';
import { FESTIVE_SKIN_RULES, FestiveSkinGuidelines } from '#/components/catalog/guidelines/FestiveSkinGuidelines.js';
import { ICON_BUTTON_RULES, IconButtonGuidelines } from '#/components/catalog/guidelines/IconButtonGuidelines.js';
import { LOADING_RULES, LoadingGuidelines } from '#/components/catalog/guidelines/LoadingGuidelines.js';
import { MENU_RULES, MenuGuidelines } from '#/components/catalog/guidelines/MenuGuidelines.js';
import { SKELETON_RULES, SkeletonGuidelines } from '#/components/catalog/guidelines/SkeletonGuidelines.js';
import { SNACKBAR_RULES, SnackbarGuidelines } from '#/components/catalog/guidelines/SnackbarGuidelines.js';
import { TABS_RULES, TabsGuidelines } from '#/components/catalog/guidelines/TabsGuidelines.js';

interface GuidelineBody {
    /** The rules and specimens, rendered in the page's "Guidelines" section. */
    Body: ComponentType;
    /** The numbered rules alone, for the page's Markdown. */
    rules: readonly GuidelineRule[];
}

/** Keyed like `MERGED_GUIDELINES`. */
export const GUIDELINE_BODIES: Record<string, GuidelineBody> = {
    button: { Body: ButtonGuidelines, rules: BUTTON_RULES },
    'icon-button': { Body: IconButtonGuidelines, rules: ICON_BUTTON_RULES },
    badge: { Body: BadgeGuidelines, rules: BADGE_RULES },
    loading: { Body: LoadingGuidelines, rules: LOADING_RULES },
    skeleton: { Body: SkeletonGuidelines, rules: SKELETON_RULES },
    snackbar: { Body: SnackbarGuidelines, rules: SNACKBAR_RULES },
    'empty-state': { Body: EmptyStateGuidelines, rules: EMPTY_STATE_RULES },
    menu: { Body: MenuGuidelines, rules: MENU_RULES },
    tabs: { Body: TabsGuidelines, rules: TABS_RULES },
    alert: { Body: AlertGuidelines, rules: ALERT_RULES },
    'festive-skin': { Body: FestiveSkinGuidelines, rules: FESTIVE_SKIN_RULES },
};
