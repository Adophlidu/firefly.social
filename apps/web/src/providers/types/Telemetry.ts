import type { ClickOrigin, FarcasterSignType, ProfilePageSource, SocialSource, Source } from '@dimensiondev/enums';
import type { ExceptionId } from '@dimensiondev/exception-tracker';

export enum VersionFilter {
    // the current working version
    Latest = 'latest',
    // the next version (disabled for the current version)
    Next = 'next',
}

export enum ProviderFilter {
    All = 'all',
    GA = 'google_analytics',
}

enum EventType {
    Access = 'access',
    Exit = 'exit',
    Interact = 'interact',
}

enum ExceptionType {
    Error = 'Error',
}

export enum EventId {
    // account
    ACCOUNT_CREATE_SUCCESS = 'account_create_success',
    ACCOUNT_LOG_OUT_ALL_SUCCESS = 'account_log_out_all_success', // ✅
    ACCOUNT_CONFLICT = 'account_conflict', // ✅
    ACCOUNT_DELETE_SUCCESS = 'account_delete_success', // ✅
    ACCOUNT_BIND_SUCCESS = 'account_bind_success',
    ACCOUNT_BIND_CONFLICT = 'account_bind_conflict',
    ACCOUNT_BIND_CONFLICT_ACTION = 'account_bind_conflict_action',

    // passcode(sync token)
    PASSCODE_SET_SUCCESS = 'account_multi_device_on',
    PASSCODE_REMOVE_SUCCESS = 'account_multi_device_off',
    PASSCODE_CHANGE_SUCCESS = 'account_sync_password_change_success',
    PASSCODE_RESET_SUCCESS = 'account_sync_password_reset_success',

    // sync token
    TOKEN_SYNC_USE_YES = 'token_sync_use_yes',
    TOKEN_SYNC_USE_NO = 'token_sync_use_no',
    ACCOUNT_CONFLICT_USE_YES = 'account_conflict_use_yes',
    ACCOUNT_CONFLICT_USE_NO = 'account_conflict_use_no',
    MOBILE_QR_LOGIN_CLICK = 'mobile_qr_login_click',
    MULTI_DEVICE_LOGIN_CLICK = 'multi_device_login_click',
    SIGN_IN_TO_APP_CLICK = 'signin_to_app',

    // compose dialog
    COMPOSE_CROSS_POST_SEND_SUCCESS = 'cross_post_send_success', // ✅
    COMPOSE_SCHEDULED_POST_CREATE_SUCCESS = 'scheduled_post_create_success', // ✅
    COMPOSE_SCHEDULED_POST_UPDATE_SUCCESS = 'scheduled_post_update_success', // ✅
    COMPOSE_SCHEDULED_POST_DELETE_SUCCESS = 'scheduled_post_delete_success', // ✅
    COMPOSE_DRAFT_CREATE_SUCCESS = 'draft_create_success', // ✅
    COMPOSE_DRAFT_BUTTON_CLICK = 'drafts_post_history_click', // ✅
    COMPOSE_CROSS_AT_EDIT_SUCCESS = 'cross_at_edit_success', // ✅
    COMPOSE_SCHEDULE_POST_CLICK = 'compose_schedule_click', // ✅
    COMPOSE_RED_PACKET_CLICK = 'compose_red_packet_click', // ✅
    COMPOSE_THREAD_CLICK = 'compose_thread_click', // ✅
    COMPOSE_GIF_CLICK = 'compose_gif_click', // ✅
    COMPOSE_EMOJI_CLICK = 'compose_emoji_click', // ✅
    COMPOSE_IMAGE_ADD_CLICK = 'compose_image_add_click', // ✅
    COMPOSE_SHARE_TO_CHANGE_SUCCESS = 'compose_share_to_change_success', // ✅
    COMPOSE_REPLY_RESTRICTION_CHANGE_SUCCESS = 'compose_reply_restriction_change_success', // ✅
    COMPOSE_FARCASTER_CHANNEL_CHANGE_SUCCESS = 'compose_farcaster_channel_change_success', // ✅
    COMPOSE_LENS_CLUB_CHANGE_SUCCESS = 'compose_lens_club_change_success',
    COMPOSE_SCHEDULE_TAB_CLICK = 'drafts_scheduled_tab_click',
    COMPOSE_DRAFT_DELETE_SUCCESS = 'drafts_post_delete_success',

    // mute
    MUTE_ALL_SUCCESS = 'mute_all_success', // ✅
    MUTE_SUCCESS = 'mute_success', // ✅
    UNMUTE_SUCCESS = 'unmute_success', // ✅

    // tips
    TIPS_SEND_SUBMIT = 'tips_send_submit', // ✅
    TIPS_SEND_SUCCESS = 'tips_send_success', // ✅
    TIPS_SWITCH_RECIPIENT = 'tips_change_wallet_click', // ✅
    TIPS_SHARE_POST_SUCCESS = 'tips_share_success', // ✅

    // share id
    PAGE_LOAD_SHARE_ID_DETECTED = 'page_load_share_id_detected',
    SHARE_ICON_CLICK = 'share_icon_click',
    CHAT_ENTRY_CLICK = 'chat_entry_click',

    // signed-out profile banner
    SIGNUP_BANNER_EXPOSE = 'signup_banner_expose',
    SIGNUP_BANNER_CLICK = 'signup_banner_click',
    PENDING_FOLLOW_COMPLETE = 'pending_follow_complete',

    // signup funnel
    SIGNUP_FLOW_COMPLETE = 'signup_flow_complete',
    EMAIL_REMINDER_EXPOSE = 'email_reminder_expose',
    EMAIL_REMINDER_CLICK = 'email_reminder_click',

    // first-session activation guide
    ACTIVATION_GUIDE_EXPOSE = 'activation_guide_expose',
    ACTIVATION_GUIDE_STEP_COMPLETE = 'activation_guide_step_complete',
    ACTIVATION_GUIDE_COMPLETE = 'activation_guide_complete',
    ACTIVATION_GUIDE_DISMISS = 'activation_guide_dismiss',

    // poll
    CREATE_ORB_POLL_SUCCESS = 'orb_poll_create_success',
    CREATE_X_POLL_SUCCESS = 'x_poll_create_success',
    CREATE_FAR_POLL_SUCCESS = 'far_poll_create_success',

    // lucky drop
    LUCKY_DROP_CREATE_SUBMIT = 'lucky_drop_create_submit', // ✅
    LUCKY_DROP_CREATE_SUCCESS = 'lucky_drop_create_success', // ✅
    LUCKY_DROP_REFUND_SUBMIT = 'lucky_drop_refund_submit', // ✅
    LUCKY_DROP_REFUND_SUCCESS = 'lucky_drop_refund_success', // ✅
    LUCKY_DROP_CLAIM_SUBMIT = 'lucky_drop_claim_submit', // ✅
    LUCKY_DROP_CLAIM_SUCCESS = 'lucky_drop_claim_success', // ✅

    // frame
    POST_FRAME_ACTION_CLICK = 'post_mini_app_click', // ✅
    POST_FRAME_ACTION_SUBMIT = 'post_frame_action_submit', // ✅
    POST_FRAME_ACTION_SUCCESS = 'post_frame_action_success', // ✅

    // miniapps
    MINI_APP_FIREFLY_SIGN_IN_SUCCESS = 'mini_app_ff_sign_in_success',
    MINI_APP_FIREFLY_WALLET_SIGN_IN_SUCCESS = 'mini_app_ffwallet_sign_in_success',
    MINI_APP_FARCASTER_SIGN_IN_SUCCESS = 'mini_app_far_sign_in_success',
    MINI_APP_AUTH_WALLET_SIGN_IN_SUCCESS = 'mini_app_auth_wallet_sign_in_success',

    // article
    ARTICLE_COLLECT_SUBMIT = 'article_collect_submit', // ✅
    ARTICLE_COLLECT_SUCCESS = 'article_collect_success', // ✅
    ARTICLE_BOOKMARK_SUCCESS = 'article_bookmark_success', // ✅
    ARTICLE_LIKE_SUCCESS = 'article_like_success', // ✅
    ARTICLE_SHARE_CLICK = 'article_share_click', // ✅
    ARTICLE_VIEW_SOURCE_CLICK = 'article_view_source_click', // ✅
    MIRROR_ARTICLE_CLICK = 'mirror_article_click', // ✅
    PARAGRAPH_ARTICLE_CLICK = 'paragraph_article_click', // ✅
    MATTERS_ARTICLE_CLICK = 'matters_article_click', // ✅
    LIMO_ARTICLE_CLICK = 'limo_article_click', // ✅

    // snapshot
    SNAPSHOT_VOTE_SUBMIT = 'snapshot_vote_submit', // ✅
    SNAPSHOT_VOTE_SUCCESS = 'snapshot_vote_success', // ✅

    // profile
    PROFILE_EDIT_CLICK = 'account_edit_profile_click', // ✅
    PROFILE_EDIT_SUCCESS = 'account_edit_profile_success', // ✅
    PROFILE_CHANGE_ACCOUNT_CLICK = 'profile_change_account_click',

    // connect wallet
    CONNECT_WALLET_SUBMIT = 'connect_wallet_submit', // ✅
    CONNECT_WALLET_SUCCESS = 'connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_METAMASK = 'metamask_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_RABBY = 'rabby_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_WALLET_CONNECT = 'walletconnect_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_COINBASE = 'coinbase_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_BINANCE = 'binancewallet_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_OKX = 'okxwallet_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_ZERION = 'zerion_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_RAINBOW = 'rainbow_connect_wallet_success', // ✅
    CONNECT_WALLET_SUCCESS_PHANTOM = 'phantom_connect_wallet_success', // ✅

