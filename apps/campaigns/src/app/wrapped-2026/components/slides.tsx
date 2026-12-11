'use client';

import { useTranslations } from 'next-intl';
import { memo, type ReactNode } from 'react';

import { ChristmasHat } from '#/app/wrapped-2026/components/ChristmasHat.js';
import { Lights } from '#/app/wrapped-2026/components/Lights.js';
import { Snow } from '#/app/wrapped-2026/components/Snow.js';
import { mockWrapped } from '#/app/wrapped-2026/mock.js';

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
        <section className={slideClass(className, active, prev)} data-title={title}>
            <div className="bg" />
            <div className="decor">{decor}</div>
            <div className="content">{children}</div>
        </section>
    );
}

interface SlideState {
    active: boolean;
    prev: boolean;
}

const data = mockWrapped;

export const SlideCover = memo(function SlideCover({ active, prev }: SlideState) {
    const t = useTranslations();

    return (
        <SlideShell
            className="s1"
            title={t('title')}
            active={active}
            prev={prev}
            decor={
                <>
                    <Snow
                        flakes={[
                            { left: 22, top: 470, size: 18, duration: 7, delay: 0 },
                            { left: 352, top: 470, size: 22, duration: 8, delay: 2 },
                            { left: 346, top: 640, size: 14, duration: 9, delay: 4 },
                        ]}
                    />
                    <Lights className="cover-lights" />
                    <svg
                        style={{ position: 'absolute', left: -70, top: 520, width: 170, opacity: 0.95 }}
                        viewBox="0 0 200 200"
                        aria-hidden
                    >
                        <g fill="#FFE23D">
                            <rect x="12" y="95" width="176" height="10" rx="5" />
                            <rect x="95" y="12" width="10" height="176" rx="5" />
                            <rect x="12" y="95" width="176" height="10" rx="5" transform="rotate(45 100 100)" />
                            <rect x="12" y="95" width="176" height="10" rx="5" transform="rotate(-45 100 100)" />
                        </g>
                    </svg>
                </>
            }
        >
            <div className="wrapped-label a1">
                {t.rich('cover.brand', { wrapped: (chunks) => <span>{chunks}</span> })}
            </div>
            <div className="cover-year-wrap pop">
                <div className="cover-year">{data.year}</div>
                <ChristmasHat className="cover-hat" />
            </div>
            <div className="cover-title a2">
                {t('cover.titleBefore', { year: data.year })}
                <br />
                <em>{t('cover.titleEm')}</em>
            </div>
            <div className="cover-user a3">{t('cover.userYear', { username: data.username })}</div>
            <div className="cover-demo a4">{t('cover.wish')}</div>
            <div className="tap-tip a5">{t('cover.tapTip')}</div>
        </SlideShell>
    );
});

export const SlidePosts = memo(function SlidePosts({ active, prev }: SlideState) {
    const t = useTranslations();
    const { posts } = data;

    return (
        <SlideShell
            className="s2"
            title={t('posts.kicker')}
            active={active}
            prev={prev}
            decor={
                <Snow
                    flakes={[
                        { left: 356, top: 300, size: 20, duration: 7, delay: 0 },
                        { left: 14, top: 620, size: 16, duration: 8, delay: 2 },
                        { left: 356, top: 560, size: 12, duration: 9, delay: 4 },
                    ]}
                />
            }
        >
            <div className="kicker a1">{t('posts.kicker')}</div>
            <div className="big post-num pop">{posts.total.toLocaleString('en-US')}</div>
            <h2 className="cn-title a2" style={{ whiteSpace: 'pre-line' }}>
                {t('posts.title')}
            </h2>
            <div className="stat-row a3">
                <div className="stat-box sb-blue">
                    <div className="lbl">{t('posts.peakMonthLbl')}</div>
                    <div className="val">
                        {posts.peakMonth}
                        <small>{t('posts.monthSuffix')}</small>
                    </div>
                    <div className="note">{t('posts.peakMonthNote', { count: posts.peakMonthCount })}</div>
                </div>
                <div className="stat-box sb-pink">
                    <div className="lbl">{t('posts.peakHoursLbl')}</div>
                    <div className="val" style={{ fontSize: 38, paddingTop: 8, whiteSpace: 'nowrap' }}>
                        {posts.peakHours}
                        <small>{t('posts.hoursSuffix')}</small>
                    </div>
                    <div className="note">{t('posts.peakHoursNote')}</div>
                </div>
            </div>
            <div className="bars a4">
                {posts.monthlyHeights.map((height, index) => (
                    <i
                        key={index}
                        className={index === posts.peakMonth - 1 ? 'hot' : undefined}
                        style={{ height: `${height}%` }}
                    />
                ))}
            </div>
            <div className="bars-lbl a4">
                {Array.from({ length: 12 }, (_, i) => (
                    <span key={i}>{i + 1}</span>
                ))}
            </div>
            <div className="sub a5" style={{ marginTop: 18, fontWeight: 700 }}>
                {t('posts.footer')}
            </div>
        </SlideShell>
    );
});

