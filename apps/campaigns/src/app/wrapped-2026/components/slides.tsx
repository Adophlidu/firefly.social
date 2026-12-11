'use client';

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
    return (
        <SlideShell
            className="s1"
            title="封面"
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
                    <Lights style={{ top: 58 }} />
                    <svg
                        style={{ position: 'absolute', left: -70, top: 520, width: 170, opacity: 0.95 }}
                        viewBox="0 0 200 200"
                        aria-hidden
                    >
                        <path
                            d="M0 100h200M100 0v200M30 30l140 140M170 30L30 170"
                            stroke="#FFE23D"
                            strokeWidth="10"
                            strokeLinecap="round"
                        />
                    </svg>
                </>
            }
        >
            <div className="wrapped-label a1">
                FIREFLY <span>WRAPPED</span> · 圣诞版
            </div>
            <div style={{ position: 'relative', display: 'inline-block' }} className="pop">
                <div className="cover-year">{data.year}</div>
                <ChristmasHat className="cover-hat" />
            </div>
            <div className="cover-title a2">
                你的 {data.year}，
                <br />
                <em>戴上圣诞帽</em>
            </div>
            <div className="cover-user a3">@{data.username} 的年度回顾</div>
            <div className="cover-demo a4">
                🎄 这是一个 <b>Demo 演示</b>：页面中的用户名、数字与帖子内容均为
                <b>示例数据</b>，不代表任何真实用户。
            </div>
            <div className="tap-tip a5">点击右侧开始 →</div>
        </SlideShell>
    );
});

export const SlidePosts = memo(function SlidePosts({ active, prev }: SlideState) {
    const { posts } = data;
    return (
        <SlideShell
            className="s2"
            title="发帖"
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
            <div className="kicker a1">POSTS · 发帖</div>
            <div className="big post-num pop">{posts.total.toLocaleString('en-US')}</div>
            <h2 className="cn-title a2">
                条帖子，是你今年
                <br />
                在链上留下的脚印
            </h2>
            <div className="stat-row a3">
                <div className="stat-box sb-blue">
                    <div className="lbl">发帖最多的月份</div>
                    <div className="val">
                        {posts.peakMonth}
                        <small>月</small>
                    </div>
                    <div className="note">这个月你发了 {posts.peakMonthCount} 条</div>
                </div>
                <div className="stat-box sb-pink">
                    <div className="lbl">最爱冒泡的时段</div>
                    <div className="val" style={{ fontSize: 38, paddingTop: 8, whiteSpace: 'nowrap' }}>
                        {posts.peakHours}
                        <small>点</small>
                    </div>
                    <div className="note">夜猫子认证 🦉</div>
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
                同步发布到 X · Farcaster · Lens · Bluesky，一条顶四条 ✨
            </div>
        </SlideShell>
    );
});

export const SlideTopPost = memo(function SlideTopPost({ active, prev }: SlideState) {
    const { topPost, displayName, username, avatarLetter, avatarColor } = data;
    return (
        <SlideShell
            className="s3"
            title="最多赞"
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
            <div className="kicker a1">TOP POST · 最多赞</div>
            <h2 className="cn-title a1">
                这一条，
                <br />
                全场为你点赞 ❤️
            </h2>
            <div className="post-card a2">
                <div className="post-head">
                    <div className="avatar" style={{ background: avatarColor }}>
                        {avatarLetter}
                    </div>
                    <div className="post-name">
                        {displayName}
                        <small>
                            @{username} · {topPost.dateLabel}
                        </small>
                    </div>
                    <div className="post-net">{topPost.network}</div>
                </div>
                <div className="post-text">{topPost.text}</div>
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
                <div className="t">个赞</div>
            </div>
            <div className="sub a4" style={{ marginTop: 14, fontWeight: 700 }}>
                比你全年平均每条多了 {topPost.likesVsAverage} 倍，这条是真的会说话。
            </div>
        </SlideShell>
    );
});

