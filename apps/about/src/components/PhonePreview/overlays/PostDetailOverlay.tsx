import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { useEffect, useRef, useState } from 'react';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { Avatar } from '#/components/PhonePreview/ui/Avatar.js';
import { PostCard } from '#/components/PhonePreview/ui/PostCard.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';
import { AUTO_LIKE_TARGET_BY_KIND, SharedPost } from '#/components/PhonePreview/ui/SharedPost.js';
import { Spinner } from '#/components/PhonePreview/ui/Spinner.js';
import {
    type Comment,
    FLOW_A,
    GENERIC_COMMENTS,
    POST_COMMENTS,
    SHARED_POST_COMMENTS_BY_KIND,
} from '#/fixtures/phonePreview/flowA.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/** Comments loaded per page (infinite scroll appends pages, no repeated authors). */
const PAGE_SIZE = 10;

/** Spread `poolLen` comments evenly across the run-up to `target` likes. */
function commentSchedule(target: number, poolLen: number): number[] {
    return Array.from({ length: poolLen }, (_, i) => Math.max(1, Math.round(((i + 1) * target) / (poolLen + 1))));
}

/** Whatever the like target, the ramp is paced to take about this long overall
 * — landing right around when the demo's next scene-change mask comes in
 * (~4.2s after publish), so it's never sitting fully "done" and static
 * beforehand, regardless of which share kind (and target) is showing. */
const SHARED_RAMP_TOTAL_MS = 4200;
const SHARED_RAMP_FIRST_DELAY = 320;

/** Topic replies + generic reactions, deduped so each user comments only once. */
function buildThread(topic: Comment[]): Comment[] {
    const seen = new Set<string>();
    const out: Comment[] = [];
    for (const c of [...topic, ...GENERIC_COMMENTS]) {
        const key = c.author.handle ?? c.author.displayName;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(c);
    }
    return out;
}

function CommentRow({ comment }: { comment: Comment }) {
    return (
        <Flex gap="10px" style={{ padding: '12px 14px', borderBottom: `1px solid ${C.hairline}` }}>
            <Avatar author={comment.author} size={34} />
            <Box flex="1" minW="0">
                <Flex align="center" gap="6px">
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>
                        {comment.author.displayName}
                    </span>
                    <span style={{ fontSize: 12, color: C.textFaint }}>{comment.author.handle}</span>
                    <span style={{ fontSize: 12, color: C.textFaint, marginLeft: 'auto' }}>{comment.timestamp}</span>
                </Flex>
                <p style={{ fontSize: 13.5, color: C.textMain, lineHeight: 1.4, margin: '4px 0 6px' }}>
                    {comment.body}
                </p>
                <Flex align="center" gap="5px" style={{ color: C.textFaint, fontSize: 12 }}>
                    <HeartIcon width={14} height={14} />
                    {comment.likes}
                </Flex>
            </Box>
        </Flex>
    );
}

