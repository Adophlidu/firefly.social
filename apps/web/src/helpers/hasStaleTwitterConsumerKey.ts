// The X (Twitter) developer-account app key that was rotated out; sessions still carrying it need to reconnect.
const LEGACY_TWITTER_CONSUMER_KEY = 'SQHSTmHDUZ3TkOiEAIzEbJsJC'; // cG1iCHvWUr8nwiqN43kY1QFXw

export function hasStaleTwitterConsumerKey(consumerKey: string | undefined) {
    return consumerKey === LEGACY_TWITTER_CONSUMER_KEY;
}
