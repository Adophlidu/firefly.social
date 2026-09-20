import type { RestrictionType } from '@dimensiondev/enums';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ReplyRestrictionText } from '@dimensiondev/ui/ReplyRestrictionText';

import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useValidRestrictionTypes } from '#/hooks/useValidRestrictionTypes.js';
import { captureReplyRestrictionChangeClickEvent } from '#/providers/telemetry/captureClickEvent.js';

interface ReplyRestrictionProps {
    restriction: RestrictionType;
    setRestriction: (restriction: RestrictionType) => void;
}

export function ReplyRestriction({ restriction, setRestriction }: ReplyRestrictionProps) {
    const { availableSources } = useCompositePost();
    const items = useValidRestrictionTypes(availableSources);

    return (
        <div className="flex flex-col rounded-lg md:bg-lightBottom md:dark:bg-darkBottom">
            {items.map((type) => (
                <div
                    key={type}
                    className="flex h-12 cursor-pointer items-center justify-between px-3 hover:bg-bg"
                    onClick={() => {
                        setRestriction(type);
                        captureReplyRestrictionChangeClickEvent();
                    }}
                >
                    <span className="mr-auto font-bold text-main">
                        <ReplyRestrictionText type={type} />
                    </span>
                    <CircleCheckboxIcon checked={restriction === type} />
                </div>
            ))}
        </div>
    );
}
