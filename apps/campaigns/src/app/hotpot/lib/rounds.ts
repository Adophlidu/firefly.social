/** Planned draw rounds when winners for that round are not published yet (FW-8193). */
export const ROUND_SCHEDULE = [
    { roundNo: 1, unlockLabel: 'Sept 27', voucherCount: 60 },
    { roundNo: 2, unlockLabel: 'Oct 6', voucherCount: 90 },
    { roundNo: 3, unlockLabel: 'Oct 9', voucherCount: 60 },
] as const;

export function getRoundSchedule(roundNo: number) {
    return (
        ROUND_SCHEDULE.find((round) => round.roundNo === roundNo) ?? {
            roundNo,
            unlockLabel: `Round ${roundNo}`,
            voucherCount: 130,
        }
    );
}