export const SlideTopPost = memo(function SlideTopPost({ active, prev }: SlideState) {
    const t = useTranslations();
    const { topPost, displayName, username, avatarLetter, avatarColor } = data;

    return (
        <SlideShell
            className="s3"
            title={t('topPost.kicker')}
            active={active}
            prev={prev}
            decor={
                <Snow
                    flakes={[
                        { left: 356, top: 200, size: 18, duration: 7, delay: 0 },
                        { left: 16, top: 640, size: 20, duration: 8, delay: 2 },
                    ]}
                />
            }
        >
            <div className="kicker a1">{t('topPost.kicker')}</div>
            <h2 className="cn-title a1" style={{ whiteSpace: 'pre-line' }}>
                {t('topPost.title')}
            </h2>
            <div className="post-card a2">
                <div className="post-head">
                    <div className="avatar" style={{ background: avatarColor }}>
                        {avatarLetter}
                    </div>
                    <div className="post-name">
                        {displayName}
                        <small>
                            @{username} · {t('mock.dateLabel')}
                        </small>
                    </div>
                    <div className="post-net">{topPost.network}</div>
                </div>
                <div className="post-text">{t('mock.postText')}</div>
                <div className="post-stats">
                    <span>
                        💬 <b>{topPost.replies}</b>
                    </span>
                    <span>
                        🔁 <b>{topPost.reposts}</b>
                    </span>
                    <span>
                        ❤️ <b>{topPost.likes.toLocaleString('en-US')}</b>
                    </span>
                </div>
            </div>
            <div className="likes-big a3">
                <div className="n">{topPost.likes.toLocaleString('en-US')}</div>
                <div className="t">{t('topPost.likesUnit')}</div>
            </div>
            <div className="sub a4" style={{ marginTop: 14, fontWeight: 700 }}>
                {t('topPost.footer', { times: topPost.likesVsAverage })}
            </div>
        </SlideShell>
    );
});

export const SlideMarket = memo(function SlideMarket({ active, prev }: SlideState) {
    const t = useTranslations();
    const { market } = data;

    return (
        <SlideShell
            className="s4"
            title={t('market.kicker')}
            active={active}
            prev={prev}
            decor={
                <Snow
                    flakes={[
                        { left: 356, top: 200, size: 18, duration: 7, delay: 0 },
                        { left: 18, top: 700, size: 16, duration: 8, delay: 2 },
                    ]}
                />
            }
        >
            <div className="kicker a1">{t('market.kicker')}</div>
            <h2 className="a2" style={{ whiteSpace: 'pre-line' }}>
                {t('market.title')}
            </h2>
            <div className="market-name pop">
                <span>{market.name}</span>
                <br />
                {t('market.kind')}
            </div>
            <div className="ticket a3">
                <div className="t-row">
                    <span>{t('market.trades')}</span>
                    <span className="v">
                        {market.trades} <small>{t('market.tradesUnit')}</small>
                    </span>
                </div>
                <div className="t-row">
                    <span>{t('market.share')}</span>
                    <span className="v">
                        {market.sharePercent}
                        <small>%</small>
                    </span>
                </div>
                <div className="t-row">
                    <span>{t('market.favoriteSub')}</span>
                    <span className="v" style={{ fontFamily: 'var(--sans)', fontSize: 17 }}>
                        {t('mock.favoriteSub')}
                    </span>
                </div>
            </div>
            <div className="chips a4">
                {market.chips.map((chip) => (
                    <div key={chip.key} className={chip.active ? 'chip on' : 'chip'}>
                        {t(`market.${chip.key}`, { pct: chip.percent })}
                    </div>
                ))}
            </div>
        </SlideShell>
    );
});

