/** Page numbers to render, with `'...'` gaps, keeping first/last and the current page's neighbours. */
export function getPaginationPages(currentPage: number, totalPages: number, maxVisible = 7): Array<number | '...'> {
    const pages: Array<number | '...'> = [];

    if (totalPages <= maxVisible) {
        for (let i = 1; i <= totalPages; i += 1) pages.push(i);

        return pages;
    }

    if (currentPage <= 4) {
        for (let i = 1; i <= 5; i += 1) pages.push(i);

        pages.push('...');
        pages.push(totalPages);
        return pages;
    }

    if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');

        for (let i = totalPages - 4; i <= totalPages; i += 1) pages.push(i);

        return pages;
    }

    pages.push(1);
    pages.push('...');

    for (let i = currentPage - 1; i <= currentPage + 1; i += 1) pages.push(i);

    pages.push('...');
    pages.push(totalPages);
    return pages;
}
