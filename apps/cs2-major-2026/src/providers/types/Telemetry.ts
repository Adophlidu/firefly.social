export enum EventId {
    EVENT_JOIN_CLICK = 'event_join_click',
    EVENT_SHARE_CLICK = 'event_share_click',
    EVENT_REDIRECT_CLICK = 'event_redirect_click',
    POLYMARKET_EVENT_OPEN_SUCCESS = 'polymarket_event_open_success',
}

export interface Events {
    [EventId.EVENT_JOIN_CLICK]: {
        parameters: {
            activity: string;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_SHARE_CLICK]: {
        parameters: {
            activity: string;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_REDIRECT_CLICK]: {
        parameters: {
            activity: string;
            firefly_account_id?: string;
        };
    };
    [EventId.POLYMARKET_EVENT_OPEN_SUCCESS]: {
        parameters: {
            event_slug: string;
            source: 'exclusive event';
            firefly_account_id?: string;
        };
    };
}
