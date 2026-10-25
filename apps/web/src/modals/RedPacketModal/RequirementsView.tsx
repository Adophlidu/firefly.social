import { EMPTY_LIST } from '@dimensiondev/constants';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo, useContext } from 'react';

import { REQUIREMENT_ICON_MAP, REQUIREMENT_TITLE_MAP } from '#/modals/RedPacketModal/common.js';
import { RedPacketContext } from '#/modals/RedPacketModal/RedPacketContext.js';
import { RequirementType } from '#/providers/types/FireflyRedPacket.js';

export default memo(function RequirementsView() {
    const { history } = useRouter();
    const { rules, setRules, setRequireTokens, token } = useContext(RedPacketContext);

    return (
        <>
            <div className="flex flex-1 flex-col gap-y-4 bg-lightBottom px-4 py-2 dark:bg-darkBottom">
                <div className="flex gap-x-[6px] rounded bg-bg p-3">
                    <InfoCircleIcon variant="filled" width={20} height={20} />
                    <div className="flex flex-col gap-2.5 text-start text-small leading-[18px]">
                        <div>
                            <Trans>You can set one or multiple rules to be eligible to win a Lucky Drop.</Trans>
                        </div>
                    </div>
                </div>

                <div className="mt-4 flex max-w-[568px] flex-col gap-2">
                    {getEnumAsArray(RequirementType).map(({ value }) => {
                        const checked = rules.includes(value);
                        const Icon = REQUIREMENT_ICON_MAP[value];
                        const title = REQUIREMENT_TITLE_MAP[value];

                        const item = (
                            <div className="flex items-center gap-x-2 px-3 py-1" key={value}>
                                <Icon width={20} height={20} />
                                <div className="flex-1 text-start font-bold">{title}</div>
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    className="size-5 cursor-pointer rounded text-highlight"
                                    onChange={(event) => {
                                        const checked = event.currentTarget.checked;
                                        setRules(checked ? [...rules, value] : rules.filter((x) => x !== value));
                                        if (!checked) return;
                                    }}
                                />
                            </div>
                        );

                        if (!checked) return item;
                        return item;
                    })}
                </div>

                <div className="flex justify-end">
                    <div
                        className="cursor-pointer text-base font-bold leading-5 text-highlight"
                        onClick={() => {
                            setRules(EMPTY_LIST);
                            setRequireTokens(EMPTY_LIST);
                        }}
                    >
                        <Trans>Clear all requirements</Trans>
                    </div>
                </div>
            </div>
            <div className="grow" />
            <div className="w-full bg-lightBottom p-4 shadow-primary backdrop-blur-lg dark:bg-darkBottom dark:shadow-primaryDark">
                <ActionButton className="rounded-lg" onClick={() => history.push('/confirm')}>
                    <Trans>Next</Trans>
                </ActionButton>
            </div>
        </>
    );
});
