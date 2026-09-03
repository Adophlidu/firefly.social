import { robinhood } from '@dimensiondev/web3/chains';

import type {
    TransactionHistoryItem,
    TransactionHistoryToken,
    TransactionHistoryTokenAction,
    TransactionHistoryTokenApprove,
} from '#/providers/types/Firefly.js';

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    apos: "'",
    gt: '>',
    lt: '<',
    nbsp: ' ',
    quot: '"',
};

const HTML_ENTITY_PATTERN = /&(?:#(\d+)|#[xX]([\da-fA-F]+)|(amp|apos|gt|lt|nbsp|quot));/g;

const MAX_CODE_POINT = 0x10ffff;

/**
 * One pass, so an escaped entity such as `&amp;lt;` decodes to the literal `&lt;` rather than
 * being decoded twice into `<`.
 */
function decodeHtmlEntities(value: string) {
    return value.replace(HTML_ENTITY_PATTERN, (match, decimal?: string, hex?: string, named?: string) => {
        if (named) return NAMED_ENTITIES[named];
        const codePoint = decimal ? Number.parseInt(decimal, 10) : Number.parseInt(hex ?? '', 16);
        if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > MAX_CODE_POINT) return match;
        return String.fromCodePoint(codePoint);
    });
}

function decodeToken(token: TransactionHistoryToken): TransactionHistoryToken {
    if (!token?.name) return token;
    const name = decodeHtmlEntities(token.name);
    return name === token.name ? token : { ...token, name };
}

function decodeTokenAction<T extends TransactionHistoryTokenAction | TransactionHistoryTokenApprove>(action: T): T {
    const token = decodeToken(action.token);
    return token === action.token ? action : { ...action, token };
}

/**
 * Robinhood's tokenized-stock names arrive HTML-escaped — "SPDR S&amp;P 500 ETF Trust" — which
 * React then renders literally, so the entity shows up in the transaction list and detail. Decode
 * them here, at the boundary, so every surface reading the name sees "S&P".
 *
 * Scoped to the Robinhood chain on purpose: the other sources have not been confirmed to escape
 * their names, and decoding a name that was never escaped would corrupt it.
 */
export function decodeRobinhoodTokenNames(item: TransactionHistoryItem): TransactionHistoryItem {
    if (item.chain_id !== robinhood.id) return item;

    return {
        ...item,
        token_sends: item.token_sends ? item.token_sends.map(decodeTokenAction) : item.token_sends,
        token_receives: item.token_receives ? item.token_receives.map(decodeTokenAction) : item.token_receives,
        token_approve: item.token_approve ? decodeTokenAction(item.token_approve) : item.token_approve,
    };
}
