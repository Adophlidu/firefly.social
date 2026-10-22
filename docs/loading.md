# Loading states

How Firefly shows that something is loading, in every app (web, wallet, chat, dm, ui). The catalog pages `/ui/feedback/loading` and `/ui/feedback/skeleton` show each piece live.

## Spinner or skeleton

- **Skeleton** when the layout of what is coming is known: a feed, a card, a profile header, a list of rows. It keeps the page from jumping when the content lands.
- **Spinner** when the layout is unknown or the wait is for an action: submitting, signing, refreshing, loading a modal body, the first load of a whole page.
- **Neither** for waits under about 300 ms that the user started, such as toggling a switch. Disable the control instead, or show a spinner inside it.

Never show a spinner and a skeleton for the same region at the same time.

## Spinner

Use `LoadingIcon` from `@dimensiondev/ui/LoadingIcon`. Do not hand-roll a spinner with `animate-spin` on another icon or a bordered circle, and do not wrap `LoadingIcon` in another `animate-spin` element: it already spins, and the wrapper doubles the speed.

| Size           | px  | Use                                                                |
| -------------- | --- | ------------------------------------------------------------------ |
| `sm`           | 16  | Inline with text, inside buttons (`ClickableButton` `loadingSize`) |
| `md`           | 20  | List rows, inputs, icon buttons                                    |
| `lg` (default) | 24  | Cards, sections, modal bodies                                      |
| `xl`           | 32  | A full page or a large empty panel                                 |

A number is allowed only when the spinner must fill a fixed slot whose size is set elsewhere, such as an avatar overlay that matches the avatar, a switch thumb, or a status dot.

Color comes from `currentColor`, so set it with a text class (`text-second` on a page, `text-white` on media or a filled button). The spinner stops under `prefers-reduced-motion`.

- `Loading` (`@dimensiondev/ui/Loading`) centers an `lg` spinner in a box with a minimum height, for a region or a page.
- `FootballLoading` is the sports-prediction themed loader. Use it only on sports surfaces.
- The wallet's `LoadingPanel` adds a caption under the spinner.

## Skeleton

Placeholders use the `skeleton` color token (`bg-skeleton`): `#ececef` in light mode and 14% white in dark mode, so they stay visible on both `primaryBottom` and `bg` surfaces. Do not build placeholders from `bg-bg`, `bg-lightBg` or `bg-third`; on white, `bg-bg` is nearly invisible.

- `Skeleton` (`@dimensiondev/ui/Skeleton`) is one pulsing block. Its size and shape come from `className`. Pass `isLoading` to render the real children once they arrive.
- For a composed placeholder, put `animate-pulse motion-reduce:animate-none` on the wrapper and `bg-skeleton` on each block, as `CardSkeleton` and `CalendarCardSkeleton` do.
- Match the real layout: the same heights, radii and gaps as the content it stands in for, so nothing shifts on load.

Older skeletons in the apps still use `bg-bg`. Move them to `bg-skeleton` when you touch them.