/** Flow A — post detail page: the post + an (infinitely loading) comment thread. */
export function PostDetailOverlay({ exiting }: { exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    // 'shared' = the post the visitor just published — it has no fixture entry
    // and starts with an empty comment thread (nobody's replied yet).
    const isShared = state.detailPostIndex === 'shared';
    const post = typeof state.detailPostIndex === 'number' ? FLOW_A.posts[state.detailPostIndex] : null;

    // Snapshot content while open so RESET/CLOSE can clear app state without
    // blanking the page mid exit animation.
    const snap = useRef({ isShared, post, sharedPost: state.sharedPost });
    if (!exiting) snap.current = { isShared, post, sharedPost: state.sharedPost };
    const view = snap.current;

    // Comments load in batches: an initial fetch, then more as you scroll down.
    const [batches, setBatches] = useState(0);
    const [loading, setLoading] = useState(true);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => {
        // initial load
        timer.current = setTimeout(() => {
            setBatches(1);
            setLoading(false);
        }, 800);
        return () => clearTimeout(timer.current);
    }, []);

    // Shared (just-published) post: likes ramp up live and canned reactions
    // land alongside specific like milestones, so the two feel like one
    // connected burst of engagement rather than separate timers.
    const [sharedLikes, setSharedLikes] = useState(0);
    const [sharedPulse, setSharedPulse] = useState(0);
    const [sharedComments, setSharedComments] = useState<Comment[]>([]);

    useEffect(() => {
        if (!view.isShared || !view.sharedPost) return;
        // Different share kind → different like target and a different (and
        // differently-sized) comment pool, so two posts never land on the
        // same numbers.
        const target = AUTO_LIKE_TARGET_BY_KIND[view.sharedPost.kind];
        const pool = SHARED_POST_COMMENTS_BY_KIND[view.sharedPost.kind];
        const schedule = commentSchedule(target, pool.length);
        // Same total duration regardless of the target, so a lower-like kind
        // (e.g. swap) ticks slower rather than finishing early and going static.
        const avgGap = target > 1 ? (SHARED_RAMP_TOTAL_MS - SHARED_RAMP_FIRST_DELAY) / (target - 1) : 0;
        const minGap = avgGap * 0.75;
        const maxGap = avgGap * 1.25;
        setSharedLikes(0);
        setSharedPulse(0);
        setSharedComments([]);
        let cancelled = false;
        let count = 0;
        let t: ReturnType<typeof setTimeout>;
        const tick = () => {
            if (cancelled) return;
            count += 1;
            setSharedLikes(count);
            setSharedPulse((p) => p + 1);
            const commentIdx = schedule.indexOf(count);
            if (commentIdx !== -1 && pool[commentIdx]) {
                setSharedComments((c) => [...c, pool[commentIdx]]);
            }
            if (count < target) t = setTimeout(tick, minGap + Math.random() * (maxGap - minGap));
        };
        t = setTimeout(tick, SHARED_RAMP_FIRST_DELAY);
        return () => {
            cancelled = true;
            clearTimeout(t);
        };
        // Intentionally keyed off the live sharedPost while open; during exit we
        // keep the last snapshot and don't restart the ramp.
    }, [view.isShared, view.sharedPost]);

    if (!view.isShared && !view.post) return null;
    if (view.isShared && !view.sharedPost) return null;

    const thread = view.isShared ? [] : buildThread(view.post!.comments ?? POST_COMMENTS);
    const shown = thread.slice(0, batches * PAGE_SIZE);
    const atEnd = shown.length >= thread.length;
    const total = shown.length;

    const loadMore = () => {
        if (loading || atEnd) return;
        setLoading(true);
        timer.current = setTimeout(() => {
            setBatches((b) => b + 1);
            setLoading(false);
        }, 900);
    };

    const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 90) loadMore();
    };

    return (
        <Flex
            direction="column"
            position="absolute"
            animation={
                exiting
                    ? 'ff-push-out 0.26s cubic-bezier(0.4,0,1,1) both'
                    : 'ff-push-in 0.3s cubic-bezier(0.16,1,0.3,1) both'
            }
            // start below the status bar so the clock + dynamic island stay visible
            style={{ top: 44, left: 0, right: 0, bottom: 0, zIndex: 50, background: C.bg }}
        >
            {/* header */}
            <Flex
                align="center"
                gap="6px"
                flexShrink="0"
                style={{ height: 50, padding: '0 12px', borderBottom: `1px solid ${C.hairline}`, color: C.textMain }}
            >
                <button
                    type="button"
                    onClick={() => dispatch({ type: 'CLOSE_OVERLAY' })}
                    data-demo={DEMO_TARGET.detailBack}
                    style={{
                        border: 'none',
                        background: 'none',
                        color: C.textMain,
                        cursor: 'pointer',
                        display: 'flex',
                        padding: 4,
                    }}
                    aria-label="Back"
                >
                    <ChevronLeftIcon width={28} height={28} />
                </button>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Post</span>
            </Flex>

            {/* scrollable: post + comments */}
            <Box
                flex="1"
                minH="0"
                overflowY="auto"
                data-demo="detail-scroll"
                onScroll={onScroll}
                style={{ scrollbarWidth: 'none' }}
                css={{ '&::-webkit-scrollbar': { display: 'none' } }}
            >
                <Box style={{ padding: 12 }}>
                    {view.isShared ? (
                        <SharedPost autoLikes={sharedLikes} pulse={sharedPulse} snapshot={view.sharedPost} />
                    ) : (
                        <PostCard post={view.post!} />
                    )}
                </Box>

                <span
                    style={{
                        display: 'block',
                        fontSize: 13,
                        fontWeight: 700,
                        color: C.textMuted,
                        padding: '4px 14px 8px',
                    }}
                >
                    Comments
                    {(view.isShared ? sharedComments.length : total)
                        ? ` · ${view.isShared ? sharedComments.length : total}`
                        : ''}
                </span>

                {view.isShared
                    ? sharedComments.map((c, i) => (
                          <Rise key={i} index={0}>
                              <CommentRow comment={c} />
                          </Rise>
                      ))
                    : shown.map((c, i) => (
                          <Rise key={i} index={i % PAGE_SIZE}>
                              <CommentRow comment={c} />
                          </Rise>
                      ))}

                {!view.isShared && loading ? (
                    <Flex justify="center" align="center" style={{ padding: '20px 0 26px' }}>
                        <Spinner />
                    </Flex>
                ) : null}
                {view.isShared && sharedComments.length === 0 ? (
                    <Flex justify="center" style={{ padding: '16px 0 24px' }}>
                        <span style={{ fontSize: 12.5, color: C.textFaint }}>No comments yet</span>
                    </Flex>
                ) : null}
                {!view.isShared && !loading && atEnd ? (
                    <Flex justify="center" style={{ padding: '16px 0 24px' }}>
                        <span style={{ fontSize: 12.5, color: C.textFaint }}>
                            {total === 0 ? 'No comments yet' : 'No more comments'}
                        </span>
                    </Flex>
                ) : null}
            </Box>
        </Flex>
    );
}
