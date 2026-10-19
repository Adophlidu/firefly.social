export enum EventId {
    EVENT_JOIN_CLICK = 'event_join_click',
    EVENT_JOIN_SUCCESS = 'event_join_success',
    EVENT_REDIRECT_CLICK = 'event_redirect_click',
    EVENT_MARKET_BET_CLICK = 'event_market_bet_click',
    EVENT_MARKET_VIEW_CLICK = 'event_market_view_click',
    EVENT_PROFILE_CLICK = 'event_profile_click',
    EVENT_CLIMB_CLICK = 'event_climb_click',
}

export interface Events {
    [EventId.EVENT_JOIN_CLICK]: {
        parameters: {
            activity: string;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_JOIN_SUCCESS]: {
        parameters: {
            activity: string;
            initial_deposit: number;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_REDIRECT_CLICK]: {
        parameters: {
            activity: string;
            target: string;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_MARKET_BET_CLICK]: {
        parameters: {
            activity: string;
            event_slug: string;
            outcome: number;
            live: boolean;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_MARKET_VIEW_CLICK]: {
        parameters: {
            activity: string;
            event_slug: string;
            live: boolean;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_PROFILE_CLICK]: {
        parameters: {
            activity: string;
            address: string;
            firefly_account_id?: string;
        };
    };
    [EventId.EVENT_CLIMB_CLICK]: {
        parameters: {
            activity: string;
            source: 'dashboard' | 'floating_bar' | 'leaderboard';
            firefly_account_id?: string;
        };
    };
}
