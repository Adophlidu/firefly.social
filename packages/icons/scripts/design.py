"""Firefly-designed icons: glyphs the Figma library does not provide.

Every glyph follows docs in apps/ui (Iconography): 24 grid, 1.75 stroke, butt caps,
mitre joins, the notched corner on rectangular containers, an open pixel where two
strokes cross, and 1.75 square pixels for dots. Regenerate with:

    python3 packages/icons/scripts/design.py
"""

import json
import math
import os

from toolkit import (
    box,
    circle,
    cut,
    dot,
    flip_y,
    fmt,
    link,
    mark,
    render,
    rotate_path,
    shape,
    solid,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = {}


# `filled=False`: outline-only, no svg/filled file (the `filled` variant renders the outline).
def icon(name, category, keywords=(), filled=None):
    def register(fn):
        ICONS[name] = dict(parts=fn, category=category, keywords=list(keywords), filled=filled)
        return fn

    return register


def x_mark(cx, cy, r, gap=0.614):
    """An X with the Firefly open centre pixel."""
    a, g = r, gap
    return mark(
        f'M{fmt(cx + a)} {fmt(cy - a)}L{fmt(cx + g)} {fmt(cy - g)}M{fmt(cx - g)} {fmt(cy + g)}L{fmt(cx - a)} {fmt(cy + a)}'
        f'M{fmt(cx - a)} {fmt(cy - a)}L{fmt(cx - g)} {fmt(cy - g)}M{fmt(cx + g)} {fmt(cy + g)}L{fmt(cx + a)} {fmt(cy + a)}'
    )


def poly(points):
    return 'M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in points) + 'Z'


# ------------------------------------------------------------ arrows & navigation


@icon('arrow-left', 'arrows', ['back', 'previous'])
def _():
    return [mark('M21.5 12H2.5M8.157 6.343L2.5 12L8.157 17.657')]


@icon('arrow-up', 'arrows', ['send', 'submit'])
def _():
    return [mark('M12 20.4V3.6M3.6 12L12 3.6L20.4 12')]


@icon('arrow-down', 'arrows', [])
def _():
    return [mark('M12 3.6V20.4M3.6 12L12 20.4L20.4 12')]


@icon('arrow-down-left', 'arrows', ['receive'])
def _():
    return [mark('M4.284 7.116V19.716H16.884M4.284 19.716L19.716 4.284')]


@icon('chevron-double-left', 'arrows', [])
def _():
    return [mark('M12.5 5L5.5 12L12.5 19M18.5 5L11.5 12L18.5 19')]


@icon('chevron-double-right', 'arrows', [])
def _():
    return [mark('M11.5 5L18.5 12L11.5 19M5.5 5L12.5 12L5.5 19')]


@icon('corner-down-left', 'arrows', ['enter', 'return'])
def _():
    return [mark('M20.1 3.36V14.16H4.44M8.76 9.84L4.44 14.16L8.76 18.48')]


@icon('corner-down-right', 'arrows', ['reply', 'thread'])
def _():
    return [mark('M3.9 3.36V14.16H19.56M15.24 9.84L19.56 14.16L15.24 18.48')]


@icon('undo', 'arrows', ['revoke', 'back'])
def _():
    return [mark('M8.5 4.5L4.5 8.5L8.5 12.5M4.5 8.5H14.5A5.5 5.5 0 0 1 14.5 19.5H8')]


@icon('trending-up', 'arrows', ['price up', 'gain'])
def _():
    return [mark('M2.5 18L9 11.5L13 15.5L20.5 8M15 8H20.5V13.5')]


@icon('trending-down', 'arrows', ['price down', 'loss'])
def _():
    return [mark('M2.5 6L9 12.5L13 8.5L20.5 16M15 16H20.5V10.5')]


@icon('maximize', 'arrows', ['expand', 'fullscreen'])
def _():
    return [mark('M14 4H20V10M20 4L14 10M10 20H4V14M4 20L10 14')]


@icon('minimize', 'arrows', ['collapse', 'exit fullscreen'])
def _():
    return [mark('M14.08 3.68V9.92H20.32M14.08 9.92L20.32 3.68M9.92 20.32V14.08H3.68M9.92 14.08L3.68 20.32')]


@icon('download', 'arrows', ['save', 'acquired'])
def _():
    return [mark('M19.25 20.115H4.75M20.125 10.886V19.256M3.875 19.256V10.886M7.05 11.936L12 16.886L16.95 11.936M12 2.983V16.886')]


@icon('upload', 'arrows', ['import', 'attach file'])
def _():
    return [mark('M19.25 20.115H4.75M20.125 10.886V19.256M3.875 19.256V10.886M7.05 8.033L12 3.083L16.95 8.033M12 3.083V16.886')]


@icon('log-out', 'arrows', ['sign out', 'logout'])
def _():
    return [mark('M11 3.875H4.75M3.875 4.75V19.25M4.75 20.125H11M8.5 12H20.5M16.5 8L20.5 12L16.5 16')]


@icon('sort', 'arrows', ['ascending', 'order'])
def _():
    return [mark('M7 20V4.5M3.5 8L7 4.5L10.5 8M13 6H20.5M13 12H18.5M13 18H16.5')]


# chevron-down's arms closed into a triangle
@icon('caret-down', 'arrows', ['triangle', 'sort', 'descending', 'dropdown'])
def _():
    return [shape(poly([(5, 8.5), (19, 8.5), (12, 15.5)]))]


@icon('shuffle', 'arrows', ['toggle', 'random'])
def _():
    return [
        mark(
            'M3 7H7.5L16.5 17H20.5M3 17H7.5L10.93 13.19M13.07 10.81L16.5 7H20.5'
            'M17.5 4L20.5 7L17.5 10M17.5 14L20.5 17L17.5 20'
        )
    ]


# ------------------------------------------------------------ actions


@icon('link', 'actions', ['url', 'chain'])
def _():
    return [
        mark(rotate_path('M9.5 8L6 8A4 4 0 0 0 6 16L9.5 16', -45)),
        mark(rotate_path('M14.5 8L18 8A4 4 0 0 1 18 16L14.5 16', -45)),
        mark(rotate_path('M8 12L16 12', -45)),
    ]


@icon('unlink', 'actions', ['disconnect'])
def _():
    return [
        mark(rotate_path('M8.75 8L5.25 8A4 4 0 0 0 5.25 16L8.75 16', -45)),
        mark(rotate_path('M15.25 8L18.75 8A4 4 0 0 1 18.75 16L15.25 16', -45)),
        mark(rotate_path('M12 6.75L12 8.5M12 15.5L12 17.25', -45)),
    ]


@icon('edit-square', 'actions', ['compose', 'write', 'pencil'])
def _():
    return [
        mark('M11 4H4.875M4 4.875V20H19.125M20 19.125V13'),
        shape(poly([(17.25, 3.25), (20.75, 6.75), (12.6, 14.9), (8.6, 15.4), (9.1, 11.4)])),
    ]


@icon('loader', 'status', ['loading', 'spinner'])
def _():
    return [mark('M12 3A9 9 0 1 1 3 12')]


@icon('more-circle', 'actions', ['ellipsis', 'options'])
def _():
    return [circle(12, 12, 9), dot(8, 12), dot(12, 12), dot(16, 12)]


@icon('adjustments', 'actions', ['settings', 'sliders', 'controls'])
def _():
    return [
        link('M3 7H9M13 7H21M3 17H11M15 17H21'),
        box(9, 5, 13, 9, notch=None),
        box(11, 15, 15, 19, notch=None),
    ]


@icon('add-square', 'actions', ['plus', 'new'])
def _():
    return [box(4, 4, 20, 20), mark('M12 7.5V16.5M7.5 12H16.5')]


@icon('subtract-square', 'actions', ['minus', 'remove'])
def _():
    return [box(4, 4, 20, 20), mark('M7.5 12H16.5')]


@icon('check-square', 'actions', ['checkbox', 'vote', 'tick'])
def _():
    return [box(4, 4, 20, 20), mark('M7.75 12.25L10.75 15.25L16.25 9.75')]


@icon('close-square', 'actions', ['dismiss'])
def _():
    return [box(4, 4, 20, 20), x_mark(12, 12, 4)]


# Figma's icon/bookmark meets its V cut at 49°, leaving mitre spikes; the sides end on a square foot instead.
@icon('bookmark', 'navigation', [])
def _():
    return [shape('M5.875 3.875V20.125H7.625L12 15.75L16.375 20.125H18.125V3H6.75')]


@icon('archive', 'actions', ['box', 'storage'])
def _():
    return [box(3, 4, 21, 8.5), shape('M4.75 8.5V20H19.25V8.5'), mark('M10 12.5H14'), cut('M2 8.5H22')]


@icon('flag', 'actions', ['report'])
def _():
    return [mark('M5 2.5V21.5'), shape('M5 4H19.25L16.25 8.5L19.25 13H5')]


@icon('block', 'status', ['ban', 'forbidden'])
def _():
    return [circle(12, 12, 9), mark('M5.636 18.364L18.364 5.636')]


@icon('thumb-up', 'social', ['like', 'agree'])
def _():
    return [
        shape('M8 10.25L11.25 3.5H12.5A2 2 0 0 1 14.5 5.5V9H20.5L18.5 20.5H8Z'),
        box(3.5, 10.25, 8, 20.5, notch=None),
        cut('M8 2.5V21.5'),
    ]


@icon('thumb-down', 'social', ['dislike', 'disagree'])
def _():
    return [
        shape(flip_y('M8 10.25L11.25 3.5H12.5A2 2 0 0 1 14.5 5.5V9H20.5L18.5 20.5H8Z')),
        box(3.5, 3.5, 8, 13.75, notch=None),
        cut('M8 2.5V21.5'),
    ]


# ------------------------------------------------------------ status


@icon('close-circle', 'status', ['error', 'failed', 'x'])
def _():
    return [circle(12, 12, 9), x_mark(12, 12, 3.5)]


@icon('info-circle', 'status', ['information', 'about'])
def _():
    return [circle(12, 12, 9), mark('M12 17V10.75M12 8.75V7')]


@icon('question-circle', 'status', ['help'])
def _():
    return [circle(12, 12, 9), mark('M9.375 9.5V7.75H14.625V12H12V14.25M12 17.25V15.5')]


@icon('warning-triangle', 'status', ['alert', 'caution'])
def _():
    return [shape('M12 3.25L21.5 20H2.5Z'), mark('M12 9V14M12 17.25V15.5')]


@icon('siren', 'status', ['alarm', 'emergency', 'hack', 'police', 'alert'])
def _():
    # A beacon: dome on a notched base, with three rays kept clear of the dome.
    return [
        shape('M5 14.25A7 7 0 0 1 19 14.25Z'),
        box(5, 14.25, 19, 20.5, notch='bl'),
        mark('M12 2.5V4.75'),
        mark('M3 6.25L5 8.25'),
        mark('M21 6.25L19 8.25'),
    ]


@icon('megaphone', 'social', ['announcement', 'broadcast', 'notice', 'news', 'campaign'])
def _():
    # A hand horn: a notched mouthpiece, a flared bell, a grip below and one
    # pixel-dash of sound ahead of the bell.
    return [
        box(3, 9.25, 7, 14.75),
        shape('M7 9.25L17 4.5V19.5L7 14.75Z'),
        link('M5 14.75V19.5H8.5V15.46'),
        mark('M20.25 11.125V12.875'),
    ]


@icon('lock', 'security', ['private', 'protected'])
def _():
    return [link('M8 10.5V7A4 4 0 0 1 16 7V10.5'), box(4.5, 10.5, 19.5, 20.5), mark('M12 14V17')]


@icon('unlock', 'security', ['unlocked', 'public'])
def _():
    return [link('M8 10.5V7A4 4 0 0 1 16 7'), box(4.5, 10.5, 19.5, 20.5), mark('M12 14V17')]


@icon('shield', 'security', ['security', 'protection'])
def _():
    return [shape('M12 2.75L19.75 5.5V11.5C19.75 16.1 16.4 19.6 12 21.25C7.6 19.6 4.25 16.1 4.25 11.5V5.5Z')]


@icon('shield-check', 'security', ['secure', 'trusted', 'verified'])
def _():
    return [
        shape('M12 2.75L19.75 5.5V11.5C19.75 16.1 16.4 19.6 12 21.25C7.6 19.6 4.25 16.1 4.25 11.5V5.5Z'),
        mark('M8.5 11.75L11 14.25L15.75 9.5'),
    ]


def _badge():
    # Two overlapping squares: the Firefly ◼︎ rotated into an eight-point seal.
    pts = []
    for k in range(16):
        ang = math.radians(-90 + k * 22.5)
        r = 9.25 if k % 2 == 0 else 7.6
        pts.append((12 + r * math.cos(ang), 12 + r * math.sin(ang)))
    return poly(pts)


@icon('verified', 'security', ['badge', 'certified', 'verify'])
def _():
    return [shape(_badge()), mark('M8.75 12L11 14.25L15.25 10')]


# ------------------------------------------------------------ time


@icon('clock', 'time', ['time', 'pending'])
def _():
    return [circle(12, 12, 9), mark('M12 6.75V12H15.75')]


@icon('timer', 'time', ['stopwatch', 'countdown'])
def _():
    return [circle(12, 13.25, 8), mark('M12 9.25V13.25M9.5 2.875H14.5M18.25 5.75L19.5 7')]


@icon('hourglass', 'time', ['waiting'])
def _():
    return [shape('M6 3H18V7L13.25 12L18 17V21H6V17L10.75 12L6 7Z')]


@icon('calendar', 'time', ['date', 'schedule', 'event'])
def _():
    return [
        box(3.875, 5, 20.125, 20.125),
        mark('M3.875 9.5H20.125M8 2.75V6.75M16 2.75V6.75'),
        dot(8, 13.75),
        dot(12, 13.75),
        dot(16, 13.75),
        dot(8, 17),
    ]


# ------------------------------------------------------------ content & files


@icon('clipboard', 'files', ['paste', 'notes'])
def _():
    return [box(4.5, 4, 19.5, 21), mark('M9 2.75H15V5.25H9Z'), mark('M8.5 10H15.5M8.5 13.5H15.5M8.5 17H12.5')]


@icon('clipboard-check', 'files', ['copied', 'done'])
def _():
    return [box(4.5, 4, 19.5, 21), mark('M9 2.75H15V5.25H9Z'), mark('M8.5 13.25L11 15.75L15.75 11')]


@icon('document', 'files', ['file', 'page', 'draft'])
def _():
    return [shape('M14 3H5V21H19V8Z'), mark('M13.875 3V8.125H19')]


@icon('document-text', 'files', ['file', 'article'])
def _():
    return [shape('M14 3H5V21H19V8Z'), mark('M13.875 3V8.125H19M8.5 12H15.5M8.5 16H15.5')]


@icon('document-add', 'files', ['new file', 'posted'])
def _():
    return [shape('M14 3H5V21H19V8Z'), mark('M13.875 3V8.125H19M12 11V17M9 14H15')]


@icon('book-open', 'files', ['sources', 'read', 'docs', 'guide'])
def _():
    return [
        shape('M12 6.5C10.25 5 7 4.25 3 4.5V18.5C7 18.25 10.25 19 12 20.5Z'),
        shape('M12 6.5C13.75 5 17 4.25 21 4.5V18.5C17 18.25 13.75 19 12 20.5Z'),
        cut('M12 6.5V20.5'),
    ]


@icon('wrap-text', 'files', ['line wrap', 'soft wrap'])
def _():
    return [mark('M3.5 5.5H20.5M3.5 11.5H16.25A3.25 3.25 0 0 1 16.25 18H9M12 15L9 18L12 21M3.5 18H5.75')]


@icon('code', 'files', ['developer', 'embed'])
def _():
    return [mark('M8 7L3 12L8 17M16 7L21 12L16 17M13.5 5L10.5 19')]


@icon('terminal', 'files', ['command line', 'console'])
def _():
    return [box(3, 4, 21, 20), mark('M7 9L10 12L7 15M12 15H17')]


@icon('table', 'files', ['grid', 'spreadsheet'])
def _():
    return [box(3, 4, 21, 20), mark('M3 9.5H21M3 14.75H21M9 9.5V20M15 9.5V20')]


@icon('grid', 'files', ['gallery', 'tiles', 'grid view'])
def _():
    return [
        box(3.5, 3.5, 10.5, 10.5, notch=None),
        box(13.5, 3.5, 20.5, 10.5, notch=None),
        box(3.5, 13.5, 10.5, 20.5, notch=None),
        box(13.5, 13.5, 20.5, 20.5, notch=None),
    ]


@icon('cube', 'files', ['3d', 'object', 'nft'])
def _():
    return [
        shape('M12 2.75L20 7.25V16.75L12 21.25L4 16.75V7.25Z'),
        mark('M4 7.25L12 11.75L20 7.25M12 11.75V21.25'),
    ]


# ------------------------------------------------------------ devices & system


@icon('desktop', 'system', ['computer', 'monitor'])
def _():
    return [box(3, 4, 21, 16), link('M12 16V20M8 20.125H16')]


@icon('mobile', 'system', ['phone', 'device'])
def _():
    return [box(6, 2.875, 18, 21.125), mark('M10.25 18H13.75')]


@icon('sun', 'system', ['light mode', 'day'])
def _():
    return [
        circle(12, 12, 4),
        mark(
            'M12 2.5V4.75M12 19.25V21.5M2.5 12H4.75M19.25 12H21.5'
            'M5.28 5.28L6.87 6.87M17.13 17.13L18.72 18.72M5.28 18.72L6.87 17.13M17.13 6.87L18.72 5.28'
        ),
    ]


@icon('moon', 'system', ['dark mode', 'night'])
def _():
    return [shape('M20 14.5A8.5 8.5 0 1 1 9.5 4A7 7 0 0 0 20 14.5Z')]


@icon('palette', 'system', ['appearance', 'theme', 'color', 'colours', 'swatch'])
def _():
    # r=9 container with a square thumb notch on the lower right; paint pixels follow the rim.
    return [
        shape('M13.5 15.5V20.874A9 9 0 1 1 21 12A3.5 3.5 0 0 1 17.5 15.5Z'),
        dot(7, 13.25),
        dot(8.5, 8.25),
        dot(13.5, 7),
        dot(16.75, 11),
    ]


@icon('lightbulb', 'system', ['idea', 'tip', 'insight'])
def _():
    return [
        shape('M9.25 16.25V14.86A6.25 6.25 0 1 1 14.75 14.86V16.25Z'),
        mark('M9.75 19.5H14.25M12 12V16.25'),
    ]


@icon('brain', 'system', ['memory', 'mind', 'think', 'ai'])
def _():
    # Four lobes per hemisphere; a seam and one fold per side cut through in filled.
    return [
        shape(
            'M12 4.5A3.25 3.25 0 0 0 6.5 6.25A3.25 3.25 0 0 0 4.25 11.5A3.25 3.25 0 0 0 6.5 17.25'
            'A3.25 3.25 0 0 0 12 19.5A3.25 3.25 0 0 0 17.5 17.25A3.25 3.25 0 0 0 19.75 11.5'
            'A3.25 3.25 0 0 0 17.5 6.25A3.25 3.25 0 0 0 12 4.5Z'
        ),
        mark('M12 4.5V19.5'),
        mark('M4.5 11.5H8.25M19.5 11.5H15.75'),
    ]


@icon('gauge', 'system', ['speedometer', 'usage', 'quota', 'dashboard', 'meter'])
def _():
    # Open-bottom dial (r=9 container) with pixel-dot ticks.
    return [
        shape('M5.636 19.364A9 9 0 1 1 18.364 19.364'),
        mark('M12 13L16.25 8.75'),
        dot(7.5, 13),
        dot(12, 8.25),
        cut('M2 20.25H22'),
    ]


@icon('cloud', 'system', ['weather'])
def _():
    return [shape('M7 19.5A4.5 4.5 0 0 1 6.2 10.57A6 6 0 0 1 17.8 10.57A4.5 4.5 0 0 1 17 19.5Z')]


@icon('location', 'system', ['pin', 'place', 'map'])
def _():
    return [shape('M12 21.5C12 21.5 4.5 15 4.5 9.75A7.5 7.5 0 0 1 19.5 9.75C19.5 15 12 21.5 12 21.5Z'), circle(12, 9.75, 2.75, role='mark')]


@icon('fullscreen', 'system', ['full page', 'expand', 'frame'])
def _():
    return [mark('M3.875 8.5V3.875H8.5M15.5 3.875H20.125V8.5M20.125 15.5V20.125H15.5M8.5 20.125H3.875V15.5')]


@icon('fullscreen-exit', 'system', ['exit full page', 'collapse', 'frame'])
def _():
    return [mark('M8.5 3.875V8.5H3.875M15.5 3.875V8.5H20.125M20.125 15.5H15.5V20.125M3.875 15.5H8.5V20.125')]


@icon('scan', 'system', ['scanner', 'camera scan'])
def _():
    return [mark('M3.875 8.5V3.875H8.5M15.5 3.875H20.125V8.5M20.125 15.5V20.125H15.5M8.5 20.125H3.875V15.5M3 12H21')]


# ------------------------------------------------------------ media


@icon('play', 'media', ['start'])
def _():
    return [shape('M6.35 3.525L19.91 12L6.35 20.475Z')]


@icon('play-circle', 'media', ['live', 'broadcast', 'stream', 'quick buy', 'start'])
def _():
    return [
        mark(
            'M18.364 5.636A9 9 0 0 1 18.364 18.364'
            'M5.636 18.364A9 9 0 0 1 5.636 5.636'
            'M8.922 3.543A9 9 0 0 1 15.078 3.543'
            'M15.078 20.457A9 9 0 0 1 8.922 20.457'
        ),
        shape('M9.5 8.25L16 12L9.5 15.75Z'),
    ]


@icon('pause', 'media', [])
def _():
    return [box(5.22, 3.525, 9.175, 20.475, notch=None), box(14.825, 3.525, 18.78, 20.475, notch=None)]


@icon('stop', 'media', [])
def _():
    return [box(4, 4, 20, 20)]


@icon('music', 'media', ['audio', 'song'])
def _():
    return [link('M13 17V3.875H18.5V7.5H13.875'), circle(9.5, 17, 3.5)]


@icon('music-off', 'media', ['audio off'])
def _():
    return [mark('M13 13V3.875H18.5V7.5H13.875'), circle(9.5, 17, 3.5), mark('M3.5 3.5L20.5 20.5')]


@icon('microphone', 'media', ['voice', 'record'])
def _():
    return [shape('M9 6.5A3 3 0 0 1 15 6.5V11.5A3 3 0 0 1 9 11.5Z'), mark('M5.5 11A6.5 6.5 0 0 0 18.5 11M12 17.5V21')]


@icon('camera', 'media', ['photo'])
def _():
    return [box(2.875, 7, 21.125, 19.5), link('M8 7L9.5 4.5H14.5L16 7'), circle(12, 13, 3.5, role='mark')]


@icon('live', 'media', ['broadcast', 'tv', 'stream'])
def _():
    return [box(3, 6.5, 21, 20), mark('M8 2.5L12 6.5L16 2.5'), dot(12, 13.25, 3)]


@icon('attachment', 'media', ['paperclip', 'attach'])
def _():
    return [mark('M16 7.5V16.75A4 4 0 0 1 8 16.75V5.5A2.5 2.5 0 0 1 13 5.5V16')]


@icon('face-smile', 'media', ['emoji', 'happy'])
def _():
    return [
        circle(12, 12, 9),
        dot(9, 9.75),
        dot(15, 9.75),
        mark('M8.5 14.25C9.3 15.5 10.6 16.25 12 16.25C13.4 16.25 14.7 15.5 15.5 14.25'),
    ]


@icon('face-frown', 'media', ['sad'])
def _():
    return [
        circle(12, 12, 9),
        dot(9, 9.75),
        dot(15, 9.75),
        mark('M8.5 16.75C9.3 15.5 10.6 14.75 12 14.75C13.4 14.75 14.7 15.5 15.5 16.75'),
    ]


# ------------------------------------------------------------ social


@icon('send', 'social', ['post', 'paper plane', 'publish'])
def _():
    return [shape('M3 4L21.25 12L3 20L5.75 12Z'), mark('M5.75 12H11')]


# Drawn on the diagonal rather than rotating `send`, which would overflow the 24 frame and sit off-centre.
@icon('send-up-right', 'social', ['share', 'post', 'paper plane', 'publish'])
def _():
    return [shape('M21 3L14 21L10.5 13.5L3 10Z'), mark('M10.5 13.5L14.25 9.75')]


@icon('at', 'social', ['mention', 'email'])
def _():
    return [mark('M15.5 8.5V13.25A2.25 2.25 0 0 0 20 13.25V12A8 8 0 1 0 16 18.93'), circle(12, 12, 3.5, role='mark')]


@icon('chat', 'social', ['messages', 'conversation', 'dm'])
def _():
    return [
        shape('M12 21C10.32 21 8.75 20.54 7.4 19.74L3.26 20.86L4.37 16.78C3.5 15.4 3 13.76 3 12A9 9 0 1 1 12 21Z'),
        dot(8.25, 12),
        dot(12, 12),
        dot(15.75, 12),
    ]


@icon('quote', 'social', ['quote post', 'citation'])
def _():
    q = [(4, 6), (10.5, 6), (10.5, 13.5), (8.25, 18.5), (5.75, 18.5), (7.5, 13.5), (4, 13.5)]
    return [shape(poly(q)), shape(poly([(x + 9.5, y) for x, y in q]))]


@icon('repost', 'social', ['retweet', 'mirror', 'share again'])
def _():
    return [mark('M4 11V6.5H17.5M14.5 3.5L17.5 6.5L14.5 9.5M20 13V17.5H6.5M9.5 14.5L6.5 17.5L9.5 20.5')]


@icon('poll', 'social', ['vote', 'survey'])
def _():
    return [box(3.5, 4.5, 17, 8, notch=None), box(3.5, 10.25, 20.5, 13.75, notch=None), box(3.5, 16, 12, 19.5, notch=None)]


@icon('users', 'social', ['people', 'group', 'mutual'])
def _():
    return [
        shape('M12.4 4.95V7.5A3.4 3.4 0 1 1 9 4.1H11.55'),
        shape('M2.75 20.5A6.25 6.25 0 0 1 15.25 20.5'),
        mark('M15 4.25A3.375 3.375 0 0 1 15 11M17.25 14.5A6.25 6.25 0 0 1 21.25 20.5'),
    ]


# ------------------------------------------------------------ commerce


@icon('dice', 'commerce', ['bet', 'random', 'place bet'])
def _():
    return [box(3.5, 3.5, 20.5, 20.5), dot(8, 8), dot(12, 12), dot(16, 16)]


@icon('tag', 'commerce', ['sold', 'price', 'label'])
def _():
    return [shape('M4.375 3.5H11.5L20.5 12.5L12.5 20.5L3.5 11.5V4.375'), dot(8, 8)]


@icon('cart', 'commerce', ['bought', 'buy', 'shop'])
def _():
    return [link('M2.5 3.875H5.1L6.1 7'), shape('M6.1 7H20.75L18.75 15.125H7.75Z'), dot(9, 19.25, 2.25), dot(17, 19.25, 2.25)]


@icon('card', 'commerce', ['playing card', 'trading card', 'collectible'])
def _():
    # Portrait card, same size as `gacha`, with a diamond pip.
    return [box(4.5, 3.4375, 19.5, 20.5625), mark('M12 8L16 12L12 16L8 12Z')]


@icon('gacha', 'commerce', ['blind box', 'claw machine', 'prize'])
def _():
    # Claw on a cable, hooks closing around a prize pixel.
    return [
        box(4.5, 3.4375, 19.5, 20.5625),
        mark('M12 3.4375V10.5M9.75 16.25H8V10.5H16V16.25H14.25'),
        dot(12, 15),
    ]


@icon('banknote', 'commerce', ['cash', 'money', 'bills'])
def _():
    return [
        box(3.46, 6.89, 20.54, 17.11, notch=None),
        circle(12, 12, 2.24, role='mark'),
        dot(4.933, 8.36, 2.946),
        dot(19.067, 8.36, 2.946),
        dot(4.933, 15.64, 2.946),
        dot(19.067, 15.64, 2.946),
    ]


@icon('red-packet', 'commerce', ['lucky drop', 'hongbao', 'red envelope', 'giveaway'])
def _():
    return [
        box(4.875, 2.875, 19.125, 21.125),
        mark('M4.875 7.5L9.4 10M19.125 7.5L14.6 10'),
        circle(12, 11.25, 3, role='mark'),
    ]


@icon('dollar-circle', 'commerce', ['usd', 'currency', 'price'])
def _():
    return [
        circle(12, 12, 9),
        mark(
            'M12 6.5V8M12 16V17.5'
            'M14.5 9.75C14.5 8.78 13.38 8 12 8C10.62 8 9.5 8.78 9.5 9.75C9.5 11.25 10.75 11.6 12 12'
            'C13.25 12.4 14.5 12.75 14.5 14.25C14.5 15.22 13.38 16 12 16C10.62 16 9.5 15.22 9.5 14.25'
        ),
    ]


@icon('chart-line', 'commerce', ['market', 'stats', 'graph'])
def _():
    return [mark('M3.875 3V19.25M4.75 20.125H21M7.5 15.5L11 11.5L14 14L19.5 7.5')]


@icon('chart-bar', 'commerce', ['stats', 'engagement', 'analytics'])
def _():
    return [mark('M3.875 3V19.25M4.75 20.125H21M8.5 16.5V12M12.75 16.5V7.5M17 16.5V10')]


@icon('trophy', 'commerce', ['winner', 'cup', 'ranking'])
def _():
    return [
        shape('M7 3.875H17V10A5 5 0 0 1 7 10Z'),
        link('M7 5.5H4V9.5H7.25M17 5.5H20V9.5H16.75M12 15V19M8 20.125H16'),
    ]


@icon('circle', 'actions', ['radio', 'unchecked', 'empty'])
def _():
    return [circle(12, 12, 9)]


@icon('chevron-circle-left', 'arrows', ['previous'])
def _():
    return [circle(12, 12, 9), mark('M13.5 8L9.5 12L13.5 16')]


@icon('chevron-circle-right', 'arrows', ['next'])
def _():
    return [circle(12, 12, 9), mark('M10.5 8L14.5 12L10.5 16')]


@icon('chevron-circle-down', 'arrows', ['scroll down', 'more'])
def _():
    return [circle(12, 12, 9), mark('M8 10.5L12 14.5L16 10.5')]


@icon('layers', 'files', ['collect', 'collection', 'stack'])
def _():
    return [
        shape('M12 3.25L21 8L12 12.75L3 8Z'),
        mark('M3 12L12 16.75L21 12M3 16L12 20.75L21 16'),
    ]


@icon('puzzle', 'system', ['activity', 'campaign', 'mission'])
def _():
    return [
        shape(
            'M4 19.625V7.5H8.25V6.25A2.25 2.25 0 0 1 12.75 6.25V7.5H17V11.75H18.25A2.25 2.25 0 0 1 18.25 16.25H17V20.5H4.875'
        )
    ]


@icon('align-middle', 'actions', ['center', 'scroll to center'])
def _():
    return [box(3.5, 8.5, 20.5, 15.5), mark('M3.5 3.875H20.5M3.5 20.125H20.5')]


# Body and head of Figma's icon/Follow, reused so the user variants match it exactly.
FOLLOW_BODY = (
    'M11.562 13.375C12.2522 13.375 12.9222 13.4611 13.562 13.623V15.4473C12.9328 15.2394 12.2609 15.125 11.562 15.125'
    'C8.04175 15.125 5.18802 17.9788 5.18799 21.499H3.43799C3.43802 17.0123 7.07525 13.375 11.562 13.375Z'
)
FOLLOW_HEAD = (
    'M14.6909 2.50098V4.2373H16.437V7.37598C16.437 10.0684 14.2544 12.251 11.562 12.251C8.86964 12.251 6.68701 10.0684 '
    '6.68701 7.37598C6.68704 4.68363 8.86966 2.50099 11.562 2.50098H14.6909ZM11.562 4.25098C9.83616 4.25099 8.43704 '
    '5.65013 8.43701 7.37598C8.43701 9.10186 9.83614 10.501 11.562 10.501C13.2879 10.501 14.687 9.10186 14.687 7.37598'
    'V4.25098H11.562Z'
)
FOLLOW_FILLED_BODY = (
    'M12.062 12.875C12.7634 12.875 13.444 12.9637 14.0933 13.1309C12.1693 13.9097 10.812 15.7958 10.812 17.999'
    'C10.812 19.1147 11.161 20.1485 11.7544 20.999H3.93799C3.93799 16.5122 7.57523 12.875 12.062 12.875Z'
)
FOLLOW_FILLED_HEAD = (
    'M15.1909 2.00098V3.7373H16.937V6.87598C16.937 9.56836 14.7544 11.751 12.062 11.751C9.36964 11.751 7.18701 '
    '9.56835 7.18701 6.87598C7.18701 4.1836 9.36964 2.00099 12.062 2.00098H15.1909Z'
)


def _follow_badge(glyph):
    from shapely.geometry import Point

    from toolkit import geom_to_d

    badge = Point(16.062, 17.999).buffer(4, 128).difference(glyph)
    return f'<path fill-rule="evenodd" clip-rule="evenodd" d="{geom_to_d(badge)}" fill="currentColor"/>'


def _filled_follow(glyph):
    return [
        _follow_badge(glyph),
        f'<path d="{FOLLOW_FILLED_BODY}" fill="currentColor"/>',
        f'<path d="{FOLLOW_FILLED_HEAD}" fill="currentColor"/>',
    ]


def _check_glyph():
    from shapely.geometry import LineString

    return LineString([(14.2, 18.1), (15.6, 19.5), (18.1, 16.6)]).buffer(0.625, cap_style='flat', join_style='mitre')


def _minus_glyph():
    from shapely.geometry import box as rect

    return rect(13.812, 17.374, 18.312, 18.624)


@icon('user-check', 'social', ['followed', 'following'], filled=_filled_follow(_check_glyph()))
def _():
    return [
        solid(FOLLOW_BODY),
        solid(FOLLOW_HEAD),
        mark('M13.75 17.75L15.75 19.75L20.5 15'),
    ]


@icon('user-remove', 'social', ['unfollow', 'remove user'], filled=_filled_follow(_minus_glyph()))
def _():
    return [solid(FOLLOW_BODY), solid(FOLLOW_HEAD), solid('M13.562 17.0625H20.562V18.8125H13.562Z')]


@icon('scale', 'system', ['balance', 'balanced', 'compare'])
def _():
    return [
        link('M12 3V20.125M7.5 20.125H16.5M3.5 6.5H20.5M4.5 6.5L2 13M4.5 6.5L7 13M19.5 6.5L17 13M19.5 6.5L22 13'),
        shape('M1.75 13H7.25A2.75 2.75 0 0 1 1.75 13Z'),
        shape('M16.75 13H22.25A2.75 2.75 0 0 1 16.75 13Z'),
    ]


@icon('target', 'system', ['aim', 'recipient', 'goal'])
def _():
    return [circle(12, 12, 9), circle(12, 12, 4.75, role='mark'), dot(12, 12)]


@icon('ghost', 'security', ['incognito', 'private', 'anonymous'])
def _():
    return [shape('M5 21V10A7 7 0 0 1 19 10V21L15.5 17.5L12 21L8.5 17.5Z'), dot(9.25, 10.75), dot(14.75, 10.75)]


@icon('fire', 'commerce', ['hot', 'trending', 'burn'])
def _():
    return [
        shape(
            'M12 21.25C8 21.25 5 18.5 5 14.5C5 10 9 8 9.5 3C13 5 14 8 13.5 10.5'
            'C15 10 16 8.5 16.25 7.5C18 9.5 19 12 19 14.5C19 18.5 16 21.25 12 21.25Z'
        )
    ]


# Stroke paths of Figma's icon/wallet, reused so this variant lines up with WalletIcon.
# The check sits in the empty body, left of the clasp (clipboard-check pattern).
_WALLET_STROKES = (
    'M4.56227 19H20.3125V8.5H3.6875',
    'M3.6875 18.1187V8.5',
    'M3.6875 8.5V5.87285',
    'M4.56531 5H19.44',
    'M16.81 12.875V14.625',
)
_WALLET_CHECK = 'M6.5 13L9.5 16L14 11.5'


def _wallet_check_filled():
    from shapely.geometry import LineString, Polygon
    from shapely.ops import unary_union

    from toolkit import geom_to_d, subpaths

    def area(d):
        return unary_union([Polygon(pts) for pts, _ in subpaths(d) if len(pts) >= 3])

    body = area('M4.5625 7.625H21.1875V19.875H4.5625V18.1191H2.8125V5.87305H4.5625V7.625Z')
    clasp = area('M15.9346 14.625H17.6846V12.875H15.9346V14.625Z')
    card = area('M19.4404 5.875H4.56543V4.125H19.4404V5.875Z')
    check = LineString([(6.5, 13), (9.5, 16), (14, 11.5)]).buffer(
        0.875, cap_style='flat', join_style='mitre', mitre_limit=1.5
    )
    geom = unary_union([body.difference(clasp).difference(check), card])
    return [f'<path fill-rule="evenodd" clip-rule="evenodd" d="{geom_to_d(geom)}" fill="currentColor"/>']


@icon('wallet-check', 'commerce', ['verified', 'trusted', 'certified'], filled=_wallet_check_filled())
def _():
    return [mark(d) for d in _WALLET_STROKES] + [mark(_WALLET_CHECK)]


# `order-book` (Figma) while the book is hidden: its frame, the divider moved left to x 8 so the
# right panel holds a large left arrow (bring it back) with `arrow-left`'s 45° head; readable at 16px.
@icon('order-book-collapsed', 'commerce', ['orderbook', 'hidden', 'panel', 'sidebar', 'show', 'expand'], filled=False)
def _():
    return [
        mark('M8 5H3V19H8M8 5V19M8 5H21V19H8'),
        mark('M18.5 12H11.25M14.75 8.5L11.25 12L14.75 15.5'),
    ]


# `order-book` while the book is shown: the same drawing with the arrow pointing right (fold it away),
# the mirror of `order-book-collapsed`.
@icon('order-book-expanded', 'commerce', ['orderbook', 'shown', 'panel', 'sidebar', 'hide', 'collapse'], filled=False)
def _():
    return [
        mark('M8 5H3V19H8M8 5V19M8 5H21V19H8'),
        mark('M11.25 12H18.5M15 8.5L18.5 12L15 15.5'),
    ]


# Panel-toggle pair that keeps `order-book`'s menu: the book is the right panel (divider at x 14) with
# the three list lines; the arrow sits in the wide left area, pointing right to fold the book away.
@icon(
    'order-book-menu-expanded',
    'commerce',
    ['orderbook', 'shown', 'panel', 'sidebar', 'hide', 'collapse'],
    filled=False,
)
def _():
    return [
        mark('M14 5H3V19H14M14 5V19M14 5H21V19H14'),
        mark('M16.125 9H18.875M16.125 12H18.875M16.125 15H18.875'),
        mark('M5.5 12H11.5M8.5 9L11.5 12L8.5 15'),
    ]


# The mirror state of `order-book-menu-expanded`: the arrow points left to bring the book back.
@icon(
    'order-book-menu-collapsed',
    'commerce',
    ['orderbook', 'hidden', 'panel', 'sidebar', 'show', 'expand'],
    filled=False,
)
def _():
    return [
        mark('M14 5H3V19H14M14 5V19M14 5H21V19H14'),
        mark('M16.125 9H18.875M16.125 12H18.875M16.125 15H18.875'),
        mark('M11.5 12H5.5M8.5 9L5.5 12L8.5 15'),
    ]

def build():
    meta = {}
    for name, spec in ICONS.items():
        parts = spec['parts']()
        outline_only = spec['filled'] is False
        outline, filled = render(parts, None if outline_only else spec['filled'])
        for style, doc in (('outline', outline), ('filled', filled)):
            path = os.path.join(ROOT, 'svg', style, f'{name}.svg')
            if style == 'filled' and outline_only:
                if os.path.exists(path):
                    os.remove(path)
                continue
            with open(path, 'w') as f:
                f.write(doc)
        meta[name] = dict(source='firefly', category=spec['category'], keywords=spec['keywords'])
    with open(os.path.join(ROOT, 'scripts', 'designed.json'), 'w') as f:
        json.dump(meta, f, indent=4)
        f.write('\n')
    print(f'designed {len(meta)} icons')


if __name__ == '__main__':
    build()
