import type { SearchType, Source } from '@dimensiondev/enums';
import { NotFound as GenericNotFound } from '@dimensiondev/ui/NotFound';
import type { ReactNode } from 'react';

import { Comeback } from '#/components/Comeback.js';
import { Link } from '#/components/Link.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';

interface NotFoundProps {
    text?: ReactNode;
    backText?: ReactNode;
    search?: {
        text: ReactNode;
        searchType: SearchType;
        searchText: string;
        source?: Source;
    };
}

export function NotFound({ text, backText, search }: NotFoundProps) {
    return (
        <GenericNotFound
            text={text}
            header={backText ? { backButton: <Comeback />, title: backText } : undefined}
            search={
                search
                    ? { text: search.text, href: resolveSearchUrl(search.searchText, search.searchType, search.source) }
                    : undefined
            }
            LinkComponent={Link}
        />
    );
}
