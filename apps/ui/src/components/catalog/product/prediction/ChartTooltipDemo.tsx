'use client';

import { ChartTooltip, type ChartTooltipMarket } from '@dimensiondev/ui/ChartTooltip';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip } from 'recharts';

const MARKET: ChartTooltipMarket = {
    id: 'market-1',
    questionId: 'question-1',
    title: 'Will it happen?',
    outcomes: [{ id: 'yes', label: 'Yes', color: '#5E69FF' }],
};

const DATA = [
    { time: 1700000000, 'question-1': 0.42 },
    { time: 1700003600, 'question-1': 0.51 },
    { time: 1700007200, 'question-1': 0.63 },
    { time: 1700010800, 'question-1': 0.58 },
];

export function ChartTooltipDemo() {
    return (
        <div className="h-40 w-full max-w-sm">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <Tooltip content={ChartTooltip([MARKET], 'yes')} />
                    <Line type="monotone" dataKey="question-1" stroke="#5E69FF" dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