    // farcaster
    FARCASTER_LOG_IN_SUCCESS = 'farcaster_log_in_success', // ✅
    FARCASTER_LOG_OUT_SUCCESS = 'farcaster_log_out_success', // ✅
    FARCASTER_ACCOUNT_DISCONNECT_SUCCESS = 'account_farcaster_disconnect_success',
    FARCASTER_POST_SEND_SUCCESS = 'farcaster_cast_send_success', // ✅
    FARCASTER_POST_LIKE_SUCCESS = 'farcaster_cast_like_success', // ✅
    FARCASTER_POST_UNLIKE_SUCCESS = 'farcaster_cast_unlike_success', // ✅
    FARCASTER_POST_REPLY_SUCCESS = 'farcaster_cast_reply_success', // ✅
    FARCASTER_POST_REPOST_SUCCESS = 'farcaster_cast_recast_success', // ✅
    FARCASTER_POST_UNDO_REPOST_SUCCESS = 'farcaster_cast_undo_recast_success', // ✅
    FARCASTER_POST_DELETE_SUCCESS = 'farcaster_cast_delete_success', // ✅
    FARCASTER_POST_QUOTE_SUCCESS = 'farcaster_cast_quote_success', // ✅
    FARCASTER_POST_SHARE_SUCCESS = 'farcaster_cast_share_success', // ✅
    FARCASTER_POST_BOOKMARK_SUCCESS = 'farcaster_cast_bookmark_success', // ✅
    FARCASTER_POST_UNBOOKMARK_SUCCESS = 'farcaster_cast_unbookmark_success', // ✅
    FARCASTER_POST_COLLECT_SUCCESS = 'farcaster_cast_collect_success', // ✅
    FARCASTER_PROFILE_FOLLOW_SUCCESS = 'farcaster_follow_success', // ✅
    FARCASTER_PROFILE_UNFOLLOW_SUCCESS = 'farcaster_unfollow_success', // ✅
    FARCASTER_SIGNUP_ENTRY_CLICK = 'farcaster_sign_up_click',
    FARCASTER_ACCOUNT_CREATE_SUCCESS = 'farcaster_sign_up_success',
    FARCASTER_LOGIN_FIRST_TIME = 'farcaster_first_time_click',
    FARCASTER_LOGIN_RECONNECT = 'farcaster_signed_in_before_click',
    FARCASTER_LOGIN_VIEW_OPEN = 'farcaster_login_view_open',
    FARCASTER_LOGIN_ABANDON = 'farcaster_login_abandon',

    // lens
    LENS_ACCOUNT_LOG_IN_SUCCESS = 'lens_log_in_success', // ✅
    LENS_ACCOUNT_LOG_OUT_SUCCESS = 'lens_log_out_success', // ✅
    LENS_ACCOUNT_DISCONNECT_SUCCESS = 'account_lens_disconnect_success',
    LENS_POST_SEND_SUCCESS = 'lens_post_send_success', // ✅
    LENS_POST_LIKE_SUCCESS = 'lens_post_like_success', // ✅
    LENS_POST_UNLIKE_SUCCESS = 'lens_post_unlike_success', // ✅
    LENS_POST_REPLY_SUCCESS = 'lens_post_reply_success', // ✅
    LENS_POST_REPOST_SUCCESS = 'lens_post_repost_success', // ✅
    LENS_POST_UNDO_REPOST_SUCCESS = 'lens_post_unmirror_success', // ✅
    LENS_POST_DELETE_SUCCESS = 'lens_post_delete_success', // ✅
    LENS_POST_QUOTE_SUCCESS = 'lens_post_quote_success', // ✅
    LENS_POST_SHARE_SUCCESS = 'lens_post_share_success', // ✅
    LENS_POST_BOOKMARK_SUCCESS = 'lens_post_bookmark_success', // ✅
    LENS_POST_UNBOOKMARK_SUCCESS = 'lens_post_unbookmark_success', // ✅
    LENS_POST_COLLECT_SUBMIT = 'lens_post_collect_submit', // ✅
    LENS_POST_COLLECT_SUCCESS = 'lens_post_collect_success', // ✅
    LENS_PROFILE_FOLLOW_SUCCESS = 'lens_follow_success', // ✅
    LENS_PROFILE_UNFOLLOW_SUCCESS = 'lens_unfollow_success', // ✅
    LENS_PROFILE_SUPER_FOLLOW_SUBMIT = 'lens_superfollow_submit', // ✅
    LENS_PROFILE_SUPER_FOLLOW_SUCCESS = 'lens_superfollow_success', // ✅
    LENS_SIGNUP_ENTRY_CLICK = 'lens_sign_up_click',
    LENS_ACCOUNT_CREATE_SUCCESS = 'lens_sign_up_success',
    LENS_BIND_MANAGER_SUCCESS = 'lens_auto_login_set_success',

    // x
    X_ACCOUNT_LOG_IN_SUCCESS = 'x_log_in_success', // ✅
    X_ACCOUNT_LOG_OUT_SUCCESS = 'x_log_out_success', // ✅
    X_ACCOUNT_DISCONNECT_SUCCESS = 'account_x_disconnect_success',
    X_POST_SEND_SUCCESS = 'x_post_send_success', // ✅
    X_POST_LIKE_SUCCESS = 'x_post_like_success', // ✅
    X_POST_UNLIKE_SUCCESS = 'x_post_unlike_success', // ✅
    X_POST_REPLY_SUCCESS = 'x_post_reply_success', // ✅
    X_POST_REPOST_SUCCESS = 'x_post_repost_success', // ✅
    X_POST_UNDO_REPOST_SUCCESS = 'x_post_undo_repost_success', // ✅
    X_POST_DELETE_SUCCESS = 'x_post_delete_success', // ✅
    X_POST_QUOTE_SUCCESS = 'x_post_quote_success', // ✅
    X_POST_SHARE_SUCCESS = 'x_post_share_success', // ✅
    X_POST_BOOKMARK_SUCCESS = 'x_post_bookmark_success', // ✅
    X_POST_UNBOOKMARK_SUCCESS = 'x_post_unbookmark_success', // ✅
    X_POST_COLLECT_SUCCESS = 'x_post_collect_success', // ✅
    X_PROFILE_FOLLOW_SUCCESS = 'x_follow_success', // ✅
    X_PROFILE_UNFOLLOW_SUCCESS = 'x_unfollow_success', // ✅
    X_PROFILE_SUPER_FOLLOW_SUCCESS = 'x_superfollow_success', // ✅

    // bsky
    BSKY_ACCOUNT_LOG_IN_SUCCESS = 'bsky_log_in_success', // ✅
    BSKY_ACCOUNT_LOG_OUT_SUCCESS = 'bsky_log_out_success', // ✅
    BSKY_ACCOUNT_DISCONNECT_SUCCESS = 'account_bsky_disconnect_success',
    BSKY_POST_SEND_SUCCESS = 'bsky_post_send_success', // ✅
    BSKY_POST_LIKE_SUCCESS = 'bsky_post_like_success', // ✅
    BSKY_POST_UNLIKE_SUCCESS = 'bsky_post_unlike_success', // ✅
    BSKY_POST_REPLY_SUCCESS = 'bsky_post_reply_success', // ✅
    BSKY_POST_REPOST_SUCCESS = 'bsky_post_repost_success', // ✅
    BSKY_POST_UNDO_REPOST_SUCCESS = 'bsky_post_undo_repost_success', // ✅
    BSKY_POST_DELETE_SUCCESS = 'bsky_post_delete_success', // ✅
    BSKY_POST_QUOTE_SUCCESS = 'bsky_post_quote_success', // ✅
    BSKY_POST_SHARE_SUCCESS = 'bsky_post_share_success', // ✅
    BSKY_POST_BOOKMARK_SUCCESS = 'bsky_post_bookmark_success', // ✅
    BSKY_POST_UNBOOKMARK_SUCCESS = 'bsky_post_unbookmark_success', // ✅
    BSKY_POST_COLLECT_SUCCESS = 'bsky_post_collect_success', // ✅
    BSKY_PROFILE_FOLLOW_SUCCESS = 'bsky_follow_success', // ✅
    BSKY_PROFILE_UNFOLLOW_SUCCESS = 'bsky_unfollow_success', // ✅
    BSKY_PROFILE_SUPER_FOLLOW_SUCCESS = 'bsky_superfollow_success', // ✅

    // orb
    ORB_LOGIN_IN_CLICK = 'orb_log_in_click',
    ORB_LOGIN_IN_SUCCESS = 'orb_log_in_success',

    // sign-in flow (FW-8177): fired on login success or bind-after-login success per channel
    SIGN_IN_FIREFLY_APP_SUCCESS = 'signin_firefly_app_success',
    SIGN_IN_ORB_APP_SUCCESS = 'signin_orb_app_success',
    SIGN_IN_GOOGLE_SUCCESS = 'signin_google_success',
    SIGN_IN_EMAIL_SUCCESS = 'signin_email_success',
    SIGN_IN_APPLE_SUCCESS = 'signin_apple_success',
    SIGN_IN_TG_SUCCESS = 'signin_tg_success',
    SIGN_IN_X_SUCCESS = 'signin_x_success',
    SIGN_IN_LENS_SUCCESS = 'signin_lens_success',
    SIGN_IN_FAR_SUCCESS = 'signin_far_success',
    SIGN_IN_BSKY_SUCCESS = 'signin_bsky_success',

    // wallet
    WALLET_FOLLOW_SUCCESS = 'wallet_follow_success',
    WALLET_UNFOLLOW_SUCCESS = 'wallet_unfollow_success',

    // apple
    APPLE_ACCOUNT_LOG_IN_SUCCESS = 'apple_log_in_success',
    APPLE_ACCOUNT_LOG_OUT_SUCCESS = 'apple_log_out_success',
    APPLE_ACCOUNT_DISCONNECT_SUCCESS = 'apple_disconnect_success',

    // google
    GOOGLE_ACCOUNT_LOG_IN_SUCCESS = 'google_log_in_success',
    GOOGLE_ACCOUNT_LOG_OUT_SUCCESS = 'google_log_out_success',
    GOOGLE_ACCOUNT_DISCONNECT_SUCCESS = 'google_disconnect_success',

    // telegram
    TELEGRAM_ACCOUNT_LOG_IN_SUCCESS = 'telegram_log_in_success',
    TELEGRAM_ACCOUNT_LOG_OUT_SUCCESS = 'telegram_log_out_success',
    TELEGRAM_ACCOUNT_DISCONNECT_SUCCESS = 'telegram_disconnect_success',

    EMAIL_ACCOUNT_LOG_IN_SUCCESS = 'email_log_in_success',
    EMAIL_ACCOUNT_LOG_OUT_SUCCESS = 'email_log_out_success',
    EMAIL_ACCOUNT_DISCONNECT_SUCCESS = 'email_disconnect_success',

    // activity
    EVENT_SHARE_CLICK = 'event_share_click',
    EVENT_CONNECT_WALLET_SUCCESS = 'event_connect_wallet_success',
    EVENT_CHANGE_WALLET_SUCCESS = 'event_change_wallet_success',
    EVENT_CLAIM_BASIC_SUCCESS = 'event_claim_basic_success',
    EVENT_CLAIM_PREMIUM_SUCCESS = 'event_claim_premium_success',

    // swap
    EVENT_LIKE_SWAP_CLICK = 'swap_like_success',
    EVENT_SWAP_DETAIL_CLICK = 'swap_detail_click',
    EVENT_SWAP_COPY_TRADE_CLICK = 'swap_copy_trade_click',
    EVENT_SWAP_SUBMIT = 'swap_submit',
    EVENT_SWAP_SUCCESS = 'swap_success',
    EVENT_BRIDGE_SUBMIT = 'bridge_submit',
    EVENT_BRIDGE_SUCCESS = 'bridge_success',
    EVENT_SWAP_SKIP_REVIEWS_DISABLE = 'swap_skip_reviews_disable',
    EVENT_SWAP_CUSTOM_SLIPPAGE = 'swap_custom_slippage',

