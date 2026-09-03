/**
 * Shared shapes for the Calendar card family (CalendarCard, CalendarWeekStrip,
 * CalendarEventItem, CalendarNewsItem). The app owns fetching and pagination;
 * these types are the contract its providers map their responses onto.
 */

import type { ReactNode } from 'react';

/** Anchor contract for the Calendar list items — apps inject their own link component. */
export interface CalendarItemLinkProps {
    href: string;
    className?: string;
    rel?: string;
    target?: string;
    children?: ReactNode;
}

interface ExtensionInfo {
    nft_info: {
        token: string;
        total: string;
    };
    poster_url: string;
}

interface ProjectInfo {
    links: Array<{
        type: string;
        url: string;
    }>;
    logo: string;
    name: string;
    description: string;
}

/** Raw event as returned by the calendar backend (`event_date` is a unix-seconds string). */
export interface Event {
    event_content: string;
    event_date: string;
    event_description: string;
    event_id: string;
    event_source: string;
    event_title: string;
    event_type: string;
    event_url: string;
    poster_url: string;
    project?: ProjectInfo;
    ext_info?: ExtensionInfo;
    raw_data?: unknown;
}

/** Normalised event the card renders — `event_date` is milliseconds, location/host flattened. */
export interface ParsedEvent extends Omit<Event, 'event_date'> {
    event_date: number;
    event_city?: string;
    event_country?: string;
    event_full_location?: string;
    host_name?: string;
    /** avatar url */
    host_avatar?: string;
}

export enum EventProvider {
    CoinCarp = 'coincarp',
    Luma = 'luma',
}
