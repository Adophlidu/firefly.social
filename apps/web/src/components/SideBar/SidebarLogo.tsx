import Wordmark from '@dimensiondev/assets/firefly.svg';
import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { memo } from 'react';

/**
 * The flame at its natural 31x40 with the wordmark beside it. Both sidebar modes render the
 * same flame, so collapsing the sidebar only fades the wordmark out: the flame never moves or
 * changes size.
 */
export const SideBarLogo = memo(function SideBarLogo() {
    return (
        <span className="flex items-center text-main">
            <MiniLogo width={31} height={40} />
            <Wordmark width={93} height={16} className="sidebar-expanded-only ml-5 translate-y-[3px]" />
        </span>
    );
});
