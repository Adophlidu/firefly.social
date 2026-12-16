const FIELD_LEAK =
    /\b(?:total_posts|monthly_posts|peak_post_month|peak_hours|active_platforms|bound_platforms|show_firefly|unavailable_platforms|top_liked_post|like_count|average_like_count|total_prediction_volume|peak_volume_month|joined_events_count|peak_winrate_month|peak_winrate_label|peak_winrate_value|settled_count|best_single_trade|worst_single_trade|favorite category|best win-rate month|best profit usd|prediction events)\b/i;

const TRANSLATED_FIELD_LEAK =
    /无最佳|無最佳|最佳美元利润|最佳美元利潤|最佳盈利美元|无偏好类别|無偏好類別|无最佳胜率|無最佳勝率|预测事件为\s*0|預測事件為\s*0|萤火虫|螢火蟲/;

const LOWERCASE_FIREFLY = /(?:^|[^A-Za-z])firefly(?:[^A-Za-z]|$)/;

const CJK_PUNCTUATION = /[，。！？、；：…,.!?]/;

/** True when the model leaked a field name, translated Firefly, or dropped Chinese punctuation. */
export function greetingLooksLeaked(text: string, locale: string) {
    const trimmed = text.trim();
    if (!trimmed) return true;
    if (FIELD_LEAK.test(trimmed) || TRANSLATED_FIELD_LEAK.test(trimmed) || LOWERCASE_FIREFLY.test(trimmed)) {
        return true;
    }
    // A Chinese wish without any punctuation is the leaked field dump, not a sentence.
    return locale.startsWith('zh') && trimmed.length >= 8 && !CJK_PUNCTUATION.test(trimmed);
}

/** Show the model text, or `fallback` when it still reads like a field dump. */
export function displayGreeting(text: string, locale: string, fallback: string) {
    return greetingLooksLeaked(text, locale) ? fallback : text.trim();
}
