'use client';

import { ActivityStatus } from '@dimensiondev/enums';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { cn } from '@dimensiondev/utils/cn';
import { withLocationParams } from '@dimensiondev/utils/withLocationParams';
import { Trans } from '@lingui/react/macro';
import { useEffect, useState } from 'react';

import { ActivityEndedDialog } from '#/components/Activity/ActivityEndedDialog.js';
import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { formatEventTimestamp } from '#/helpers/formatTimestamp.js';
import { isActivityOfflineExpired } from '#/helpers/isActivityOfflineExpired.js';
import { resolveActivityIframeSrc } from '#/helpers/normalizeActivityUrl.js';
import { stripAgentParam } from '#/helpers/stripAgentParam.js';
import type { ActivityListItem as TypeActivityListItem } from '#/providers/types/Firefly.js';

// The FIFA Prediction Festival has ended, but its detail page (`/event/fifa`)
// is intentionally kept accessible, so we skip the "Event Ended" gate for it.
const ALWAYS_ACCESSIBLE_ACTIVITY_NAMES = new Set(['fifa']);

// Session-level params that should ride along when navigating to the event
// detail page (e.g. the app's ?agent launch param), not arbitrary tracking params.
const CARRIED_URL_PARAM_KEYS = ['agent', 'locale'];

export function getActivityListItem(index: number, data: TypeActivityListItem) {
    return <ActivityListItem data={data} index={index} />;
}

function ActivityListItem({ data }: { data: TypeActivityListItem; index?: number }) {
    const [openActivityEndedDialog, setOpenActivityEndedDialog] = useState(false);
    // Ended activities stay enterable until their offline_time passes (leaderboard
    // and rewards remain reachable in between); only then does the gate kick in.
    const isEnded = data.status === ActivityStatus.Ended && !ALWAYS_ACCESSIBLE_ACTIVITY_NAMES.has(data.name);
    // Reading the clock during render is forbidden in prerendered Client
    // Components (Next unstable-value error on the statically exported /events),
    // so resolve offline expiry after mount; clicks re-check it live as a backstop.
    const [offlineExpired, setOfflineExpired] = useState(false);
    useEffect(() => {
        setOfflineExpired(isEnded && isActivityOfflineExpired(data));
    }, [data, isEnded]);
    const blockNavigation = isEnded && offlineExpired;
    // Campaign activities open their content as a fullscreen modal on their own
    // /event/{name} page, so route the card there instead of the configured url.
    const iframeSrc = resolveActivityIframeSrc(data);
    // Admin-configured urls include ?agent=firefly_app for the native webview.
    // On the web that param would flip the clicked page into agent mode, so drop
    // it here; withLocationParams re-adds it when the current page already has it.
    const href = stripAgentParam(iframeSrc ? `/event/${data.name}` : data.url || `/event/${data.name}`);
    return (
        <>
            {blockNavigation ? (
                <ActivityEndedDialog
                    data={data}
                    open={openActivityEndedDialog}
                    onClose={() => setOpenActivityEndedDialog(false)}
                    buttonText={<Trans>OK</Trans>}
                />
            ) : null}
            <Link
                href={withLocationParams(href, CARRIED_URL_PARAM_KEYS)}
                // bprogress reads data-prevent-progress at click time; data-disable-progress
                // is only checked when the anchor is inserted, before offlineExpired resolves.
                data-prevent-progress={blockNavigation}
                className="relative mb-4 flex w-full flex-col rounded-2xl border border-line bg-bg"
                onClick={(e) => {
                    if (isEnded && isActivityOfflineExpired(data)) {
                        e.preventDefault();
                        e.stopPropagation();
                        // offline_time may have passed while the page was open; make sure
                        // the dialog is mounted before opening it.
                        setOfflineExpired(true);
                        setOpenActivityEndedDialog(true);
                    }
                }}
            >
                <div className="absolute right-2 top-2 z-1">
                    <ActivityStatusTag status={data.status} />
                </div>
                <Image
                    src={data.cover_url || data.banner_url}
                    alt={data.title}
                    className={cn('aspect-[343/140] w-full rounded-t-2xl object-cover', {
                        'opacity-80': data.status === ActivityStatus.Ended,
                    })}
                    width={343}
                    height={140}
                />
                <div className="w-full space-y-1 rounded-b-2xl p-2 text-lightMain">
                    <h4 className="truncate text-base font-semibold leading-6">{data.title}</h4>
                    {data.description ? (
                        <p className="line-clamp-2 text-sm leading-6">{data.description.replaceAll('\\n', ' ')}</p>
                    ) : null}
                    <div className="flex h-6 items-center space-x-1.5 text-small leading-6">
                        <CalendarIcon className="size-4 shrink-0" />
                        <span>
                            {formatEventTimestamp(data.start_time)} - {formatEventTimestamp(data.end_time)} (UTC)
                        </span>
                    </div>
                </div>
            </Link>
        </>
    );
}