    // home tab
    EVENT_FOLLOWING_POSTS_CLICK = 'following_posts_click',
    EVENT_FOLLOWING_PREDICTIONS_CLICK = 'following_predictions_click',
    EVENT_FOLLOWING_ACTIVITIES_CLICK = 'following_activities_click',
    EVENT_FOLLOWING_SWAP_CLICK = 'following_swap_click',
    EVENT_FOR_YOU_POSTS_CLICK = 'for_you_posts_click',
    EVENT_FOR_YOU_SWAP_CLICK = 'for_you_swap_click',
    EVENT_FOR_YOU_PREDICTIONS_CLICK = 'for_you_predictions_click',
    EVENT_FOR_YOU_ACTIVITIES_CLICK = 'for_you_activities_click',
    EVENT_EXPLORE_PREDICTIONS_CLICK = 'explore_predictions_click',
    EVENT_EXPLORE_PREDICTIONS_CATEGORY_CLICK = 'explore_predictions_category_click',
    EVENT_SEARCH_PREDICTIONS_CLICK = 'search_predictions_click',

    // token
    TOKEN_BOOKMARK_CLICK = 'token_bookmark_click',
    BOOKMARK_TOKEN_VIEW = 'token_bookmark_view',
    TOKEN_DETAIL_KLINE_CLICK = 'token_detail_kline_click',
    TOKEN_DETAIL_SWAP_CLICK = 'token_detail_swap_click',
    TOKEN_DETAIL_HOLDERS_CLICK = 'token_detail_holders_click',
    TOKEN_DETAIL_TRANSACTIONS_CLICK = 'token_detail_transactions_click',
    TOKEN_DETAIL_PROFILE_CLICK = 'token_detail_profile_click',
    TOKEN_DETAIL_POSTS_CLICK = 'token_detail_posts_click',

    // channel
    FARCASTER_CHANNEL_JOIN_SUCCESS = 'farcaster_channel_join_success',
    FARCASTER_CHANNEL_LEAVE_SUCCESS = 'farcaster_channel_leave_success',
    CHANNEL_JOIN_ON_LENS_SUCCESS = 'lens_group_join_success',
    CHANNEL_LEAVE_ON_LENS_SUCCESS = 'lens_group_leave_success',
    CHANNEL_ADD_ON_BSKY_SUCCESS = 'bsky_feed_add_success',
    CHANNEL_REMOVE_ON_BSKY_SUCCESS = 'bsky_feed_remove_success',

    // filter tab
    POSTS_FILTER_CHANGE = 'tab_social_filter_click',
    CHAIN_FILTER_CHANGE = 'tab_chain_filter_click',
    TYPE_FILTER_CHANGE = 'tab_type_filter_click',
    QUALITY_FILTER_OFF = 'tab_quality_filter_off_click',
    ACTIVITIES_FILTER_CHANGE = 'tab_platform_filter_click',

    // firefly wallet
    FIREFLY_WALLET_OPEN_SUCCESS = 'Firefly_wallet_open_success',
    FIREFLY_WALLET_RECEIVE_CLICK = 'Firefly_wallet_receive_click',
    FIREFLY_WALLET_SEND_CLICK = 'Firefly_wallet_send_click',
    FIREFLY_WALLET_SWAP_CLICK = 'Firefly_wallet_swap_click',
    FIREFLY_WALLET_CHAIN_FILTER_CLICK = 'Firefly_wallet_chain_filter_click',
    FIREFLY_WALLET_TOKENS_TAB_CLICK = 'Firefly_wallet_tokens_tab_click',
    FIREFLY_WALLET_TRANSACTIONS_TAB_CLICK = 'Firefly_wallet_transactions_tab_click',
    FIREFLY_WALLET_SEND_SUCCESS = 'Firefly_wallet_send_success',
    FIREFLY_WALLET_TRANSACTION_CALL = 'Firefly_wallet_transaction_call',
    // GA4 keeps 40 characters. The previous name was 41, so BigQuery stored it as "...succes".
    FIREFLY_WALLET_TRANSACTION_SUBMIT_SUCCESS = 'Firefly_wallet_txn_submit_success',
    FIREFLY_WALLET_SEND_RECIPIENT_SELECT = 'Firefly_wallet_send_recipient_select',
    FIREFLY_WALLET_SEND_RECIPIENT_CHANGE_WALLET_CLICK = 'Firefly_wallet_send_recipient_change_wallet_click',
    FIREFLY_WALLET_SEND_RECIPIENT_WALLET_CHANGE = 'Firefly_wallet_send_recipient_wallet_change',
    // Captured by the wallet iframe and forwarded through the wallet-telemetry bridge.
    FIREFLY_WALLET_TRANSFER_SUBMIT_CLICK = 'Firefly_wallet_transfer_submit_click',

    NEW_NOTIFICATION_CLICK = 'notification_update_click',

    // polymarket
    PROFILE_POLYMARKET_LINK_CLICK = 'profile_wallet_bets_click',
    // GA4 keeps 40 characters. The previous name was 41, so BigQuery stored it as "...succes".
    POLYMARKET_EVENT_ADD_TO_FAVORITES_SUCCESS = 'polymarket_event_add_to_favorite_success',
    POLYMARKET_EVENT_OPEN_SUCCESS = 'polymarket_event_open_success',
    POLYMARKET_CATEGORY_VIEW = 'polymarket_category_view',
    POLYMARKET_EVENT_TAB_CLICK = 'polymarket_event_tab_click',
    POLYMARKET_EVENT_MARKET_CLICK = 'polymarket_event_market_click',
    POLYMARKET_EVENT_TOP_HOLDER_CHANGE_MARKET_CLICK = 'polymarket_event_top_holder_change_market_click',
    POLYMARKET_EVENT_TRADES_TAB_CLICK = 'polymarket_event_trades_tab_click',
    POLYMARKET_PROFILE_POSITIONS_EVENT_CLICK = 'polymarket_profile_positions_event_click',
    POLYMARKET_PROFILE_TRADES_EVENT_CLICK = 'polymarket_profile_trades_event_click',
    POLYMARKET_SEARCH_EVENT_CLICK = 'polymarket_search_event_click',
    POLYMARKET_PROFILE_FOLLOW_CLICK = 'polymarket_profile_follow_click',

    // polymarket exploration & detail page
    POLYMARKET_HOME_CATEGORY_CLICK = 'polymarket_home_category_click',
    POLYMARKET_HOME_SPORT_TYPE_CLICK = 'polymarket_home_sport_type_click',
    POLYMARKET_SEARCH_TOPIC_CLICK = 'polymarket_search_topic_click',
    POLYMARKET_EVENT_CRYPTO_RECURRENCE_CLICK = 'polymarket_event_crypto_recurrence_click',
    POLYMARKET_EVENT_CHART_CHANGE = 'polymarket_event_chart_change',
    POLYMARKET_EVENT_MARKET_OPTION_CLICK = 'polymarket_event_market_option_click',
    POLYMARKET_EVENT_STATS_OPTION_CLICK = 'polymarket_event_stats_option_click',
    POLYMARKET_EVENT_STEAM_OPTION_CLICK = 'polymarket_event_steam_option_click',
    POLYMARKET_ORDER_CLICK = 'polymarket_order_click',
    POLYMARKET_EVENT_TRADES_PROFILE_CLICK = 'polymarket_event_trades_profile_click',

    // bets wallet
    BETS_ACCOUNT_OPEN_SUCCESS = 'bets_account_open_success',
    BETS_ADD_FUNDS_OPEN_SUCCESS = 'bets_add_funds_open_success',
    BETS_ADD_FUNDS_CLICK = 'bets_add_funds_click',
    BETS_WITHDRAW_FUNDS_OPEN_SUCCESS = 'bets_withdraw_funds_open_success',
    BETS_WITHDRAW_FUNDS_CLICK = 'bets_withdraw_funds_click',
    BETS_POSITIONS_LIST_OPEN_SUCCESS = 'bets_positions_list_open_success',
    BETS_ORDERS_LIST_OPEN_SUCCESS = 'bets_orders_list_open_success',
    BETS_ORDER_CANCEL_CLICK = 'bets_order_cancel_click',
    BETS_ORDER_CANCEL_CONFIRM_CLICK = 'bets_order_cancel_confirm_click',
    BETS_POSITION_CLOSE_OPEN_SUCCESS = 'bets_position_close_open_success',
    BETS_POSITION_CLOSE_CLICK = 'bets_position_close_click',
    BETS_CLAIM_PROCEEDS_OPEN_SUCCESS = 'bets_claim_proceeds_open_success',
    BETS_CLAIM_PROCEEDS_CLICK = 'bets_claim_proceeds_click',
    BETS_AUTO_REDEEM_OPEN_SUCCESS = 'bets_auto_redeem_open_success',
    BETS_AUTO_REDEEM_CLICK = 'bets_auto_redeem_click',
    BETS_EXPLORE_BETS_OPEN_SUCCESS = 'bets_explore_bets_open_success',
    BETS_RECENT_ACTIVITY_OPEN_SUCCESS = 'bets_recent_activity_open_success',
    BETS_MARKET_BUY_OPEN_SUCCESS = 'bets_market_buy_open_success',
    BETS_MARKET_BUY_CLICK = 'bets_market_buy_click',
    BETS_MARKET_ORDER_TYPE_CHANGE_CLICK = 'bets_market_order_type_change_click',
    BETS_MARKET_QUICK_BUY_OPEN_SUCCESS = 'bets_market_quick_buy_open_success',
    BETS_MARKET_QUICK_BUY_CONFIRM_CLICK = 'bets_market_quick_buy_confirm_click',
    BETS_LIMIT_EXPIRATION_CLICK = 'bets_limit_expiration_click',
    BETS_POSITION_SELL_OPEN_SUCCESS = 'bets_position_sell_open_success',
    BETS_MARKET_SELL_CLICK = 'bets_market_sell_click',
    BETS_LEADERBOARD_OPEN_SUCCESS = 'bets_leaderboard_open_success',
    BETS_VIEW_PRIVATE_KEY_PANEL_OPEN = 'bets_view_private_key_panel_open',
    BETS_SHOW_PRIVATE_KEY = 'bets_show_private_key',
    BETS_PRIVATE_KEY_COPY_CLICK = 'bets_private_key_copy_click',
    BETS_DEPOSIT_VIA_CRYPTO_CLICK = 'bets_deposit_via_crypto_click',
    BETS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN = 'bets_deposit_via_crypto_change_chain',
    BETS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN = 'bets_deposit_via_crypto_change_token',
    BETS_MARKET_AMOUNT_INPUT = 'bets_market_amount_input',
    BETS_DEPOSIT_GATE_VIEW = 'bets_deposit_gate_view',
    BETS_DEPOSIT_GATE_CLICK = 'bets_deposit_gate_click',
    BETS_DEPOSIT_GATE_SUCCESS = 'bets_deposit_gate_success',
    BETS_MARKET_BUY_SUCCESS = 'bets_market_buy_success',

