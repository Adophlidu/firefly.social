'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, memo, type ReactNode, useRef } from 'react';
import QRCode from 'react-qr-code';

import { ChristmasHat } from '#/app/wrapped-2026/components/ChristmasHat.js';
import { ChristmasTree } from '#/app/wrapped-2026/components/ChristmasTree.js';
import { CountUp } from '#/app/wrapped-2026/components/CountUp.js';
import { FriendPicker } from '#/app/wrapped-2026/components/FriendPicker.js';
import { Lights } from '#/app/wrapped-2026/components/Lights.js';
import { Sheet } from '#/app/wrapped-2026/components/Sheet.js';
import { Snow } from '#/app/wrapped-2026/components/Snow.js';
import { useMonthName } from '#/app/wrapped-2026/components/useMonthName.js';
import { useWrappedData } from '#/app/wrapped-2026/components/WrappedDataContext.js';
import { displayGreeting } from '#/app/wrapped-2026/helpers/displayGreeting.js';
import { mockWrapped } from '#/app/wrapped-2026/mock.js';
import type { Friend } from '#/app/wrapped-2026/services/friends.js';
import type { YearReviewCategoryKey, YearReviewPlatform } from '#/app/wrapped-2026/services/yearReview.js';

function slideClass(base: string, active: boolean, prev: boolean) {
    return ['slide', base, active ? 'active' : '', prev ? 'prev' : ''].filter(Boolean).join(' ');
}

function SlideShell({
    className,
    title,
    decor,
    active,
    prev,
    children,
}: {
    className: string;
    title: string;
    decor: ReactNode;
    active: boolean;
    prev: boolean;
    children: ReactNode;
}) {
    return (
        <section className={slideClass(className, active, prev)} aria-label={title}>
            <div className="bg" />
            <div className="decor" aria-hidden>
                {decor}
            </div>
            <div className="content">{children}</div>
        </section>
    );
}

interface SlideState {
    active: boolean;
    prev: boolean;
}

const renderSpan = (chunks: ReactNode) => <span>{chunks}</span>;
const renderToSpan = (chunks: ReactNode) => <span className="to">{chunks}</span>;
const renderBold = (chunks: ReactNode) => <b>{chunks}</b>;

const mock = mockWrapped;
const YEAR = mock.year;

const PLATFORM_NAMES: Record<YearReviewPlatform, string> = {
    x: 'X',
    farcaster: 'Farcaster',
    lens: 'Lens',
    bsky: 'Bluesky',
};

const CATEGORY_EMOJI: Record<YearReviewCategoryKey, string> = {
    crypto: '🪙',
    sports: '⚽',
    esports: '🏆',
    politics: '🗳️',
    finance: '📈',
    weather: '🌦️',
    other: '✨',
};

/** Gauge circle circumference (r = 124). */
const GAUGE_LENGTH = 779;

