// Copied verbatim from apps/web/src/constants/regexp.ts — the linkify patterns
// the shared Markup components need, without the apps/web dependency.

export const URL_REGEX =
    /((https?:\/\/)?[a-zA-Z0-9]+([-.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}(:[0-9]{1,5})?([/?](?:[^ \n,)>]+|,[^ \n)>]+|\)[^ \n,)>]+)*)?)/gi;

export const EMAIL_REGEX =
    /(([^\s"(),.:;<>@[\\\]/]+(\.[^\s"(),.:;<>@[\\\]/]+)*)|(".+"))@((\[(?:\d{1,3}\.){3}\d{1,3}])|(([\dA-Za-z-]+\.)+[A-Za-z]{2,}))$/;

export const MENTION_REGEX = /@[\w-]+(?:(?:\.[\w-]+)+|(?:\/[\w-]+)+|\.?)/g;

/** Financial symbol */
export const SYMBOL_REGEX = /(^|\s)(\$([a-zA-Z0-9]|\p{Script=Han})+)/gu;

export const BIO_TWITTER_PROFILE_REGEX = /([^\s]+)\.twitter/;
