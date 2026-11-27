'use client';

import { SearchType } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';

import { NotFound } from '#/components/NotFound.js';

export default function PostNotFound() {
    return (
        <NotFound
            backText={<Trans>Post details</Trans>}
            text={<Trans>Post not found</Trans>}
            search={{ text: <Trans>Search post</Trans>, searchText: '', searchType: SearchType.Posts }}
        />
    );
}
