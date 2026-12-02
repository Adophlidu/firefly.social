import { EventTime } from '@dimensiondev/ui/EventTime';
import { cn } from '@dimensiondev/utils/cn';
import { Popover, PopoverButton, PopoverPanel, Transition } from '@headlessui/react';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone.js';
import utc from 'dayjs/plugin/utc.js';
import { Fragment, memo, type PropsWithChildren, type ReactNode } from 'react';

import { EventResult } from '#/components/Prediction/PredictionSeries/EventResult.js';
import { Link } from '#/esm/Link.js';
import { resolvePredictionEventUrl } from '#/helpers/resolvePredictionEventUrl.js';
import { capturePolymarketEventCryptoRecurrenceClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

dayjs.extend(utc);
dayjs.extend(timezone);

interface EventsPopoverProps {
    events: BetsEventDataForUI[];
    eventSlug: string;
    showResult?: boolean;
    /** Header shown above the list. */
    title?: ReactNode;
    /** Accessible name for the trigger when its content is not descriptive (e.g. "+5"). */
    buttonLabel?: string;
}

export const EventsPopover = memo<PropsWithChildren<EventsPopoverProps>>(function EventsPopover({
    events,
    children,
    eventSlug,
    showResult = false,
    title,
    buttonLabel,
}) {
    return (
        <Popover as="div" className="relative">
            {({ close }) => (
                <>
                    <PopoverButton
                        aria-label={buttonLabel}
                        className="h-[30px] rounded-full border border-secondaryLine px-2.5 hover:bg-lightBg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                    >
                        {children}
                    </PopoverButton>
                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-200"
                        enterFrom="opacity-0 translate-y-1"
                        enterTo="opacity-100"
                        leave="transition ease-in duration-150"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0 translate-y-1"
                    >
                        <PopoverPanel
                            portal={false}
                            anchor="bottom start"
                            style={{ height: 36 * events.length + (title ? 56 : 32) }}
                            className="no-scrollbar absolute bottom-full right-0 z-30 w-[240px] !max-w-[80vw] rounded-lg bg-lightBottom py-4 text-medium shadow-popover [--anchor-max-height:214px] dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
                        >
                            <div>
                                {title ? (
                                    <div className="flex h-6 items-center px-3 text-xs text-second">{title}</div>
                                ) : null}
                                {events.map((event) => {
                                    return (
                                        <Link
                                            className={cn(
                                                'flex h-9 items-center px-3 text-xs font-medium hover:bg-lightBg',
                                                event.slug === eventSlug ? 'pointer-events-none opacity-50' : '',
                                            )}
                                            key={event.id}
                                            href={resolvePredictionEventUrl(event)}
                                            onClick={() => {
                                                if (event.slug) {
                                                    const label = event.endDate
                                                        ? dayjs(event.endDate)
                                                              .tz('America/New_York')
                                                              .format('h:mm A MMM D')
                                                        : event.slug || event.id;
                                                    capturePolymarketEventCryptoRecurrenceClick(event.slug, label);
                                                }
                                                close();
                                            }}
                                        >
                                            {showResult ? (
                                                <EventResult className="mr-1.5 shrink-0" event={event} />
                                            ) : null}
                                            <div className="min-w-0 flex-1">
                                                <EventTime event={event} />
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </PopoverPanel>
                    </Transition>
                </>
            )}
        </Popover>
    );
});