    // perps
    PERPS_CLICK = 'perps_click',
    PERPS_ACCOUNT_OPEN_SUCCESS = 'perps_account_open_success',
    PERPS_MARKET_OPEN_SUCCESS = 'perps_market_open_success',
    PERPS_CHART_CHANGE = 'perps_chart_change',
    PERPS_ADD_FUNDS_OPEN_SUCCESS = 'perps_add_funds_open_success',
    PERPS_ADD_FUNDS_CLICK = 'perps_add_funds_click',
    PERPS_DEPOSIT_VIA_CRYPTO_CLICK = 'perps_deposit_via_crypto_click',
    PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN = 'perps_deposit_via_crypto_change_chain',
    PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN = 'perps_deposit_via_crypto_change_token',
    PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS = 'perps_withdraw_funds_open_success',
    PERPS_WITHDRAW_FUNDS_CLICK = 'perps_withdraw_funds_click',
    PERPS_POSITIONS_LIST_OPEN_SUCCESS = 'perps_positions_list_open_success',
    PERPS_ORDERS_LIST_OPEN_SUCCESS = 'perps_orders_list_open_success',
    PERPS_TRADING_HISTORY_OPEN_SUCCESS = 'perps_trading_history_open_success',
    PERPS_ACCOUNT_ACTIVITIES_OPEN_SUCCESS = 'perps_account_activities_open_success',
    PERPS_POSITION_MARGIN_CLICK = 'perps_position_margin_click',
    PERPS_POSITION_MARGIN_CONFIRM = 'perps_position_margin_confirm',
    PERPS_POSITION_TPSL_CLICK = 'perps_position_TPSL_click',
    PERPS_POSITION_TPSL_CONFIRM = 'perps_position_TPSL_confirm',
    PERPS_POSITION_MARKET_CLOSE_CLICK = 'perps_position_market_close_click',
    PERPS_POSITION_MARKET_CLOSE_CONFIRM = 'perps_position_market_close_confirm',
    PERPS_POSITION_LIMIT_CLOSE_CLICK = 'perps_position_limit_close_click',
    PERPS_POSITION_LIMIT_CLOSE_CONFIRM = 'perps_position_limit_close_confirm',
    PERPS_ORDERS_CANCEL_CLICK = 'perps_orders_cancel_click',
    PERPS_ORDERS_CANCEL_CONFIRM = 'perps_orders_cancel_confirm',
    PERPS_ORDERS_CANCEL_ALL_CLICK = 'perps_orders_cancel_all_click',
    PERPS_ORDERS_CANCEL_ALL_CONFIRM = 'perps_orders_cancel_all_confirm',
    PERPS_POSITIONS_CLOSE_ALL_CLICK = 'perps_positions_close_all_click',
    PERPS_POSITIONS_CLOSE_ALL_CONFIRM = 'perps_positions_close_all_confirm',
    PERPS_MARKET_BUY_OPEN_SUCCESS = 'perps_market_buy_open_success',
    PERPS_MARKET_BUY_CLICK = 'perps_market_buy_click',
    PERPS_MARKET_SELL_OPEN_SUCCESS = 'perps_market_sell_open_success',
    PERPS_MARKET_SELL_CLICK = 'perps_market_sell_click',
    PERPS_ORDER_TYPE_CHANGE_CLICK = 'perps_order_type_change_click',
    PERPS_ORDER_AMOUNT_INPUT = 'perps_order_amount_input',
    PERPS_DEPOSIT_GATE_VIEW = 'perps_deposit_gate_view',
    PERPS_DEPOSIT_GATE_CLICK = 'perps_deposit_gate_click',
    PERPS_DEPOSIT_GATE_SUCCESS = 'perps_deposit_gate_success',
    PERPS_ORDER_SUCCESS = 'perps_order_success',
    PERPS_FIRST_PRICE = 'perps_first_price',
    // Captured by the wallet iframe and forwarded through the wallet-telemetry bridge.
    PERPS_ACCOUNT_MODE_RESOLVED = 'perps_account_mode_resolved',

    // cards (Renaiss gacha)
    CARDS_CLICK = 'cards_click',
    CARDS_PACK_CLICK = 'cards_pack_click',
    CARDS_RIP_CLICK = 'cards_rip_click',
    CARDS_RIP_SUCCESS = 'cards_rip_success',
    CARDS_RIP_FAILED = 'cards_rip_failed',
    CARDS_BUYBACK_ACCEPT = 'cards_buyback_accept',
    CARDS_DEPOSIT_CLICK = 'cards_deposit_click',
    // cards events sent from the wallet iframe (FW-8222)
    CARDS_ACCOUNT_OPEN_SUCCESS = 'cards_account_open_success',
    CARDS_TAB_OPEN_SUCCESS = 'cards_tab_open_success',
    CARDS_EXPLORE_CLICK = 'cards_explore_click',
    CARDS_BUYBACK_ACCEPT_CLICK = 'cards_buyback_accept_click',
    CARDS_BUYBACK_ACCEPT_SUCCESS = 'cards_buyback_accept_success',
    CARDS_DEPOSIT_SUCCESS = 'cards_deposit_success',
    CARDS_WITHDRAW_CLICK = 'cards_withdraw_click',
    CARDS_WITHDRAW_SUCCESS = 'cards_withdraw_success',

    // SuperFortune ("fortune-telling predictions") on FIFA World Cup game detail
    BETS_SUPERFORTUNE_CLICK = 'bets_superfortune_click',
    BETS_SUPERFORTUNE_JUMP = 'bets_superfortune_jump',
    BETS_SUPERFORTUNE_DOWNLOAD = 'bets_superfortune_download',
    BETS_SUPERFORTUNE_SHARE = 'bets_superfortune_share',

    // bookmarks tab click
    BOOKMARK_FARCASTER_TAB_CLICK = 'bookmark_farcaster_click',
    BOOKMARK_LENS_TAB_CLICK = 'bookmark_lens_click',
    BOOKMARK_BSKY_TAB_CLICK = 'bookmark_bsky_click',
    BOOKMARK_PREDICTIONS_TAB_CLICK = 'bookmark_predictions_click',
    BOOKMARK_ARTICLE_TAB_CLICK = 'bookmark_article_click',
    BOOKMARK_DAO_TAB_CLICK = 'bookmark_dao_click',

    // notifications tab click
    NOTIFICATION_ALL_TAB_CLICK = 'notification_all_click',
    NOTIFICATION_X_TAB_CLICK = 'notification_X_click',
    NOTIFICATION_LENS_TAB_CLICK = 'notification_lens_click',
    NOTIFICATION_FARCASTER_TAB_CLICK = 'notification_farcaster_click',
    NOTIFICATION_BSKY_TAB_CLICK = 'notification_bsky_click',
    NOTIFICATION_ME_TAB_CLICK = 'notification_me_click',
    NOTIFICATION_REACTIONS_TAB_CLICK = 'notification_reactions_click',
    NOTIFICATION_FIREFLY_TAB_CLICK = 'notification_firefly_click',
    NOTIFICATION_TRADES_TAB_CLICK = 'notification_trades_click',

    // profile wallet tabs
    PROFILE_WALLET_ACTIVITIES_TAB_CLICK = 'profile_wallet_activities_click',
    PROFILE_WALLET_TRANSACTIONS_TAB_CLICK = 'profile_wallet_txn_click',
    PROFILE_WALLET_PREDICTIONS_TAB_CLICK = 'profile_wallet_predictions_click',
    PROFILE_WALLET_COLLECTIONS_TAB_CLICK = 'profile_wallet_collections_click',

    // profile account switching
    PROFILE_X_ACCOUNT_CLICK = 'profile_x_account_click',
    PROFILE_LENS_ACCOUNT_CLICK = 'profile_lens_account_click',
    PROFILE_FARCASTER_ACCOUNT_CLICK = 'profile_farcaster_account_click',
    PROFILE_BSKY_ACCOUNT_CLICK = 'profile_bsky_account_click',
    PROFILE_WALLET_ACCOUNT_CLICK = 'profile_wallet_account_click',

    // profile content tabs
    PROFILE_X_TAB_CLICK = 'profile_x_tab_click',
    PROFILE_LENS_TAB_CLICK = 'profile_lens_tab_click',
    PROFILE_FARCASTER_TAB_CLICK = 'profile_farcaster_tab_click',
    PROFILE_BSKY_TAB_CLICK = 'profile_bsky_tab_click',

    // profile polymarket clicks
    PROFILE_WALLET_POLYMARKET_PROFILE_CLICK = 'profile_wallet_polymarket_profile_click',
}

interface Event {
    type: EventType;
    // bypassing the type check
    parameters: {};
}

interface Exception {
    type: ExceptionType;
    error: Error;
}

export type AccountPairs = Array<[string, string]>; // [id, handle]

export const enum FarcasterLoginType {
    Reconnect = 'Reconnect',
    NewConnect = 'NewConnect',
    Wallet = 'Wallet',
}

export type FrameActionType = 'click' | 'buy' | 'mint' | 'others';

export interface FarcasterEventParameters {
    firefly_account_id: string;
    farcaster_handle: string;
    farcaster_id: string;
    target_farcaster_id?: string;
    target_farcaster_handle?: string;
}

export interface FarcasterPostEventParameters extends FarcasterEventParameters {
    target_farcaster_cast_id: string;
    is_self: boolean;
}

export interface LensEventParameters {
    firefly_account_id: string;
    lens_id: string;
    lens_handle: string;
    target_lens_id: string;
    target_lens_handle: string;
}

export interface LensPostEventParameters extends LensEventParameters {
    target_lens_post_id: string;
    is_self: boolean;
}

export interface TwitterEventParameters {
    firefly_account_id: string;
    x_id: string;
    x_handle: string;
    target_x_id: string;
    target_x_handle: string;
}

export interface TwitterPostEventParameters extends TwitterEventParameters {
    target_x_post_id: string;
    is_self: boolean;
}

export interface BskyEventParameters {
    firefly_account_id: string;
    bsky_id: string;
    bsky_handle: string;
    target_bsky_id: string;
    target_bsky_handle: string;
}

interface BskyPostEventParameters extends BskyEventParameters {
    target_bsky_post_id: string;
    is_self: boolean;
}

interface WalletEventBaseParameters {
    firefly_account_id: string;
    wallet_type?: 'evm' | 'solana' | 'unknown';
    wallet_address?: string;
    wallet_app_name?: string;
}

export interface WalletEventParameters extends Exclude<WalletEventBaseParameters, 'wallet_type'> {
    wallet_type: 'evm' | 'solana' | 'unknown';
    wallet_address: string;
    wallet_name: string;
}

interface ActivityWalletEventParameters extends WalletEventParameters {
    activity: string;
}