function formatUsd(value: number) {
    return `$${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Bar heights in percent; an empty month keeps a sliver so the row still reads as 12 months. */
function barHeights(values: ReadonlyArray<number | null>, max = Math.max(...values.map((value) => value ?? 0))) {
    return values.map((value) => (value && max > 0 ? Math.max(4, (value / max) * 100) : 4));
}

/** 21:00 to 04:59 in the review timezone. */
function isNightHour(hour: number) {
    return hour >= 21 || hour < 5;
}

/** Position in a group whose items come in one after another. */
const stagger = (index: number, style?: CSSProperties) => ({ ...style, '--i': index }) as CSSProperties;

interface CoverSlideProps extends SlideState {
    username: string | null;
    /** Sign-in, loading or retry; nothing once the review is ready. */
    action: ReactNode;
    /** The review is on its way: the cover is only the light string and the action. */
    loading: boolean;
    /** The review could not be made: the cover is only the error and the retry button, centred. */
    failed: boolean;
    /** Bulbs on while loading, see useLitBulbs. */
    litBulbs: number;
}

export const SlideCover = memo(function SlideCover({
    active,
    prev,
    username,
    action,
    loading,
    failed,
    litBulbs,
}: CoverSlideProps) {
    const t = useTranslations();

    return (
        <SlideShell
            className="s1"
            title={t('title')}
            active={active}
            prev={prev}
            decor={
                <>
                    <Snow />
                    <Lights className="cover-lights" lit={loading ? litBulbs : undefined} />
                </>
            }
        >
            {loading || failed ? (
                <div className="cover-loading">{action}</div>
            ) : (
                <>
                    <div className="wrapped-label a1">{t.rich('cover.brand', { wrapped: renderSpan })}</div>
                    <div className="cover-year-wrap pop">
                        <div className="cover-year">{YEAR}</div>
                        <ChristmasHat className="cover-hat" />
                    </div>
                    <h2 className="cover-title a2">
                        {t('cover.titleBefore', { year: YEAR })}
                        <br />
                        <em>{t('cover.titleEm')}</em>
                    </h2>
                    {username ? <div className="cover-user a3">{t('cover.userYear', { username })}</div> : null}
                    <div className="cover-demo a4">
                        {/* Perched on the wish box, so it moves with it instead of sitting under it. */}
                        <ChristmasTree className="cover-tree" />
                        {t('cover.wish')}
                    </div>
                    {action ? <div className="cover-action a5">{action}</div> : null}
                </>
            )}
        </SlideShell>
    );
});

/** Long market titles push the best-trade line under the pager; keep it to about two lines. */
const MARKET_TITLE_MAX = 56;

function clip(text: string, max: number) {
    const chars = Array.from(text);
    return chars.length > max
        ? `${chars
              .slice(0, max - 1)
              .join('')
              .trimEnd()}…`
        : text;
}

export const SlidePosts = memo(function SlidePosts({ active, prev }: SlideState) {
    const t = useTranslations();
    const monthName = useMonthName();
    const { social } = useWrappedData().review;
    const peak = social.peak_post_month;
    const peakHours = social.peak_hours;
    const peakMonth = peak ? monthName(peak.month, 'short') : null;
    // "8月": the digits are set big and the unit small; "Aug" stays whole.
    const monthNumber = peakMonth ? /^\d+/.exec(peakMonth)?.[0] : undefined;
    // No posts: list the bound platforms instead (or Firefly when none is bound), per the PRD.
    const platforms = social.show_firefly
        ? 'Firefly'
        : (social.empty ? social.bound_platforms : social.active_platforms)
              .map((platform) => platform.name)
              .join(' · ');
    const unavailable = social.unavailable_platforms.map((id) => PLATFORM_NAMES[id]).join(' · ');

    return (
        <SlideShell className="s2" title={t('posts.kicker')} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t('posts.kicker')}</div>
            <div className="big post-num pop">
                <CountUp value={social.total_posts} active={active} />
            </div>
            <h2 className="cn-title a2" style={{ whiteSpace: 'pre-line' }}>
                {social.empty ? t('posts.emptyTitle') : t('posts.title')}
            </h2>
            {social.empty ? null : (
                <>
                    <div className="stat-row a3">
                        <div className="stat-box sb-blue">
                            <div className="lbl">{t('posts.peakMonthLbl')}</div>
                            <div className="val">
                                {monthNumber}
                                {monthNumber && peakMonth ? (
                                    <small>{peakMonth.slice(monthNumber.length)}</small>
                                ) : (
                                    (peakMonth ?? '—')
                                )}
                            </div>
                            {peak ? (
                                <div className="note">
                                    {t('posts.peakMonthNote', { count: peak.count.toLocaleString('en-US') })}
                                </div>
                            ) : null}
                        </div>
                        <div className="stat-box sb-pink">
                            <div className="lbl">{t('posts.peakHoursLbl')}</div>
                            <div className="val" style={{ fontSize: 38, paddingTop: 8, whiteSpace: 'nowrap' }}>
                                {peakHours ? (
                                    <>
                                        {`${peakHours.start_hour}–${peakHours.end_hour}`}
                                        <small>{t('posts.hoursSuffix')}</small>
                                    </>
                                ) : (
                                    '—'
                                )}
                            </div>
                            {peakHours ? (
                                <div className="note">
                                    {isNightHour(peakHours.start_hour)
                                        ? t('posts.peakHoursNote')
                                        : t('posts.peakHoursCount', { count: peakHours.count.toLocaleString('en-US') })}
                                </div>
                            ) : null}
                        </div>
                    </div>
                    <div
                        className="bars"
                        role="img"
                        aria-label={peak ? t('posts.chartLabel', { month: monthName(peak.month) }) : undefined}
                    >
                        {barHeights(social.monthly_posts.map((month) => month.count)).map((height, index) => (
                            <i
                                key={index}
                                className={peak && index === peak.month - 1 ? 'hot' : undefined}
                                style={stagger(index, { height: `${height}%` })}
                            />
                        ))}
                    </div>
                    <div className="bars-lbl a4" aria-hidden>
                        {Array.from({ length: 12 }, (_, i) => (
                            <span key={i}>{i + 1}</span>
                        ))}
                    </div>
                </>
            )}
            <div className="sub a5" style={{ marginTop: 18, fontWeight: 700 }}>
                {social.empty ? t('posts.emptyFooter') : platforms ? t('posts.footer', { platforms }) : null}
            </div>
            {social.empty && platforms ? (
                <div className="sub a5" style={{ marginTop: 6, fontSize: 13 }}>
                    {t('posts.emptyPlatforms', { platforms })}
                </div>
            ) : null}
            {unavailable ? (
                <div className="sub a5" style={{ marginTop: 6, fontSize: 13 }}>
                    {t('posts.unavailable', { platforms: unavailable })}
                </div>
            ) : null}
        </SlideShell>
    );
});

export const SlideTopPost = memo(function SlideTopPost({ active, prev }: SlideState) {
    const t = useTranslations();
    const format = useFormatter();
    const { review, profile } = useWrappedData();
    const post = review.top_liked_post;
    if (post.skip) return null;
    // "N× your average": one decimal, never divided by zero.
    const times = post.average_like_count > 0 ? Math.round((post.like_count / post.average_like_count) * 10) / 10 : 0;
    const kicker = post.emphasize_likes ? 'topPost.kicker' : 'topPost.latestKicker';

    return (
        <SlideShell className="s3" title={t(kicker)} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t(kicker)}</div>
            <h2 className="cn-title a1" style={{ whiteSpace: 'pre-line' }}>
                {post.emphasize_likes ? t('topPost.title') : t('topPost.latestTitle')}
            </h2>
            <div className="post-card a2">
                <div className="post-head">
                    <div className="avatar" style={{ background: mock.avatarColor }}>
                        {profile.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={profile.avatarUrl} alt="" />
                        ) : (
                            profile.username.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className="post-name">
                        {profile.username}
                        <small>
                            {format.dateTime(new Date(post.created_at * 1000), {
                                month: 'short',
                                day: 'numeric',
                                timeZone: 'UTC',
                            })}
                        </small>
                    </div>
                    <div className="post-net">{PLATFORM_NAMES[post.platform]}</div>
                </div>
                <div className="post-text">{post.text}</div>
                <div className="post-stats">
                    <span>
                        💬 <b>{post.reply_count.toLocaleString('en-US')}</b>
                    </span>
                    <span>
                        🔁 <b>{(post.repost_count + post.quote_count).toLocaleString('en-US')}</b>
                    </span>
                    <span>
                        ❤️ <b>{post.like_count.toLocaleString('en-US')}</b>
                    </span>
                </div>
            </div>
            {post.emphasize_likes ? (
                <>
                    <div className="likes-big a3">
                        <div className="n">
                            <CountUp value={post.like_count} active={active} delay={350} />
                        </div>
                        <div className="t">{t('topPost.likesUnit')}</div>
                    </div>
                    {times > 1 ? (
                        <div className="sub a4" style={{ marginTop: 14, fontWeight: 700 }}>
                            {t('topPost.footer', { times })}
                        </div>
                    ) : null}
                </>
            ) : null}
        </SlideShell>
    );
});

export const SlideMarket = memo(function SlideMarket({ active, prev }: SlideState) {
    const t = useTranslations();
    const monthName = useMonthName();
    const { prediction } = useWrappedData().review;
    const peak = prediction.peak_volume_month;

    return (
        <SlideShell className="s4" title={t('market.kicker')} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t('market.kicker')}</div>
            <h2 className="a2" style={{ whiteSpace: 'pre-line' }}>
                {prediction.empty ? t('market.emptyTitle') : t('market.title')}
            </h2>
            <div className="ticket a3">
                {prediction.empty ? null : (
                    <>
                        <div className="t-row">
                            <span>{t('market.volume')}</span>
                            <span className="v">
                                $
                                <CountUp
                                    value={prediction.total_prediction_volume}
                                    active={active}
                                    decimals={2}
                                    delay={350}
                                />
                            </span>
                        </div>
                        {peak ? (
                            <div className="t-row">
                                <span>{t('market.peakMonth')}</span>
                                <span className="v" style={{ fontFamily: 'var(--sans)', fontSize: 17 }}>
                                    {t('market.peakMonthValue', {
                                        month: monthName(peak.month, 'short'),
                                        volume: formatUsd(peak.volume),
                                    })}
                                </span>
                            </div>
                        ) : null}
                    </>
                )}
                <div className="t-row">
                    <span>{t('market.events')}</span>
                    <span className="v">
                        <CountUp value={prediction.joined_events_count} active={active} delay={350} />{' '}
                        <small>{t('market.eventsUnit')}</small>
                    </span>
                </div>
            </div>
            {prediction.empty ? (
                <div className="sub a4" style={{ marginTop: 18, fontWeight: 700 }}>
                    {t('market.emptyFooter')}
                </div>
            ) : null}
        </SlideShell>
    );
});

/** Top category big, then up to three more in a compact list; only shown when there is at least one. */
export const SlideCategories = memo(function SlideCategories({ active, prev }: SlideState) {
    const t = useTranslations();
    const [top, ...rest] = useWrappedData().review.categories.top;
    if (!top) return null;

    return (
        <SlideShell className="s4c" title={t('categories.kicker')} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t('categories.kicker')}</div>
            <h2 className="a2" style={{ whiteSpace: 'pre-line' }}>
                {t('categories.title')}
            </h2>
            <div className="market-name pop">
                <span>
                    {CATEGORY_EMOJI[top.key]} {top.label}
                </span>
                <br />
                {t('categories.kind')}
            </div>
            <div className="category-share a3">
                <div className="n">
                    <CountUp value={top.percentage} active={active} delay={350} />%
                </div>
                <div className="t">{t('categories.share')}</div>
            </div>
            {rest.length ? (
                <div className="ticket category-rest a4">
                    <div className="category-rest-title">{t('categories.rest')}</div>
                    {rest.slice(0, 3).map((category, index) => (
                        <div key={category.key} className="t-row">
                            <span>
                                {index + 2}. {CATEGORY_EMOJI[category.key]} {category.label}
                            </span>
                            <span className="v">{category.percentage}%</span>
                        </div>
                    ))}
                </div>
            ) : null}
        </SlideShell>
    );
});

export const SlideWinRate = memo(function SlideWinRate({ active, prev }: SlideState) {
    const t = useTranslations();
    const monthName = useMonthName();
    const { win_rate: winRate } = useWrappedData().review;
    const bestMonth = winRate.peak_winrate_month;
    const percent = winRate.peak_winrate_value ?? 0;
    const trade = winRate.best_single_trade;
    if (winRate.skip || !bestMonth) return null;

    return (
        <SlideShell className="s5" title={t('winRate.kicker')} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t('winRate.kicker')}</div>
            <h2 className="cn-title a1">{t('winRate.title')}</h2>
            <div className="gauge-wrap">
                <div className="rays" aria-hidden />
                <svg viewBox="0 0 300 300" aria-hidden>
                    <circle cx="150" cy="150" r="124" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="26" />
                    <circle
                        cx="150"
                        cy="150"
                        r="124"
                        fill="none"
                        stroke="#FFE23D"
                        strokeWidth="26"
                        strokeLinecap="round"
                        strokeDasharray={GAUGE_LENGTH}
                        className="gauge-arc"
                        strokeDashoffset={GAUGE_LENGTH * (1 - Math.min(100, Math.max(0, percent)) / 100)}
                    />
                </svg>
                <div className="gauge-center">
                    <div className="m">{monthName(bestMonth)}</div>
                    <div className="p">
                        <CountUp value={percent} active={active} decimals={1} suffix="%" delay={300} />
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>{t('winRate.predictRate')}</div>
                </div>
            </div>
            <div className="months" role="img" aria-label={t('winRate.chartLabel', { month: monthName(bestMonth) })}>
                {barHeights(
                    winRate.monthly.map((month) => month.win_rate),
                    100,
                ).map((height, index) => (
                    <i
                        key={index}
                        className={index === bestMonth - 1 ? 'hot' : undefined}
                        style={stagger(index, { height: `${height}%` })}
                    />
                ))}
            </div>
            <div className="months-lbl a3" aria-hidden>
                {Array.from({ length: 12 }, (_, i) => (
                    <span key={i} style={i + 1 === bestMonth ? { color: '#FFE23D' } : undefined}>
                        {i + 1}
                    </span>
                ))}
            </div>
            <div className="sub a4" style={{ marginTop: 20, textAlign: 'center', fontWeight: 700 }}>
                {trade
                    ? t('winRate.bestTrade', {
                          profit: `${trade.profit < 0 ? '-' : '+'}${formatUsd(trade.profit)}`,
                          market: clip(trade.market_title, MARKET_TITLE_MAX),
                          outcome: trade.outcome,
                      })
                    : t('winRate.footer')}
            </div>
        </SlideShell>
    );
});

interface LossSlideProps extends SlideState {
    hidden: boolean;
    onToggleHide: () => void;
}

export const SlideLoss = memo(function SlideLoss({ active, prev, hidden, onToggleHide }: LossSlideProps) {
    const t = useTranslations();
    const trade = useWrappedData().review.win_rate.worst_single_trade;
    if (!trade || trade.profit >= 0) return null;

    return (
        <SlideShell className="s6" title={t('loss.kicker')} active={active} prev={prev} decor={<Snow />}>
            <div className="kicker a1">{t('loss.kicker')}</div>
            <h2 className="cn-title a1" style={{ whiteSpace: 'pre-line' }}>
                {t('loss.title')}
            </h2>
            <div className={hidden ? 'loss-box a2 hidden-amt' : 'loss-box a2'}>
                <div className="lbl">{t('loss.lbl')}</div>
                <div className="loss-amt">
                    <span className="real">
                        -$
                        <CountUp value={-trade.profit} active={!!active && !hidden} decimals={2} delay={0} />
                    </span>
                    <span className="masked">
                        <span className="sr-only">{t('loss.hidden')}</span>
                    </span>
                </div>
                <div className="loss-market">
                    {t('loss.marketLabel', { market: trade.market_title, outcome: trade.outcome })}
                </div>
                <button
                    className="btn btn-white loss-btn"
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        onToggleHide();
                    }}
                >
                    {hidden ? t('loss.show') : t('loss.hide')}
                </button>
            </div>
            <div className="joke a3">
                {t('loss.joke')}
                <small>{t('loss.jokeSign')}</small>
            </div>
        </SlideShell>
    );
});

export const SlideBlessing = memo(function SlideBlessing({ active, prev }: SlideState) {
    const t = useTranslations();
    const locale = useLocale();
    const { review, profile } = useWrappedData();
    const paragraphs = displayGreeting(review.greeting.text, locale, t('blessing.fallback'))
        .split(/\n+/)
        .filter(Boolean);

    return (
        <SlideShell
            className="s7"
            title={t('blessing.kicker')}
            active={active}
            prev={prev}
            decor={
                <>
                    <Snow />
                    <Lights style={{ bottom: 44 }} />
                </>
            }
        >
            <div className="kicker a1">{t('blessing.kicker')}</div>
            <div className="letter a2">
                <h2 style={{ whiteSpace: 'pre-line' }}>
                    {t.rich('blessing.title', {
                        username: profile.username,
                        to: renderToSpan,
                    })}
                </h2>
                {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                ))}
            </div>
        </SlideShell>
    );
});

interface PassSlideProps extends SlideState {
    sheet: 'share' | 'friends' | null;
    onOpenShare: () => void;
    onCloseSheet: () => void;
    /** Opens the friend picker; picking one comes back through `onPickFriend`. */
    onMentionShare: () => void;
    /** Campaign URL for the signed-in account, including `sid` when that account has one. */
    shareUrl: string;
    /** Where the share sheet posts the card: a picked friend, a post without an @, or nowhere (save only). */
    shareTo: Friend | 'post' | null;
    onPickFriend: (friend: Friend) => void;
    /** From the picker when there is no one to @: post the card without a mention. */
    onPostWithoutFriend: () => void;
    /** Gets the rendered share card, which is redrawn into the saved image. */
    onSaveShare: (card: HTMLElement) => void;
    /** Opens Compose for `shareTo` with the rendered share card. */
    onShareToFriend: (card: HTMLElement) => void;
    toast: { text: string; shown: boolean } | null;
}

export const SlidePass = memo(function SlidePass({
    active,
    prev,
    sheet,
    onOpenShare,
    onCloseSheet,
    onMentionShare,
    shareUrl,
    shareTo,
    onPickFriend,
    onPostWithoutFriend,
    onSaveShare,
    onShareToFriend,
    toast,
}: PassSlideProps) {
    const t = useTranslations();
    const monthName = useMonthName();
    const { review, profile } = useWrappedData();
    const username = profile.username;
    const year = YEAR;
    const topPost = review.top_liked_post;
    const [topCategory] = review.categories.top;
    const winRate = review.win_rate;
    const shareCardRef = useRef<HTMLDivElement>(null);

    return (
        <section className={slideClass('s8', active, prev)} aria-label={t('pass.tip')}>
            <div className="bg" />
            <div className="decor" aria-hidden>
                <Snow />
            </div>
            <div className="content">
                <h2 className="pass-title a1" style={{ whiteSpace: 'pre-line' }}>
                    {t.rich('pass.title', { username, b: renderBold })}
                </h2>
                <div className="avatar-stage pop">
                    <div className="rays" aria-hidden />
                    <div className="avatar-big">
                        {profile.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={profile.avatarUrl} alt="" />
                        ) : (
                            <svg viewBox="0 0 160 160" width="100%" height="100%" aria-hidden>
                                <rect width="160" height="160" fill="#C4A8FF" />
                                <circle cx="80" cy="66" r="34" fill="#FFD2B0" />
                                <path d="M22 160c4-40 30-56 58-56s54 16 58 56z" fill="#2F6BFF" />
                                <circle cx="68" cy="66" r="4" fill="#120A2A" />
                                <circle cx="92" cy="66" r="4" fill="#120A2A" />
                                <path
                                    d="M68 80c6 6 18 6 24 0"
                                    stroke="#120A2A"
                                    strokeWidth="3.5"
                                    fill="none"
                                    strokeLinecap="round"
                                />
                                <circle cx="58" cy="76" r="5" fill="#FF7AC6" opacity=".7" />
                                <circle cx="102" cy="76" r="5" fill="#FF7AC6" opacity=".7" />
                            </svg>
                        )}
                    </div>
                    <ChristmasHat className="hat sway" />
                </div>
                <div className="pass-actions a4">
                    <div className="pass-tip">{t('pass.tip')}</div>
                    <button
                        className="btn btn-yellow"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenShare();
                        }}
                    >
                        {t('pass.shareCard')}
                    </button>
                    <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onMentionShare();
                        }}
                    >
                        {t('pass.mentionShare')}
                    </button>
                </div>
            </div>

            <Sheet open={sheet === 'share'} title={t('pass.shareTitle')} onClose={onCloseSheet}>
                <div className="share-card" ref={shareCardRef}>
                    <div className="sc-bg" />
                    <div className="sc-in">
                        <div className="sc-head">
                            <div className="sc-brand">
                                {t.rich('cover.brand', {
                                    wrapped: renderSpan,
                                })}
                            </div>
                            <div className="demo-pill">{t('pass.shareEdition')}</div>
                        </div>
                        <div style={{ fontSize: 26, fontWeight: 900, marginTop: 10, lineHeight: 1.15 }}>
                            <span className="sc-headline">{t('pass.shareHeadline', { username, year })}</span>
                            <br />
                            <span className="sc-hat-line" style={{ color: '#FFE23D' }}>
                                {t('pass.shareHatLine')}
                            </span>
                        </div>
                        <div className="sc-grid">
                            <div className="sc-cell">
                                <div className="l">{t('pass.statPosts')}</div>
                                <div className="v">{review.social.total_posts.toLocaleString('en-US')}</div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statLikes')}</div>
                                <div className="v">
                                    {topPost.skip ? '—' : topPost.like_count.toLocaleString('en-US')}
                                </div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statMarket')}</div>
                                {/* An empty cell keeps the number font, so its dash matches the other cells. */}
                                <div className={topCategory ? 'v text' : 'v'}>
                                    {topCategory ? t('pass.statMarketValue', { name: topCategory.label }) : '—'}
                                </div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statWin')}</div>
                                <div className="v">
                                    {winRate.peak_winrate_month && winRate.peak_winrate_value !== null
                                        ? t('pass.statWinValue', {
                                              month: monthName(winRate.peak_winrate_month, 'short'),
                                              pct: winRate.peak_winrate_value,
                                          })
                                        : '—'}
                                </div>
                            </div>
                        </div>
                        <div className="sc-foot">
                            <div className="sc-footer">{t('pass.shareFooter')}</div>
                            <div className="sc-qr">
                                <QRCode value={shareUrl} size={60} bgColor="#ffffff" fgColor="#120a2a" level="M" />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="share-row">
                    {/* Posting gets only the post button; saving is the "Save share image" path. */}
                    {shareTo ? (
                        <button
                            className="btn btn-yellow"
                            type="button"
                            onClick={() => {
                                if (shareCardRef.current) onShareToFriend(shareCardRef.current);
                            }}
                        >
                            {shareTo === 'post' ? t('pass.post') : t('pass.shareTo', { handle: shareTo.handle })}
                        </button>
                    ) : (
                        <button
                            className="btn btn-yellow"
                            type="button"
                            onClick={() => {
                                if (shareCardRef.current) onSaveShare(shareCardRef.current);
                            }}
                        >
                            {t('pass.save')}
                        </button>
                    )}
                    <button className="btn btn-white" type="button" onClick={onCloseSheet}>
                        {shareTo ? t('pass.cancel') : t('pass.close')}
                    </button>
                </div>
            </Sheet>

            <Sheet open={sheet === 'friends'} title={t('pass.friendsTitle')} onClose={onCloseSheet}>
                {sheet === 'friends' ? (
                    <FriendPicker onPick={onPickFriend} onPostWithout={onPostWithoutFriend} />
                ) : null}
            </Sheet>

            <div className={toast?.shown ? 'toast show' : 'toast'} aria-live="polite">
                {toast?.text}
            </div>
        </section>
    );
});
