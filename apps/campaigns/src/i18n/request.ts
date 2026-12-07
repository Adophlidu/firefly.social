import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { getRequestConfig } from 'next-intl/server';

/** Locale only: each campaign's layout passes its own messages to CampaignDocument. */
export default getRequestConfig(async () => ({ locale: await getRequestLocale(), messages: {} }));