export const SlideWinRate = memo(function SlideWinRate({ active, prev }: SlideState) {
    const t = useTranslations();
    const { winRate } = data;

    return (
        <SlideShell
            className="s5"
            title={t('winRate.kicker')}
            active={active}
            prev={prev}
            decor={
                <Snow
                    flakes={[
                        { left: 18, top: 300, size: 16, duration: 7, delay: 0 },
                        { left: 356, top: 360, size: 20, duration: 8, delay: 2 },
                        { left: 20, top: 640, size: 14, duration: 9, delay: 4 },
                    ]}
                />
            }
        >
            <div className="kicker a1">{t('winRate.kicker')}</div>
            <h2 className="cn-title a1">{t('winRate.title')}</h2>
            <div className="gauge-wrap pop">
                <svg viewBox="0 0 300 300">
                    <circle cx="150" cy="150" r="124" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="26" />
                    <circle
                        cx="150"
                        cy="150"
                        r="124"
                        fill="none"
                        stroke="#FFE23D"
                        strokeWidth="26"
                        strokeLinecap="round"
                        strokeDasharray="779"
                        strokeDashoffset={winRate.gaugeDashOffset}
                    />
                </svg>
                <div className="gauge-center">
                    <div className="m">{t('winRate.month', { month: winRate.bestMonth })}</div>
                    <div className="p">{winRate.percent}%</div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>{t('winRate.predictRate')}</div>
                </div>
            </div>
            <div className="months a3">
                {winRate.monthlyHeights.map((height, index) => (
                    <i
                        key={index}
                        className={index === winRate.bestMonth - 1 ? 'hot' : undefined}
                        style={{ height: `${height}%` }}
                    />
                ))}
            </div>
            <div className="months-lbl a3">
                {Array.from({ length: 12 }, (_, i) => (
                    <span key={i} style={i + 1 === winRate.bestMonth ? { color: '#FFE23D' } : undefined}>
                        {i + 1}
                    </span>
                ))}
            </div>
            <div className="sub a4" style={{ marginTop: 20, textAlign: 'center', fontWeight: 700 }}>
                {t('winRate.footer')}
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
    const { loss } = data;

    return (
        <SlideShell
            className="s6"
            title={t('loss.kicker')}
            active={active}
            prev={prev}
            decor={
                <Snow
                    flakes={[
                        { left: 356, top: 200, size: 18, duration: 7, delay: 0 },
                        { left: 18, top: 700, size: 16, duration: 8, delay: 2 },
                    ]}
                />
            }
        >
            <div className="kicker a1">{t('loss.kicker')}</div>
            <h2 className="cn-title a1" style={{ whiteSpace: 'pre-line' }}>
                {t('loss.title')}
            </h2>
            <div className={hidden ? 'loss-box a2 hidden-amt' : 'loss-box a2'}>
                <div className="lbl">{t('loss.lbl')}</div>
                <div className="loss-amt">
                    <span className="real">{loss.amountLabel}</span>
                    <span className="masked" aria-label={t('loss.hidden')} />
                </div>
                <div className="loss-market">{t('loss.marketLabel')}</div>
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
    const { username, posts, market, winRate } = data;

    return (
        <SlideShell
            className="s7"
            title={t('blessing.kicker')}
            active={active}
            prev={prev}
            decor={
                <>
                    <Snow
                        flakes={[
                            { left: 20, top: 600, size: 16, duration: 7, delay: 0 },
                            { left: 352, top: 600, size: 20, duration: 8, delay: 2 },
                        ]}
                    />
                    <Lights style={{ bottom: 44 }} />
                </>
            }
        >
            <div className="kicker a1">{t('blessing.kicker')}</div>
            <div className="letter a2">
                <h2 style={{ whiteSpace: 'pre-line' }}>
                    {t.rich('blessing.title', {
                        username,
                        to: (chunks) => <span className="to">{chunks}</span>,
                    })}
                </h2>
                <p>
                    {t('blessing.p1', {
                        posts: posts.total.toLocaleString('en-US'),
                        peakMonth: posts.peakMonth,
                        market: market.name,
                        bestMonth: winRate.bestMonth,
                    })}
                </p>
                <p>{t('blessing.p2')}</p>
                <p>{t('blessing.p3')}</p>
            </div>
        </SlideShell>
    );
});

interface PassSlideProps extends SlideState {
    selectedFriend: string | null;
    onSelectFriend: (handle: string | null) => void;
    sheet: 'pass' | 'share' | null;
    onOpenPass: () => void;
    onOpenShare: () => void;
    onCloseSheet: () => void;
    onSendHat: () => void;
    onSaveShare: () => void;
    toast: string | null;
}

export const SlidePass = memo(function SlidePass({
    active,
    prev,
    selectedFriend,
    onSelectFriend,
    sheet,
    onOpenPass,
    onOpenShare,
    onCloseSheet,
    onSendHat,
    onSaveShare,
    toast,
}: PassSlideProps) {
    const t = useTranslations();
    const { fromFriend, hatPassCount, username, posts, topPost, market, winRate, friends, year } = data;

    return (
        <section className={slideClass('s8', active, prev)} data-title={t('pass.tip')}>
            <div className="bg" />
            <div className="decor">
                <Snow
                    flakes={[
                        { left: 24, top: 150, size: 18, duration: 7, delay: 0 },
                        { left: 350, top: 170, size: 22, duration: 8, delay: 2 },
                        { left: 30, top: 470, size: 14, duration: 9, delay: 4 },
                        { left: 344, top: 470, size: 16, duration: 10, delay: 6 },
                    ]}
                />
            </div>
            <div className="content">
                <div className="pass-title a1" style={{ whiteSpace: 'pre-line' }}>
                    {t.rich('pass.title', {
                        friend: fromFriend,
                        b: (chunks) => <b>{chunks}</b>,
                    })}
                </div>
                <div className="avatar-stage pop">
                    <div className="avatar-big">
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
                    </div>
                    <ChristmasHat className="hat sway" />
                </div>
                <div className="count-pill a3">
                    {t.rich('pass.count', {
                        count: hatPassCount,
                        b: (chunks) => <b>{chunks}</b>,
                    })}
                </div>
                <div className="pass-actions a4">
                    <div className="pass-tip">{t('pass.tip')}</div>
                    <button
                        className="btn btn-yellow"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenPass();
                        }}
                    >
                        {t('pass.sendHat')}
                    </button>
                    <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenShare();
                        }}
                    >
                        {t('pass.shareCard')}
                    </button>
                </div>
            </div>

            <div className={sheet ? 'modal-mask open' : 'modal-mask'} onClick={onCloseSheet} />

            <div className={sheet === 'pass' ? 'sheet open' : 'sheet'}>
                <div className="grab" />
                <h3>{t('pass.sheetTitle')}</h3>
                <div className="sub2">{t('pass.sheetSub')}</div>
                <div className="friends">
                    {friends.map((friend) => {
                        const selected = selectedFriend === friend.handle;
                        return (
                            <div
                                key={friend.handle}
                                className={selected ? 'friend sel' : 'friend'}
                                role="button"
                                tabIndex={0}
                                onClick={() => onSelectFriend(selected ? null : friend.handle)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                        event.preventDefault();
                                        onSelectFriend(selected ? null : friend.handle);
                                    }
                                }}
                            >
                                <div className="avatar" style={{ background: friend.color }}>
                                    {friend.letter}
                                </div>
                                <span>@{friend.handle}</span>
                                <div className="check">{selected ? '✓' : ''}</div>
                            </div>
                        );
                    })}
                </div>
                <div className="share-row">
                    <button className="btn btn-pink" type="button" onClick={onSendHat}>
                        {t('pass.send')}
                    </button>
                    <button className="btn btn-white" type="button" onClick={onCloseSheet}>
                        {t('pass.cancel')}
                    </button>
                </div>
            </div>

            <div className={sheet === 'share' ? 'sheet open' : 'sheet'}>
                <div className="grab" />
                <h3>{t('pass.shareTitle')}</h3>
                <div className="share-card">
                    <div className="sc-bg" />
                    <div className="sc-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div
                                style={{
                                    fontFamily: 'var(--num)',
                                    letterSpacing: '.1em',
                                    fontSize: 12,
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {t.rich('cover.brand', {
                                    wrapped: (chunks) => (
                                        <span
                                            style={{
                                                fontFamily: 'var(--sans)',
                                                fontWeight: 900,
                                                letterSpacing: '.05em',
                                            }}
                                        >
                                            {chunks}
                                        </span>
                                    ),
                                })}
                            </div>
                            <div className="demo-pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                                {t('pass.shareEdition')}
                            </div>
                        </div>
                        <div style={{ fontSize: 26, fontWeight: 900, marginTop: 10, lineHeight: 1.15 }}>
                            {t('pass.shareHeadline', { username, year })}
                            <br />
                            <span style={{ color: '#FFE23D' }}>{t('pass.shareHatLine')}</span>
                        </div>
                        <div className="sc-grid">
                            <div className="sc-cell">
                                <div className="l">{t('pass.statPosts')}</div>
                                <div className="v">{posts.total.toLocaleString('en-US')}</div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statLikes')}</div>
                                <div className="v">{topPost.likes.toLocaleString('en-US')}</div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statMarket')}</div>
                                <div className="v" style={{ fontFamily: 'var(--sans)', fontWeight: 900, fontSize: 18 }}>
                                    {t('pass.statMarketValue', { name: market.name })}
                                </div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">{t('pass.statWin')}</div>
                                <div className="v">
                                    {t('pass.statWinValue', { month: winRate.bestMonth, pct: winRate.percent })}
                                </div>
                            </div>
                        </div>
                        <div style={{ marginTop: 'auto', fontSize: 12, fontWeight: 700, opacity: 0.9 }}>
                            {t('pass.shareFooter', { friend: fromFriend })}
                        </div>
                    </div>
                </div>
                <div className="share-row">
                    <button className="btn btn-yellow" type="button" onClick={onSaveShare}>
                        {t('pass.save')}
                    </button>
                    <button className="btn btn-white" type="button" onClick={onCloseSheet}>
                        {t('pass.close')}
                    </button>
                </div>
            </div>

            <div className={toast ? 'toast show' : 'toast'}>{toast}</div>
        </section>
    );
});
