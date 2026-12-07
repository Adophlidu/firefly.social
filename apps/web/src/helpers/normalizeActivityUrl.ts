import { isSameOriginPath } from '@dimensiondev/iframe-bridge';

import { stripAgentParam } from '#/helpers/stripAgentParam.js';

/**
 * Rewrite admin-configured activity URLs pointing at canary/staging/beta hosts
 * (e.g. https://staging.firefly.social/event/x) into site-relative paths
 * (/event/x) so they resolve against whichever environment the app runs on.
 * Other inputs are returned unchanged — callers decide whether an absolute
 * (external) url is safe to embed.
 */
export function normalizeActivityUrl(url: string): string {
    return url.replace(/^https:\/\/(canary|staging|beta)\.firefly\.social\/+/, '/');
}

/**
 * The fullscreen-iframe src for an activity's configured content, or null when
 * it should not be embedded: the dedicated `iframe` path wins, `url` is the
 * fallback for activities configured before the field existed (empty string is
 * unset). `iframe` may carry the production host; a production `url` is a page
 * to navigate to, so it is not embedded. Other absolute, external and
 * protocol-relative urls are never embedded (`//evil` would pass a leading-slash
 * check, then `location.replace` on mobile follows it). A src pointing back at
 * the activity's own /event page would recurse onto itself.
 */
export function resolveActivityIframeSrc(activity: {
    name?: string;
    url?: string | null;
    iframe?: string | null;
}): string | null {
    const candidate = activity.iframe
        ? normalizeActivityUrl(activity.iframe.replace(/^https:\/\/firefly\.social\/+/, '/'))
        : normalizeActivityUrl(activity.url || '');
    if (!isSameOriginPath(candidate)) return null;

    const path = candidate.split('?')[0] ?? candidate;
    if (activity.name && path === `/event/${activity.name}`) return null;

    return candidate;
}

/**
 * Where a click on an activity (list card, sidebar banner) navigates. Embeddable
 * content opens as a modal on the activity's own /event/{name} page; otherwise
 * the configured url, minus the native-webview `agent` param.
 */
export function resolveActivityHref(activity: { name: string; url?: string | null; iframe?: string | null }): string {
    const eventPath = `/event/${activity.name}`;
    return stripAgentParam(resolveActivityIframeSrc(activity) ? eventPath : activity.url || eventPath);
}