interface LuckyDropEventParameters extends WalletEventParameters {
    lucky_drop_id: string;
    amount: string;
    currency: string;
    amount_usd?: number;
    winners: number;
    distribution_rule: 'random' | 'equal';
    chain_id: string;
    chain_name: string;
    free_gas: boolean;
}

interface ConnectWalletEventParameters extends WalletEventParameters {
    click_location: ClickOrigin;
    click_time: number;
    connect_success_time: number;
    connect_duration: number;
}

interface PolymarketProfileClickParams {
    target_proxy_wallet_address: string;
    target_wallet_address?: string;
    is_firefly_user: boolean;
    target_firefly_account_id?: string;
    target_polymarket_name?: string;
}

export interface ComposeEventParameters {
    firefly_account_id: string;

    // lens
    include_lens_post: boolean;
    lens_id?: string;
    lens_handle?: string;
    lens_post_ids?: string[];

    // farcaster
    include_farcaster_cast: boolean;
    farcaster_id?: string;
    farcaster_handle?: string;
    farcaster_cast_ids?: string[];

    // twitter
    include_x_post: boolean;
    x_id?: string;
    x_handle?: string;
    x_post_ids?: string[];

    include_bsky_post: boolean;
    bsky_id?: string;
    bsky_handle?: string;
    bsky_post_ids?: string[];

    // thread
    is_thread: boolean;

    // cross quote
    is_cross_quote: boolean;

    // draft
    is_draft: boolean;
    draft_id?: string;

    // schedule
    is_scheduled: boolean;
    schedule_id?: string;

    // rp
    include_lucky_drop: boolean;
    lucky_drop_ids?: string[];

    // poll
    include_poll: boolean;
    poll_id?: string;

    include_x_poll: boolean;
    x_poll_id?: string;

    include_lens_poll: boolean;
    lens_poll_id?: string;

    include_farcaster_poll: boolean;
    farcaster_poll_id?: string;

    // flags
    include_image: boolean;
    include_video: boolean;
}

