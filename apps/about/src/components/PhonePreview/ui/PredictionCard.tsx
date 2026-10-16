import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';

import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import type { PredictionMarket } from '#/fixtures/phonePreview/flowC.js';
import { C } from '#/fixtures/phonePreview/shared.js';

/** Timeline embeds follow Figma 1484:5047: author, context, inset market and social row. */
export function PredictionCard({ market, dataDemo }: { market: PredictionMarket; dataDemo?: string }) {
    const { dispatch } = usePhoneApp();
    return (
        <article className="social-post">
            <AuthorRow author={market.author} timestamp="2m" />
            <p style={{ fontSize: 14, lineHeight: 1.55, color: '#bdc3c9', margin: '12px 0' }}>
                Put $20 on BTC touching 95k. Small position — mostly so Daniel can’t say I only call these in the group
                chat.
            </p>
            <button
                data-demo={dataDemo}
                onClick={() => dispatch({ type: 'OPEN_PREDICTION_DETAIL' })}
                style={{
                    display: 'block',
                    width: '100%',
                    background: C.surface,
                    borderRadius: 16,
                    padding: 14,
                    textAlign: 'left',
                }}
            >
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, lineHeight: 1.5 }}>
                    <span
                        style={{
                            width: 36,
                            height: 36,
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                            borderRadius: 10,
                            background: '#f7931a',
                            color: 'white',
                            fontSize: 24,
                        }}
                    >
                        ₿
                    </span>
                    {market.question}
                </div>
                {[
                    { name: '↑ $95,000', odds: 90 },
                    { name: '↑ $90,000', odds: 31 },
                ].map((row) => (
                    <div
                        key={row.name}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: 14,
                            fontSize: 14,
                        }}
                    >
                        <span style={{ flex: 1, marginRight: 16 }}>
                            {row.name}
                            <span
                                style={{
                                    display: 'block',
                                    height: 2,
                                    background: '#a397ff',
                                    width: `${row.odds}%`,
                                    marginTop: 8,
                                }}
                            />
                        </span>
                        <span style={{ border: '1px solid #3b4248', borderRadius: 99, padding: '5px 12px' }}>
                            {row.odds}%
                        </span>
                    </div>
                ))}
                <small style={{ display: 'block', color: '#919ba4', fontSize: 11, marginTop: 14 }}>
                    Polymarket · View market →
                </small>
            </button>
            <div
                style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#7f8a93', fontSize: 11, marginTop: 14 }}
            >
                <HeartIcon width={17} height={17} /> 128 <span style={{ marginLeft: 18 }}>12 comments</span>
                <ShareIcon width={17} height={17} style={{ marginLeft: 'auto' }} />
            </div>
        </article>
    );
}
