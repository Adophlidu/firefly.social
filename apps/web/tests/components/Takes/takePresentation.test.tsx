import { isValidElement, type ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';

vi.mock('#/components/Takes/TakeAuthorBadge.js', () => ({ TakeAuthorBadge: function TakeAuthorBadge() {} }));
vi.mock('#/components/Takes/TakeQuotedCardSlot.js', () => ({
    TakeQuotedCardSlot: function TakeQuotedCardSlot() {},
}));
vi.mock('#/components/Takes/TakeSnapshotBadge.js', () => ({ TakeSnapshotBadge: function TakeSnapshotBadge() {} }));
vi.mock('#/helpers/takes/take.js', () => ({
    isTakeAboutTarget: (_context: unknown, target: unknown) => target === TARGET,
}));

import { TAKE_ACTIONS_MASK, TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { getTakePresentation, type TakePresentation } from '#/components/Takes/takePresentation.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { TakeTarget } from '#/helpers/takes/take.js';
import type { TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const TARGET = { kind: 'perps', coin: 'ETH' } as unknown as TakeTarget;
const post = { postId: 'post-1' } as Post;
const PERPS_TARGET: TakeBadgeTarget = { family: 'perps', coin: 'ETH' };
const TOKEN_TARGET: TakeBadgeTarget = { family: 'token', chainId: 1, address: null, symbol: 'ETH' };
const context = { type: 'hyperliquid-perp-market' } as Ltp1Context;
const surfaceReply = { composeKind: 'take-reply', takeTags: [] } as CommentComposeOptions;

/** A rendered node as `{ type, props }` (or a tag name and its children), so results compare with `toEqual`. */
function describeNode(node: ReactNode): unknown {
    if (!isValidElement(node)) return node;
    const { children, ...props } = node.props as { children?: ReactNode };
    const type = typeof node.type === 'string' ? node.type : node.type.name;
    return children === undefined ? { type, props } : { type, props, children: describeNode(children) };
}

function normalize(result: TakePresentation) {
    return {
        ...result,
        presentation: { ...result.presentation, headerBadge: describeNode(result.presentation.headerBadge) },
        bodyFooter: describeNode(result.bodyFooter),
    };
}

const authorBadge = (of: Post) => ({ type: 'TakeAuthorBadge', props: { post: of, context } });
const REPLY_ACTIONS_MASK = { ...TAKE_ACTIONS_MASK, comment: true };

describe('getTakePresentation', () => {
    test('cell: stripped header, live badge, the four Take actions and the card', () => {
        expect(
            normalize(getTakePresentation({ variant: 'cell', post, context, commentComposeOptions: surfaceReply })),
        ).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideMoreMenu: true,
                hideNonFireflySourceIcon: true,
                showLikeCount: true,
                headerBadge: authorBadge(post),
                actionsMask: TAKE_ACTIONS_MASK,
                commentComposeOptions: surfaceReply,
            },
            bodyFooter: {
                type: 'TakeQuotedCardSlot',
                props: { context, showTargetCard: true, className: 'mt-2' },
            },
        });
    });

    test('cell: a Take about the surface target drops its target card', () => {
        const result = getTakePresentation({ variant: 'cell', post, context, target: TARGET });
        expect(describeNode(result.bodyFooter)).toEqual({
            type: 'TakeQuotedCardSlot',
            props: { context, showTargetCard: false, className: 'mt-2' },
        });
    });

    test('detail: header time, indented body, the card, and the condensed meta line with the Take actions', () => {
        expect(normalize(getTakePresentation({ variant: 'detail', post, context }))).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideMoreMenu: true,
                hideNonFireflySourceIcon: true,
                showHeaderDate: true,
                indentDetailBody: true,
                headerBadge: authorBadge(post),
            },
            bodyFooter: { type: 'TakeQuotedCardSlot', props: { context, className: 'mt-2' } },
            detailMeta: {
                condensedStatistics: true,
                statisticsClassName: 'mb-1.5 px-4',
                actionsClassName: 'px-4 py-1.5',
                actionsMask: TAKE_ACTIONS_MASK,
                commentComposeOptions: TAKE_REPLY_COMPOSE_OPTIONS,
            },
        });
    });

    test('thread: the cell header and actions with the feed reply payload, card without indent', () => {
        expect(normalize(getTakePresentation({ variant: 'thread', post, context }))).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideMoreMenu: true,
                hideNonFireflySourceIcon: true,
                headerBadge: authorBadge(post),
                actionsMask: TAKE_ACTIONS_MASK,
                showLikeCount: true,
                commentComposeOptions: TAKE_REPLY_COMPOSE_OPTIONS,
            },
            bodyFooter: { type: 'TakeQuotedCardSlot', props: { context, indent: false, className: 'mb-2' } },
        });
    });

    test("reply: a compact plain comment with the parent Take's live badge for the reply's author", () => {
        const reply = { postId: 'reply-1' } as Post;
        expect(normalize(getTakePresentation({ variant: 'reply', post: reply, context }))).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideNonFireflySourceIcon: true,
                hideMoreMenu: true,
                showLikeCount: true,
                compact: true,
                actionsMask: REPLY_ACTIONS_MASK,
                headerBadge: authorBadge(reply),
            },
            bodyFooter: null,
        });
    });

    test('comment: stripped header without more menu, Comment / Like / Tips / Share, snapshot pill', () => {
        expect(
            normalize(
                getTakePresentation({
                    variant: 'comment',
                    post,
                    badgeTarget: PERPS_TARGET,
                    commentComposeOptions: surfaceReply,
                }),
            ),
        ).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideNonFireflySourceIcon: true,
                hideMoreMenu: true,
                showLikeCount: true,
                actionsMask: TAKE_ACTIONS_MASK,
                commentComposeOptions: surfaceReply,
                headerBadge: undefined,
            },
            bodyFooter: {
                type: 'div',
                props: { className: 'ml-[var(--post-indent,52px)]' },
                children: { type: 'TakeSnapshotBadge', props: { post, target: PERPS_TARGET } },
            },
        });
    });

    test("comment: a caller's body footer replaces the snapshot pill", () => {
        const footer = <i>legacy footer</i>;
        const result = getTakePresentation({ variant: 'comment', post, badgeTarget: null, bodyFooter: footer });
        expect(result.bodyFooter).toBe(footer);
    });

    test('comment-reply: a compact plain comment without the Comment action, snapshot pill at 40px', () => {
        expect(normalize(getTakePresentation({ variant: 'comment-reply', post, badgeTarget: TOKEN_TARGET }))).toEqual({
            presentation: {
                hideHeaderHandle: true,
                hideNonFireflySourceIcon: true,
                hideMoreMenu: true,
                showLikeCount: true,
                compact: true,
                actionsMask: REPLY_ACTIONS_MASK,
                headerBadge: undefined,
            },
            bodyFooter: {
                type: 'div',
                props: { className: 'ml-10' },
                children: { type: 'TakeSnapshotBadge', props: { post, target: TOKEN_TARGET } },
            },
        });
    });
});