export interface Events extends Record<EventId, Event> {
    [EventId.PAGE_LOAD_SHARE_ID_DETECTED]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CHAT_ENTRY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            /** The client tool attached, e.g. `@firefly/social-post`. */
            tool: string;
            /** Preset index, or `custom` for "Ask anything". */
            preset: string;
        };
    };
    [EventId.SIGNUP_BANNER_EXPOSE]: {
        type: EventType.Access;
        parameters: {
            cta: 'signup';
            /** The page kind the banner was shown on, e.g. `profile`, `post`, `discover`. */
            page: string;
            /** The source segment of a profile or post URL. */
            source?: string;
        };
    };
    [EventId.SIGNUP_BANNER_CLICK]: {
        type: EventType.Interact;
        parameters: {
            /** Which CTA of the banner was clicked: signing up, or downloading the app. */
            cta: 'signup' | 'download';
            page: string;
            source?: string;
        };
    };
    [EventId.PENDING_FOLLOW_COMPLETE]: {
        type: EventType.Interact;
        parameters: {
            /** The source of the profile that was followed. */
            source: string;
        };
    };
    [EventId.SIGNUP_FLOW_COMPLETE]: {
        type: EventType.Access;
        parameters: {
            /** How the flow ended: a new identity celebrated, a returning user welcomed, or straight back to the site. */
            outcome: 'identity_active' | 'welcome_back' | 'redirect';
            is_new: boolean;
            /** The steps the flow showed, comma-joined in order. */
            steps: string;
            steps_count: number;
            /** Milliseconds from the post-login checks starting to the flow ending. */
            duration_ms: number;
        };
    };
    [EventId.EMAIL_REMINDER_EXPOSE]: {
        type: EventType.Access;
        parameters: {};
    };
    [EventId.EMAIL_REMINDER_CLICK]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.ACTIVATION_GUIDE_EXPOSE]: {
        type: EventType.Access;
        parameters: {
            /** Whether the engage step (post, like or comment) was already done when the card showed. */
            step_engage_done: boolean;
            /** Whether the prediction step (a market detail opened) was already done when the card showed. */
            step_prediction_done: boolean;
        };
    };
    [EventId.ACTIVATION_GUIDE_STEP_COMPLETE]: {
        type: EventType.Interact;
        parameters: {
            /** Which step of the guide was completed. */
            step: 'engage' | 'prediction';
        };
    };
    [EventId.ACTIVATION_GUIDE_COMPLETE]: {
        type: EventType.Interact;
        parameters: {
            /** Milliseconds from signup seeding the guide to both steps being done. */
            duration_ms: number;
        };
    };
    [EventId.ACTIVATION_GUIDE_DISMISS]: {
        type: EventType.Interact;
        parameters: {
            /** Whether the engage step was done when the visitor closed the card. */
            step_engage_done: boolean;
            /** Whether the prediction step was done when the visitor closed the card. */
            step_prediction_done: boolean;
        };
    };
    [EventId.SHARE_ICON_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            cell_type: string;
        };
    };

    [EventId.ACCOUNT_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;

            // lens
            by_lens: boolean;
            lens_id?: string;
            lens_handle?: string;

            // farcaster
            by_farcaster: boolean;
            farcaster_id?: string;
            farcaster_handle?: string;

            // x
            by_x: boolean;
            x_id?: string;
            x_handle?: string;
        };
    };
    [EventId.ACCOUNT_LOG_OUT_ALL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PROFILE_EDIT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PROFILE_CHANGE_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            target_platform: ProfilePageSource;
            target_id: string;
        };
    };
    [EventId.PROFILE_EDIT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            change_avatar: boolean;
            change_nickname: boolean;
        };
    };
    [EventId.ACCOUNT_CONFLICT]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            conflict_firefly_account_id: string;
            continue_login: boolean;
        };
    };
    [EventId.ACCOUNT_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_accounts: AccountPairs;
            lens_accounts: AccountPairs;
            x_accounts: AccountPairs;
            bsky_accounts: AccountPairs;
        };
    };

    [EventId.ACCOUNT_CONFLICT_USE_YES]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            conflict_firefly_account_id: string;
        };
    };
    [EventId.ACCOUNT_CONFLICT_USE_NO]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            conflict_firefly_account_id: string;
        };
    };
    [EventId.ACCOUNT_BIND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            source: string;
        };
    };
    [EventId.ACCOUNT_BIND_CONFLICT]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            source: string;
            stage: 'precheck' | 'submit';
        };
    };
    [EventId.ACCOUNT_BIND_CONFLICT_ACTION]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            source: string;
            action: 'keep_current' | 'switch_account' | 'unbind_guide';
            session_retained: boolean;
        };
    };

    [EventId.CONNECT_WALLET_SUBMIT]: {
        type: EventType.Interact;
        parameters: Omit<ConnectWalletEventParameters, 'wallet_address' | 'connect_success_time' | 'connect_duration'>;
    };
    [EventId.CONNECT_WALLET_SUCCESS]: {
        type: EventType.Interact;
        parameters: ConnectWalletEventParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_METAMASK]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_RABBY]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_WALLET_CONNECT]: {
        type: EventType.Interact;
        parameters: ConnectWalletEventParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_COINBASE]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_BINANCE]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_OKX]: {
        type: EventType.Interact;
        parameters: ConnectWalletEventParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_ZERION]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_RAINBOW]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };
    [EventId.CONNECT_WALLET_SUCCESS_PHANTOM]: {
        type: EventType.Interact;
        parameters: WalletEventBaseParameters;
    };

    [EventId.COMPOSE_CROSS_POST_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: ComposeEventParameters;
    };
    [EventId.COMPOSE_SCHEDULED_POST_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            schedule_id: string;
            schedule_time: number;
            scheduled_time_utc: string; // mm-dd-yyyy hh:mm:ss(GMT+0)
        } & ComposeEventParameters;
    };
    [EventId.COMPOSE_SCHEDULED_POST_UPDATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            schedule_id: string;
            new_schedule_time: number;
            new_scheduled_time_utc: string; // mm-dd-yyyy hh:mm:ss(GMT+0)
        };
    };
    [EventId.COMPOSE_SCHEDULED_POST_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            schedule_id: string;
            schedule_time: number;
            scheduled_time_utc: string; // mm-dd-yyyy hh:mm:ss(GMT+0)
        };
    };
    [EventId.COMPOSE_DRAFT_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            draft_id: string;
            draft_time: number;
            draft_time_utc: string; // mm-dd-yyyy hh:mm:ss(GMT+0)
        } & ComposeEventParameters;
    };
    [EventId.COMPOSE_DRAFT_BUTTON_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.MUTE_ALL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.MUTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.UNMUTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TIPS_SEND_SUBMIT]: {
        type: EventType.Interact;
        parameters: {
            target_wallet_address: string; // address all lowercased
            target_firefly_account_id?: string;
            amount: string;
            currency: string;
            amount_usd?: number;
            chain_id: number;
            chain_name: string;
            is_custom_amount: boolean;
        } & WalletEventParameters;
    };
    [EventId.TIPS_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            target_wallet_address: string; // address all lowercased
            target_firefly_account_id?: string;
            amount: string;
            currency: string;
            amount_usd?: number;
            chain_id: number;
            chain_name: string;
            is_custom_amount: boolean;
        } & WalletEventParameters;
    };
    [EventId.TIPS_SWITCH_RECIPIENT]: {
        type: EventType.Interact;
        parameters: {
            target_firefly_account_id: string;
            target_wallet_address: string;
        };
    };
    [EventId.TIPS_SHARE_POST_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            target_firefly_account_id: string;
            transaction_id: string;
        };
    };
    [EventId.LUCKY_DROP_CREATE_SUBMIT]: {
        type: EventType.Interact;
        parameters: LuckyDropEventParameters;
    };
    [EventId.LUCKY_DROP_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: LuckyDropEventParameters;
    };
    [EventId.LUCKY_DROP_CLAIM_SUBMIT]: {
        type: EventType.Interact;
        parameters: LuckyDropEventParameters;
    };
    [EventId.LUCKY_DROP_CLAIM_SUCCESS]: {
        type: EventType.Interact;
        parameters: LuckyDropEventParameters;
    };
    [EventId.LUCKY_DROP_REFUND_SUBMIT]: {
        type: EventType.Interact;
        parameters: WalletEventParameters;
    };
    [EventId.LUCKY_DROP_REFUND_SUCCESS]: {
        type: EventType.Interact;
        parameters: WalletEventParameters;
    };
    [EventId.CREATE_ORB_POLL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            post_id: string;
        };
    };
    [EventId.CREATE_X_POLL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            poll_id: string;
        };
    };
    [EventId.CREATE_FAR_POLL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            poll_id: string;
        };
    };
    [EventId.SNAPSHOT_VOTE_SUBMIT]: {
        type: EventType.Interact;
        parameters: WalletEventParameters;
    };
    [EventId.SNAPSHOT_VOTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: WalletEventParameters;
    };
    [EventId.ARTICLE_COLLECT_SUBMIT]: {
        type: EventType.Interact;
        parameters: {
            article_id: string;
            free_mint: boolean;
        } & WalletEventParameters;
    };
    [EventId.ARTICLE_COLLECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            article_id: string;
            free_mint: boolean;
        } & WalletEventParameters;
    };
    [EventId.ARTICLE_BOOKMARK_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            article_id: string;
        };
    };
    [EventId.ARTICLE_LIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            article_id: string;
        };
    };
    [EventId.ARTICLE_SHARE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            article_id: string;
        };
    };
    [EventId.ARTICLE_VIEW_SOURCE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            article_id: string;
        };
    };
    [EventId.MIRROR_ARTICLE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PARAGRAPH_ARTICLE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.MATTERS_ARTICLE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.POST_FRAME_ACTION_CLICK]: {
        type: EventType.Interact;
        parameters: {
            frame_action: FrameActionType;
            frame_version: string;
            frame_url: string;
        } & WalletEventParameters;
    };
    [EventId.POST_FRAME_ACTION_SUBMIT]: {
        type: EventType.Interact;
        parameters: {
            frame_action: FrameActionType;
            frame_version: string;
            frame_url: string;
        } & WalletEventParameters;
    };
    [EventId.POST_FRAME_ACTION_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            frame_action: FrameActionType;
            frame_version: string;
            frame_url: string;
        } & WalletEventParameters;
    };
    [EventId.MINI_APP_FIREFLY_SIGN_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            frame_version: string;
            frame_url: string;
            mini_app_name: string;
        };
    };
    [EventId.MINI_APP_FIREFLY_WALLET_SIGN_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            frame_version: string;
            frame_url: string;
            mini_app_name: string;
        };
    };
    [EventId.MINI_APP_FARCASTER_SIGN_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            frame_version: string;
            frame_url: string;
            mini_app_name: string;
        };
    };
    [EventId.MINI_APP_AUTH_WALLET_SIGN_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            frame_version: string;
            frame_url: string;
            mini_app_name: string;
        };
    };

    // ----------------
    // farcaster
    // ----------------

    [EventId.FARCASTER_LOG_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            is_token_sync: boolean;
            farcaster_accounts: AccountPairs;
            login_type: FarcasterLoginType;
        };
    };
    [EventId.FARCASTER_LOGIN_VIEW_OPEN]: {
        type: EventType.Access;
        parameters: {
            /** The sign type the view opened with; `unknown` while the mobile flow picker is up. */
            sign_type: FarcasterSignType | 'unknown';
            is_mobile: boolean;
        };
    };
    [EventId.FARCASTER_LOGIN_ABANDON]: {
        type: EventType.Exit;
        parameters: {
            sign_type: FarcasterSignType | 'unknown';
            is_mobile: boolean;
        };
    };
    [EventId.FARCASTER_LOG_OUT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_id: string;
            farcaster_handle: string;
        };
    };
    [EventId.FARCASTER_ACCOUNT_DISCONNECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_id: string;
            farcaster_handle: string;
        };
    };
    [EventId.FARCASTER_POST_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            farcaster_cast_ids?: string[];
        } & ComposeEventParameters;
    };
    [EventId.FARCASTER_POST_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_id: string;
            farcaster_handle: string;
            farcaster_cast_id: string;
        };
    };
    [EventId.FARCASTER_POST_LIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_UNLIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_REPLY_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_UNDO_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_QUOTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_SHARE_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_POST_BOOKMARK_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterPostEventParameters;
    };
    [EventId.FARCASTER_PROFILE_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterEventParameters;
    };
    [EventId.FARCASTER_PROFILE_UNFOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: FarcasterEventParameters;
    };
    [EventId.FARCASTER_ACCOUNT_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            farcaster_handle: string;
            farcaster_id: string;
        };
    };

    // ----------------
    // lens
    // ----------------

    [EventId.LENS_ACCOUNT_LOG_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            is_token_sync: boolean;
            lens_accounts: AccountPairs;
            is_manager: boolean;
            privy_login_type?: 'refresh_page' | 'intercept_api';
        };
    };
    [EventId.LENS_ACCOUNT_LOG_OUT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_id: string;
            lens_handle: string;
        };
    };
    [EventId.LENS_ACCOUNT_DISCONNECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_id: string;
            lens_handle: string;
        };
    };
    [EventId.LENS_POST_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            lens_post_ids?: string[];
        } & ComposeEventParameters;
    };
    [EventId.LENS_POST_LIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_UNLIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_REPLY_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_UNDO_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_id: string;
            lens_handle: string;
            lens_post_id: string;
        };
    };
    [EventId.LENS_POST_QUOTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_SHARE_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_BOOKMARK_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_COLLECT_SUBMIT]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_POST_COLLECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensPostEventParameters;
    };
    [EventId.LENS_PROFILE_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensEventParameters;
    };
    [EventId.LENS_PROFILE_UNFOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensEventParameters;
    };
    [EventId.LENS_PROFILE_SUPER_FOLLOW_SUBMIT]: {
        type: EventType.Interact;
        parameters: LensEventParameters & WalletEventParameters;
    };
    [EventId.LENS_PROFILE_SUPER_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: LensEventParameters & WalletEventParameters;
    };
    [EventId.LENS_ACCOUNT_CREATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            lens_id: string;
            lens_handle: string;
        };
    };
    [EventId.LENS_BIND_MANAGER_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            lens_id: string;
            lens_handle: string;
        };
    };

    // ----------------
    // x
    // ----------------

    [EventId.X_ACCOUNT_LOG_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            is_token_sync: boolean;
            x_accounts: AccountPairs;
        };
    };
    [EventId.X_ACCOUNT_LOG_OUT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            x_id: string;
            x_handle: string;
        };
    };
    [EventId.X_ACCOUNT_DISCONNECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            x_id: string;
            x_handle: string;
        };
    };
    [EventId.X_POST_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            x_post_ids?: string[];
        } & ComposeEventParameters;
    };
    [EventId.X_POST_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            x_id: string;
            x_handle: string;
            x_post_id: string;
        };
    };
    [EventId.X_POST_REPLY_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_LIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_UNLIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_QUOTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_UNDO_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_SHARE_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_POST_BOOKMARK_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterPostEventParameters;
    };
    [EventId.X_PROFILE_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterEventParameters;
    };
    [EventId.X_PROFILE_UNFOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterEventParameters;
    };
    [EventId.X_PROFILE_SUPER_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: TwitterEventParameters & WalletEventParameters;
    };

    // ----------------
    // bsky
    // ----------------

    [EventId.BSKY_ACCOUNT_LOG_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            is_token_sync: boolean;
            bsky_accounts: AccountPairs;
        };
    };
    [EventId.BSKY_ACCOUNT_LOG_OUT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            bsky_id: string;
            bsky_handle: string;
        };
    };
    [EventId.BSKY_ACCOUNT_DISCONNECT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            bsky_id: string;
            bsky_handle: string;
        };
    };
    [EventId.BSKY_POST_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            bsky_post_ids?: string[];
        } & ComposeEventParameters;
    };
    [EventId.BSKY_POST_DELETE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            bsky_id: string;
            bsky_handle: string;
            bsky_post_id: string;
        };
    };
    [EventId.BSKY_POST_REPLY_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_LIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_UNLIKE_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_QUOTE_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_UNDO_REPOST_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_SHARE_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_POST_BOOKMARK_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyPostEventParameters;
    };
    [EventId.BSKY_PROFILE_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyEventParameters;
    };
    [EventId.BSKY_PROFILE_UNFOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyEventParameters;
    };
    [EventId.BSKY_PROFILE_SUPER_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: BskyEventParameters & WalletEventParameters;
    };

    // ----------------
    // orb
    // ----------------
    [EventId.ORB_LOGIN_IN_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.ORB_LOGIN_IN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_accounts: AccountPairs;
        };
    };

    // Sign-in flow
    [EventId.SIGN_IN_FIREFLY_APP_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_ORB_APP_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_GOOGLE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_EMAIL_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_APPLE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_TG_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_X_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_LENS_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_FAR_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.SIGN_IN_BSKY_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // Wallet
    [EventId.WALLET_FOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.WALLET_UNFOLLOW_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // Activity
    [EventId.EVENT_SHARE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            activity: string;
        };
    };
    [EventId.EVENT_CONNECT_WALLET_SUCCESS]: {
        type: EventType.Interact;
        parameters: ActivityWalletEventParameters;
    };
    [EventId.EVENT_CHANGE_WALLET_SUCCESS]: {
        type: EventType.Interact;
        parameters: ActivityWalletEventParameters;
    };
    [EventId.EVENT_CLAIM_BASIC_SUCCESS]: {
        type: EventType.Interact;
        parameters: ActivityWalletEventParameters;
    };
    [EventId.EVENT_CLAIM_PREMIUM_SUCCESS]: {
        type: EventType.Interact;
        parameters: ActivityWalletEventParameters;
    };
    [EventId.POSTS_FILTER_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            social_selected: string;
            page_source: string;
        };
    };

    [EventId.CHAIN_FILTER_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            chain_id: string;
            chain_name: string;
            page_source: string;
        };
    };
    [EventId.TYPE_FILTER_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            type_selected: string;
        };
    };
    [EventId.QUALITY_FILTER_OFF]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    [EventId.ACTIVITIES_FILTER_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            platform_selected: string[];
            page_source: string;
        };
    };

    // ----------------
    // swap
    // ----------------
    [EventId.EVENT_SWAP_SUBMIT]: {
        type: EventType.Interact;
        parameters: {
            wallet_address: string;
            amount?: string;
            currency?: string;
            amount_usd?: string;
            chain_id?: number;
            chain_name?: string;
            wallet_type: string;
            wallet_name: string;
            time: string;
            tx_hash?: string;
            sell_token?: string;
            buy_token?: string;
            access_path?: string;
        };
    };
    [EventId.EVENT_SWAP_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            wallet_address: string;
            amount?: string;
            currency?: string;
            amount_usd?: string;
            chain_id?: number;
            chain_name?: string;
            wallet_type: string;
            wallet_name: string;
            time: string;
            tx_hash?: string;
            sell_token?: string;
            buy_token?: string;
            access_path?: string;
        };
    };
    [EventId.EVENT_BRIDGE_SUBMIT]: {
        type: EventType.Interact;
        parameters: {
            wallet_address: string;
            amount?: string;
            currency?: string;
            amount_usd?: string;
            chain_id?: number;
            chain_name?: string;
            wallet_type: string;
            wallet_name: string;
            time: string;
            tx_hash?: string;
            sell_token?: string;
            buy_token?: string;
            sell_chain_id?: number;
            buy_chain_id?: number;
            access_path?: string;
        };
    };
    [EventId.EVENT_BRIDGE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            wallet_address: string;
            amount?: string;
            currency?: string;
            amount_usd?: string;
            chain_id?: number;
            chain_name?: string;
            wallet_type: string;
            wallet_name: string;
            time: string;
            tx_hash?: string;
            sell_token?: string;
            buy_token?: string;
            sell_chain_id?: number;
            buy_chain_id?: number;
            access_path?: string;
        };
    };
    [EventId.EVENT_SWAP_SKIP_REVIEWS_DISABLE]: {
        type: EventType.Interact;
        parameters: {
            access_path?: string;
        };
    };
    [EventId.EVENT_SWAP_CUSTOM_SLIPPAGE]: {
        type: EventType.Interact;
        parameters: {
            value?: number;
            access_path?: string;
        };
    };
    [EventId.EVENT_FOLLOWING_SWAP_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOLLOWING_POSTS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOLLOWING_PREDICTIONS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOLLOWING_ACTIVITIES_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOR_YOU_POSTS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOR_YOU_SWAP_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOR_YOU_PREDICTIONS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_FOR_YOU_ACTIVITIES_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_EXPLORE_PREDICTIONS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };
    [EventId.EVENT_EXPLORE_PREDICTIONS_CATEGORY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            category_slug: string;
            category_name: string;
        };
    };
    [EventId.EVENT_SEARCH_PREDICTIONS_CLICK]: {
        type: EventType.Interact;
        parameters: Record<string, never>;
    };

    // token
    [EventId.TOKEN_BOOKMARK_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_TOKEN_VIEW]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            source: 'direct' | 'toast_view' | 'sidebar_more';
        };
    };
    [EventId.TOKEN_DETAIL_KLINE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TOKEN_DETAIL_SWAP_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TOKEN_DETAIL_HOLDERS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TOKEN_DETAIL_TRANSACTIONS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TOKEN_DETAIL_PROFILE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.TOKEN_DETAIL_POSTS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // firefly wallet
    [EventId.FIREFLY_WALLET_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            wallet_address: string;
        };
    };
    [EventId.FIREFLY_WALLET_RECEIVE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.FIREFLY_WALLET_SEND_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.FIREFLY_WALLET_SWAP_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.FIREFLY_WALLET_CHAIN_FILTER_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            chain_type: 'EVM' | 'Sol';
        };
    };
    [EventId.FIREFLY_WALLET_TOKENS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.FIREFLY_WALLET_SEND_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            wallet_address: string;
            target_wallet_address: string;
            target_firefly_account_id?: string;
            amount: number;
            currency: string;
            amount_usd?: number;
            chain_id: number;
        };
    };
    [EventId.FIREFLY_WALLET_TRANSACTION_CALL]: {
        type: EventType.Interact;
        parameters: {
            txn_type: 'transfer' | 'mint' | 'swap' | 'approve' | 'other';
            firefly_account_id: string;
            firefly_wallet_address: string;
            firefly_wallet_type: 'evm' | 'sol';
            use_firefly_transfer?: boolean;
            recipient_type: 'social_user' | 'onchain_address';
            recipient_social_handle?: string;
        };
    };
    [EventId.FIREFLY_WALLET_TRANSACTION_SUBMIT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            txn_type: 'transfer' | 'mint' | 'swap' | 'bridge' | 'other';
            txn_hash: string;
            firefly_account_id: string;
            firefly_wallet_address: string;
            firefly_wallet_type: 'evm' | 'sol';
            chain_id: number;
            target_chain_id?: number;
            target_wallet_type?: 'evm' | 'sol';
            target_wallet_address: string;
            target_firefly_account_id?: string;
            contract_address?: string;
            nft_token_id?: string;
            use_firefly_transfer?: boolean;
            recipient_type?: 'social_user' | 'onchain_address';
            recipient_social_handle?: string;
            token_type?: 'native_token' | 'erc20_token' | 'erc721' | 'erc1155' | 'spl_token';
            token_address?: string;
            token_symbol?: string;
            token_name?: string;
            token_amount?: number;
            amount_usd?: number;
            collection_name?: string;
        };
    };
    [EventId.FIREFLY_WALLET_SEND_RECIPIENT_SELECT]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            chain_id: number;
            recipient_type: 'social_user' | 'onchain_address';
            target_firefly_account_id?: string;
            target_social_handle?: string;
            target_wallet_address?: string;
            target_ens?: string;
        };
    };
    [EventId.FIREFLY_WALLET_SEND_RECIPIENT_CHANGE_WALLET_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            target_firefly_account_id?: string;
            target_social_handle?: string;
        };
    };
    [EventId.FIREFLY_WALLET_SEND_RECIPIENT_WALLET_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            target_firefly_account_id?: string;
            target_social_handle?: string;
            target_wallet_address: string;
        };
    };
    [EventId.FIREFLY_WALLET_TRANSFER_SUBMIT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            transfer_from: string;
            transfer_to: string;
            amount_usd: number;
        };
    };
    [EventId.FIREFLY_WALLET_TRANSACTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // bookmarks tab click
    [EventId.BOOKMARK_FARCASTER_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_LENS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_BSKY_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_PREDICTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_ARTICLE_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BOOKMARK_DAO_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // notifications tab click
    [EventId.NOTIFICATION_ALL_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_X_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_LENS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_FARCASTER_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_BSKY_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_ME_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_REACTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_FIREFLY_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.NOTIFICATION_TRADES_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // profile wallet tabs
    [EventId.PROFILE_WALLET_ACTIVITIES_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PROFILE_WALLET_TRANSACTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PROFILE_WALLET_PREDICTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.PROFILE_WALLET_COLLECTIONS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };

    // profile account switching
    [EventId.PROFILE_X_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            x_id: string;
            x_handle: string;
        };
    };
    [EventId.PROFILE_LENS_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_id: string;
            lens_handle: string;
        };
    };
    [EventId.PROFILE_FARCASTER_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_id: string;
            farcaster_handle: string;
        };
    };
    [EventId.PROFILE_BSKY_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            bsky_id: string;
            bsky_handle: string;
        };
    };
    [EventId.PROFILE_WALLET_ACCOUNT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            wallet_address: string;
        };
    };

    // profile content tabs
    [EventId.PROFILE_X_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            x_id: string;
            x_handle: string;
            tab: 'Feed' | 'Replies' | 'Media';
        };
    };
    [EventId.PROFILE_LENS_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            lens_id: string;
            lens_handle: string;
            tab: 'Feed' | 'Replies' | 'Media' | 'Collected';
        };
    };
    [EventId.PROFILE_FARCASTER_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            farcaster_id: string;
            farcaster_handle: string;
            tab: 'Cast' | 'Replies' | 'Likes' | 'Channels';
        };
    };
    [EventId.PROFILE_BSKY_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            bsky_id: string;
            bsky_handle: string;
            tab: 'Feed' | 'Replies' | 'Likes' | 'Media';
        };
    };

    // profile polymarket clicks
    [EventId.PROFILE_WALLET_POLYMARKET_PROFILE_CLICK]: {
        type: EventType.Interact;
        parameters: PolymarketProfileClickParams;
    };

    // ----------------
    // polymarket
    // ----------------
    [EventId.POLYMARKET_EVENT_ADD_TO_FAVORITES_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
        };
    };
    [EventId.POLYMARKET_EVENT_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            source?:
                | 'for you'
                | 'following'
                | 'explore'
                | 'search'
                | 'predict profile detail'
                | 'wallet profile'
                | 'firefly wallet';
        };
    };
    [EventId.POLYMARKET_CATEGORY_VIEW]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            category_slug: string;
            category_name: string;
        };
    };
    [EventId.POLYMARKET_EVENT_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            tab:
                | 'Order book'
                | 'Positions'
                | 'Open order'
                | 'Top holders'
                | 'Trades'
                | 'Info'
                | 'Resolution'
                | 'Markets';
        };
    };
    [EventId.POLYMARKET_EVENT_MARKET_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
        };
    };
    [EventId.POLYMARKET_EVENT_MARKET_OPTION_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
        };
    };
    [EventId.POLYMARKET_EVENT_STATS_OPTION_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
        };
    };
    [EventId.POLYMARKET_EVENT_STEAM_OPTION_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
        };
    };
    [EventId.POLYMARKET_EVENT_TOP_HOLDER_CHANGE_MARKET_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name: string;
        };
    };
    [EventId.POLYMARKET_EVENT_TRADES_TAB_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            tab: 'Global' | 'Following';
        };
    };
    [EventId.POLYMARKET_PROFILE_POSITIONS_EVENT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            target_polymarket_name?: string;
            target_proxy_wallet_address: string;
            target_wallet_address?: string;
            is_firefly_user: boolean;
            target_firefly_account_id?: string;
            event_slug: string;
            market_title: string;
            outcome_name: string;
        };
    };
    [EventId.POLYMARKET_PROFILE_TRADES_EVENT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            target_polymarket_name?: string;
            target_proxy_wallet_address: string;
            target_wallet_address?: string;
            is_firefly_user: boolean;
            target_firefly_account_id?: string;
            event_slug: string;
            market_title: string;
            outcome_name: string;
        };
    };
    [EventId.POLYMARKET_SEARCH_EVENT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
            event_slug: string;
            event_title: string;
        };
    };
    [EventId.POLYMARKET_PROFILE_FOLLOW_CLICK]: {
        type: EventType.Interact;
        parameters: {
            follow_type: SocialSource | Source.Wallet | 'login' | 'proxy_wallet';
        };
    };
    // polymarket exploration & detail page
    [EventId.POLYMARKET_HOME_CATEGORY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            category_slug: string;
            category_name: string;
            category_level: 1 | 2 | 3;
        };
    };
    [EventId.POLYMARKET_HOME_SPORT_TYPE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            sport_market_type: 'games' | 'props' | 'groups' | 'bracket';
            category_slug: string;
        };
    };
    [EventId.POLYMARKET_SEARCH_TOPIC_CLICK]: {
        type: EventType.Interact;
        parameters: {
            category_slug: string;
            category_name: string;
        };
    };
    [EventId.POLYMARKET_EVENT_CRYPTO_RECURRENCE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            recurrence_option: string;
        };
    };
    [EventId.POLYMARKET_EVENT_CHART_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            edit_option: 'time' | 'change';
        };
    };
    [EventId.POLYMARKET_ORDER_CLICK]: {
        type: EventType.Interact;
        parameters: {
            market_slug: string;
            outcome: number;
            source?: string;
        };
    };
    [EventId.POLYMARKET_EVENT_TRADES_PROFILE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            target_polymarket_name?: string;
            target_proxy_wallet_address: string;
        };
    };
    // bets wallet
    [EventId.BETS_ACCOUNT_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.BETS_ADD_FUNDS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_ADD_FUNDS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            target_chain_id: string;
            firefly_wallet_address: string;
            firefly_wallet_type: string;
            proxy_wallet_address: string;
            token_type: string;
            token_address?: string;
            token_symbol: string;
            token_name: string;
            token_amount: number;
            amount_usd: number;
        };
    };
    [EventId.BETS_WITHDRAW_FUNDS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_WITHDRAW_FUNDS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            target_chain_id: string;
            proxy_wallet_address: string;
            firefly_wallet_address: string;
            firefly_wallet_type: string;
            token_type: string;
            token_address?: string;
            token_symbol: string;
            token_name: string;
            token_amount: number;
            amount_usd: number;
        };
    };
    [EventId.BETS_POSITIONS_LIST_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_ORDERS_LIST_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_ORDER_CANCEL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            market_title: string;
            market_outcome: string;
        };
    };
    [EventId.BETS_ORDER_CANCEL_CONFIRM_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            market_title: string;
            market_outcome: string;
            amount_shares: string;
            matched_shares: string;
            avg_price: string;
            amount_usd: string;
        };
    };
    [EventId.BETS_POSITION_CLOSE_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_POSITION_CLOSE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            amount_usd: string;
        };
    };
    [EventId.BETS_CLAIM_PROCEEDS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_CLAIM_PROCEEDS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            amount_shares: string;
            avg_price: string;
            amount_usd: string;
            profit_usd: string;
            profit_change: string;
        };
    };
    [EventId.BETS_AUTO_REDEEM_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            action: string;
        };
    };
    [EventId.BETS_AUTO_REDEEM_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            action: string;
        };
    };
    [EventId.BETS_EXPLORE_BETS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_RECENT_ACTIVITY_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_MARKET_BUY_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
        };
    };
    [EventId.BETS_MARKET_BUY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: string;
            shares: string;
            avg_price: string;
            amount_usd: string;
            expiration?: 'Good Till Cancel' | '12am ET';
        };
    };
    [EventId.BETS_MARKET_ORDER_TYPE_CHANGE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            type: string;
            proxy_wallet_address: string;
            order_type: string;
            target_order_type: string;
        };
    };
    [EventId.BETS_MARKET_QUICK_BUY_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: string;
        };
    };
    [EventId.BETS_MARKET_QUICK_BUY_CONFIRM_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: string;
            shares: string;
            avg_price: string;
            bets_pay_value: string;
            wallet_pay_value: string;
            amount_usd: string;
        };
    };
    [EventId.BETS_POSITION_SELL_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
        };
    };
    [EventId.BETS_LIMIT_EXPIRATION_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_MARKET_SELL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: string;
            shares: string;
            avg_price: string;
            amount_usd: string;
            expiration?: 'Good Till Cancel' | '12am ET';
        };
    };
    [EventId.BETS_LEADERBOARD_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
        };
    };
    [EventId.BETS_VIEW_PRIVATE_KEY_PANEL_OPEN]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.BETS_SHOW_PRIVATE_KEY]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address?: string;
            deposit_wallet_address?: string;
        };
    };
    [EventId.BETS_PRIVATE_KEY_COPY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address?: string;
            deposit_wallet_address?: string;
        };
    };
    [EventId.BETS_SUPERFORTUNE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BETS_SUPERFORTUNE_JUMP]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BETS_SUPERFORTUNE_DOWNLOAD]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BETS_SUPERFORTUNE_SHARE]: {
        type: EventType.Interact;
        parameters: {
            firefly_account_id: string;
        };
    };
    [EventId.BETS_DEPOSIT_VIA_CRYPTO_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id?: string;
        };
    };
    [EventId.BETS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
        };
    };
    [EventId.BETS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            token_symbol: string;
        };
    };
    [EventId.BETS_MARKET_AMOUNT_INPUT]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: 'market' | 'limit';
        };
    };
    [EventId.BETS_DEPOSIT_GATE_VIEW]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: 'market' | 'limit';
            shortfall_usd: string;
        };
    };
    [EventId.BETS_DEPOSIT_GATE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: 'market' | 'limit';
            shortfall_usd: string;
        };
    };
    [EventId.BETS_DEPOSIT_GATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            proxy_wallet_address: string;
            amount_usd: number;
        };
    };
    [EventId.BETS_MARKET_BUY_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            event_slug: string;
            event_title: string;
            market_slug: string;
            market_title: string;
            market_group_item_name?: string;
            market_outcome: string;
            proxy_wallet_address: string;
            order_type: 'market' | 'limit';
            amount: string;
        };
    };

    [EventId.PERPS_CLICK]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.PERPS_ACCOUNT_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.PERPS_MARKET_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            token: string;
            source?: 'for you' | 'following' | 'perps detail' | 'wallet profile' | 'firefly wallet';
        };
    };
    [EventId.PERPS_CHART_CHANGE]: {
        type: EventType.Interact;
        parameters: {
            token: string;
            type?: 'draw' | 'time' | 'range' | 'graph type' | 'y axis type' | 'screenshot' | 'max';
        };
    };
    [EventId.PERPS_ADD_FUNDS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ADD_FUNDS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            target_chain_id: string;
            firefly_wallet_address: string;
            firefly_wallet_type: 'evm' | 'sol';
            token_type: 'native_token' | 'erc20_token' | 'spl_token';
            token_address?: string;
            token_symbol: string;
            token_name: string;
            token_amount: number;
            amount_usd: number;
        };
    };
    [EventId.PERPS_DEPOSIT_VIA_CRYPTO_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id?: string;
        };
    };
    [EventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
        };
    };
    [EventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            token_symbol: string;
        };
    };
    [EventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_WITHDRAW_FUNDS_CLICK]: {
        type: EventType.Interact;
        parameters: {
            chain_id: string;
            target_chain_id: string;
            firefly_wallet_address: string;
            firefly_wallet_type: 'evm' | 'sol';
            token_type: 'native_token' | 'erc20_token' | 'spl_token';
            token_address?: string;
            token_symbol: string;
            token_name: string;
            token_amount: number;
            amount_usd: number;
        };
    };
    [EventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ORDERS_LIST_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ACCOUNT_ACTIVITIES_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_MARGIN_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_MARGIN_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
            amount_usd: number;
        };
    };
    [EventId.PERPS_POSITION_TPSL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_TPSL_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_MARKET_CLOSE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_MARKET_CLOSE_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_LIMIT_CLOSE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITION_LIMIT_CLOSE_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ORDERS_CANCEL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ORDERS_CANCEL_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ORDERS_CANCEL_ALL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_ORDERS_CANCEL_ALL_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITIONS_CLOSE_ALL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_POSITIONS_CLOSE_ALL_CONFIRM]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address: string;
        };
    };
    [EventId.PERPS_MARKET_BUY_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
        };
    };
    [EventId.PERPS_MARKET_BUY_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            order_type: 'market' | 'limit';
            price?: string;
            leverage: string;
            margin_mode: 'cross' | 'isolated';
            order_size: string;
            reduce_only: 'Y' | 'N';
            take_profit_price?: string;
            stop_loss_price?: string;
        };
    };
    [EventId.PERPS_MARKET_SELL_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
        };
    };
    [EventId.PERPS_MARKET_SELL_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            order_type: 'market' | 'limit';
            price?: string;
            leverage: string;
            margin_mode: 'cross' | 'isolated';
            order_size: string;
            reduce_only: 'Y' | 'N';
            take_profit_price?: string;
            stop_loss_price?: string;
        };
    };
    [EventId.PERPS_ORDER_TYPE_CHANGE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            type: 'buy' | 'sell';
            order_type: 'market' | 'limit';
            target_order_type: 'market' | 'limit';
        };
    };

    [EventId.CARDS_CLICK]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CARDS_PACK_CLICK]: {
        type: EventType.Interact;
        parameters: {
            slug: string;
        };
    };
    [EventId.CARDS_RIP_CLICK]: {
        type: EventType.Interact;
        parameters: {
            slug: string;
            quantity: number;
        };
    };
    [EventId.CARDS_RIP_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            slug: string;
            quantity: number;
            /** The rarest tier among the draws. */
            tier: string;
        };
    };
    [EventId.CARDS_RIP_FAILED]: {
        type: EventType.Interact;
        parameters: {
            slug: string;
            quantity: number;
            /** The Firefly code, the upstream `data.code` or the error name; never the message. */
            code: string;
        };
    };
    [EventId.CARDS_BUYBACK_ACCEPT]: {
        type: EventType.Interact;
        parameters: {
            token_id: string;
        };
    };
    [EventId.CARDS_DEPOSIT_CLICK]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CARDS_ACCOUNT_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CARDS_TAB_OPEN_SUCCESS]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CARDS_EXPLORE_CLICK]: {
        type: EventType.Interact;
        parameters: {};
    };
    [EventId.CARDS_BUYBACK_ACCEPT_CLICK]: {
        type: EventType.Interact;
        parameters: {
            token_id: string;
        };
    };
    [EventId.CARDS_BUYBACK_ACCEPT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            token_id: string;
            amount_usd?: string;
        };
    };
    [EventId.CARDS_DEPOSIT_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            amount_usd: string;
        };
    };
    [EventId.CARDS_WITHDRAW_CLICK]: {
        type: EventType.Interact;
        parameters: {
            amount_usd?: string;
        };
    };
    [EventId.CARDS_WITHDRAW_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            amount_usd: string;
        };
    };
    [EventId.PERPS_ORDER_AMOUNT_INPUT]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            type: 'buy' | 'sell';
        };
    };
    [EventId.PERPS_DEPOSIT_GATE_VIEW]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            type: 'buy' | 'sell';
        };
    };
    [EventId.PERPS_DEPOSIT_GATE_CLICK]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            type: 'buy' | 'sell';
            shortfall_usd?: string;
        };
    };
    [EventId.PERPS_DEPOSIT_GATE_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            amount_usd: number;
        };
    };
    [EventId.PERPS_ORDER_SUCCESS]: {
        type: EventType.Interact;
        parameters: {
            firefly_wallet_address?: string;
            token: string;
            type: 'buy' | 'sell';
            order_type: 'market' | 'limit';
            order_outcome: 'filled' | 'resting' | 'unknown';
        };
    };
    [EventId.PERPS_FIRST_PRICE]: {
        type: EventType.Interact;
        parameters: {
            duration_ms: number;
            source: 'snapshot' | 'stream';
            token: string;
        };
    };
    [EventId.PERPS_ACCOUNT_MODE_RESOLVED]: {
        type: EventType.Interact;
        parameters: {
            duration_ms: number;
            requirement: 'allowed' | 'needs-funding' | 'auto-switch' | 'needs-confirmation';
        };
    };
}

export abstract class Provider<
    Events extends Record<EventId, Event>,
    Exceptions extends Record<ExceptionId, Exception>,
> {
    abstract captureEvent<T extends EventId>(name: EventId, parameters: Events[T]['parameters']): Promise<void>;
    abstract captureException<T extends ExceptionId>(name: ExceptionId, error: Exceptions[T]['error']): Promise<void>;
}
