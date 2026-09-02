/**
 * Matches bare and schemed URLs inside message text so the thread can linkify them. Copied from
 * apps/web's `constants/regexp.ts` rather than shared: it is a display-layer detail of message
 * rendering, and the two surfaces must be free to diverge.
 */
export const URL_REGEX =
    /((https?:\/\/)?[a-zA-Z0-9]+([-.]{1}[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}(:[0-9]{1,5})?([/?](?:[^ \n,)>]+|,[^ \n)>]+|\)[^ \n,)>]+)*)?)/gi;