export const SlideMarket = memo(function SlideMarket({ active, prev }: SlideState) {
    const { market } = data;
    return (
        <SlideShell
            className="s4"
            title="最常交易市场"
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
            <div className="kicker a1">FAVORITE MARKET · 最常交易</div>
            <h2 className="a2">
                这一年，你最常出手的
                <br />
                市场是
            </h2>
            <div className="market-name pop">
                <span>{market.name}</span>
                <br />
                {market.kind}
            </div>
            <div className="ticket a3">
                <div className="t-row">
                    <span>参与交易次数</span>
                    <span className="v">
                        {market.trades} <small>次</small>
                    </span>
                </div>
                <div className="t-row">
                    <span>占全年交易</span>
                    <span className="v">
                        {market.sharePercent}
                        <small>%</small>
                    </span>
                </div>
                <div className="t-row">
                    <span>最爱的子盘</span>
                    <span className="v" style={{ fontFamily: 'var(--sans)', fontSize: 17 }}>
                        {market.favoriteSub}
                    </span>
                </div>
            </div>
            <div className="chips a4">
                {market.chips.map((chip) => (
                    <div key={chip.label} className={chip.active ? 'chip on' : 'chip'}>
                        {chip.label}
                    </div>
                ))}
            </div>
        </SlideShell>
    );
});

export const SlideWinRate = memo(function SlideWinRate({ active, prev }: SlideState) {
    const { winRate } = data;
    return (
        <SlideShell
            className="s5"
            title="胜率最高月份"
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
            <div className="kicker a1">BEST MONTH · 胜率</div>
            <h2 className="cn-title a1">你手感最烫的一个月</h2>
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
                    <div className="m">{winRate.bestMonth} 月</div>
                    <div className="p">{winRate.percent}%</div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>预测胜率</div>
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
                那个月你的判断，比圣诞老人的路线还准 🎅
            </div>
        </SlideShell>
    );
});

interface LossSlideProps extends SlideState {
    hidden: boolean;
    onToggleHide: () => void;
}

export const SlideLoss = memo(function SlideLoss({ active, prev, hidden, onToggleHide }: LossSlideProps) {
    const { loss } = data;
    return (
        <SlideShell
            className="s6"
            title="最大亏损"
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
            <div className="kicker a1">OOPS · 年度彩蛋</div>
            <h2 className="cn-title a1">
                今年亏得最大的一笔…
                <br />
                我们小声说 🤫
            </h2>
            <div className={hidden ? 'loss-box a2 hidden-amt' : 'loss-box a2'}>
                <div className="lbl">单笔最大亏损（已实现）</div>
                <div className="loss-amt">
                    <span className="real">{loss.amountLabel}</span>
                    <span className="masked" aria-label="已隐藏" />
                </div>
                <div className="loss-market">{loss.marketLabel}</div>
                <button
                    className="btn btn-white loss-btn"
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        onToggleHide();
                    }}
                >
                    {hidden ? '👀 显示这个' : '🙈 隐藏这个'}
                </button>
            </div>
            <div className="joke a3">
                没关系，圣诞老人说：袜子里的礼物迟早会补回来的。明年的你，一定更会看盘 🧦
                <small>—— 来自一只路过的麋鹿</small>
            </div>
        </SlideShell>
    );
});

