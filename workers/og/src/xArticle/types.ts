/** Article metadata published by an X (Twitter) tweet. */
export interface XArticle {
    /** The id in x.com/i/article/<id>. */
    id: string;
    /** The tweet that published the article. */
    tweetId: string;
    title: string;
    previewText?: string;
    cover?: string;
    author: {
        handle: string;
        displayName: string;
    };
}

/** The subset of cdn.syndication.twimg.com/tweet-result that we read. */
export interface SyndicationTweet {
    id_str: string;
    user: {
        screen_name: string;
        name: string;
    };
    article?: {
        rest_id?: string;
        title?: string;
        preview_text?: string;
        cover_media?: {
            media_info?: {
                original_img_url?: string;
            };
        };
    };
}