export const SlideBlessing = memo(function SlideBlessing({ active, prev }: SlideState) {
    const { username, posts, market, winRate } = data;
    return (
        <SlideShell
            className="s7"
            title="圣诞祝福"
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
            <div className="kicker a1">
                <span className="ai-tag">✦ Firefly AI</span> CHRISTMAS WISH
            </div>
            <div className="letter a2">
                <h2>
                    致 <span className="to">@{username}</span> 的
                    <br />
                    圣诞祝福 🎄
                </h2>
                <p>
                    这一年，你写下了 {posts.total.toLocaleString('en-US')} 条帖子，在 {posts.peakMonth}{' '}
                    月最爱深夜冒泡；你在 {market.name} 的盘口里认真做判断，也在 {winRate.bestMonth}{' '}
                    月迎来了手感最烫的时刻。
                </p>
                <p>就算有一笔让你捂脸的亏损，也只是圣诞树下那个包装丑了一点的礼物——拆开以后，依然是成长。</p>
                <p>愿这个圣诞，你被温柔和好消息包围；新的一年，继续在 Firefly 遇见有趣的人和值得下注的故事。</p>
                <div className="sign">
                    <span>——</span>
                    <span className="sig">Firefly AI</span>
                </div>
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
    const { fromFriend, hatPassCount, username, posts, topPost, market, winRate, friends, year } = data;

    return (
        <section className={slideClass('s8', active, prev)} data-title="戴圣诞帽传递">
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
                <div className="pass-title a1">
                    <b>@{fromFriend}</b>
                    <br />
                    给你戴上了圣诞帽 🎅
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
                    这顶圣诞帽已经传递了 <b>{hatPassCount}</b> 次 · 示例
                </div>
                <div className="pass-actions a4">
                    <div className="pass-tip">把圣诞帽传下去 🎁</div>
                    <button
                        className="btn btn-yellow"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenPass();
                        }}
                    >
                        🎅 送出圣诞帽
                    </button>
                    <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpenShare();
                        }}
                    >
                        🖼️ 生成分享图
                    </button>
                </div>
            </div>

            <div className={sheet ? 'modal-mask open' : 'modal-mask'} onClick={onCloseSheet} />

            <div className={sheet === 'pass' ? 'sheet open' : 'sheet'}>
                <div className="grab" />
                <h3>把圣诞帽传下去 🎁</h3>
                <div className="sub2">选一位朋友，给他 / 她戴上圣诞帽</div>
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
                        送出 🎅
                    </button>
                    <button className="btn btn-white" type="button" onClick={onCloseSheet}>
                        取消
                    </button>
                </div>
                <div className="demo-note-sm">示例弹层 · DEMO：不会真的发送给任何人</div>
            </div>

            <div className={sheet === 'share' ? 'sheet open' : 'sheet'}>
                <div className="grab" />
                <h3>分享图预览（示意）</h3>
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
                                FIREFLY WRAPPED
                                <br />
                                <span style={{ fontFamily: 'var(--sans)', fontWeight: 900, letterSpacing: '.05em' }}>
                                    圣诞版
                                </span>
                            </div>
                            <div className="demo-pill" style={{ fontSize: 10, padding: '2px 7px' }}>
                                示例数据 · DEMO
                            </div>
                        </div>
                        <div style={{ fontSize: 26, fontWeight: 900, marginTop: 10, lineHeight: 1.15 }}>
                            @{username} 的 {year}
                            <br />
                            <span style={{ color: '#FFE23D' }}>戴上了圣诞帽 🎅</span>
                        </div>
                        <div className="sc-grid">
                            <div className="sc-cell">
                                <div className="l">全年发帖</div>
                                <div className="v">{posts.total.toLocaleString('en-US')}</div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">最多赞</div>
                                <div className="v">{topPost.likes.toLocaleString('en-US')}</div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">最常交易</div>
                                <div className="v" style={{ fontFamily: 'var(--sans)', fontWeight: 900, fontSize: 18 }}>
                                    {market.name} 预测
                                </div>
                            </div>
                            <div className="sc-cell">
                                <div className="l">最高胜率月份</div>
                                <div className="v">
                                    {winRate.bestMonth}月 {winRate.percent}%
                                </div>
                            </div>
                        </div>
                        <div style={{ marginTop: 'auto', fontSize: 12, fontWeight: 700, opacity: 0.9 }}>
                            由 @{fromFriend} 送上圣诞帽 · Demo 示意，不会实际生成或发布
                        </div>
                    </div>
                </div>
                <div className="share-row">
                    <button className="btn btn-yellow" type="button" onClick={onSaveShare}>
                        保存图片（示意）
                    </button>
                    <button className="btn btn-white" type="button" onClick={onCloseSheet}>
                        关闭
                    </button>
                </div>
            </div>

            <div className={toast ? 'toast show' : 'toast'}>{toast}</div>
        </section>
    );
});
