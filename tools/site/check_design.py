#!/usr/bin/env python3
"""Check the stylesheets against the design system (docs/DESIGN.md).

Every padding, margin and gap uses a --s-N step, every font size a --text-N
token, every line height a --lh-N token, and every control or card corner an
--r-N token. Exit 0 = clean, 1 = something is off the scale.
"""
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
# Corners that draw a phone or a round shape, not a card.
DEVICE = {'52px', '43px', '38px', '50%'}
RULES = [
    ('space', r'(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)*', lambda v: not re.search(r'(?<![\w.])-?\d*\.?\d+(?:px|rem)', v)),
    ('type', r'font-size', lambda v: v.startswith('var(--text-')),
    ('line height', r'line-height', lambda v: v.startswith('var(--lh-')),
    ('corner', r'border-radius', lambda v: v.startswith('var(--r-') or v in DEVICE),
]


def main():
    bad = 0
    for name in ('style.css', 'extensions.css', 'theme.css'):
        text = open(os.path.join(REPO, 'assets', 'css', name), encoding='utf-8').read()
        # Blank the comments but keep the line numbers.
        text = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), text, flags=re.S)
        for what, prop, ok in RULES:
            for m in re.finditer(r'(?<![\w-])(%s)\s*:\s*([^;}]+)' % prop, text):
                if not ok(m.group(2).strip()):
                    bad += 1
                    print('%s:%d  %s: %s' % (name, text.count('\n', 0, m.start()) + 1, what, m.group(0).strip()))
    print('design system: %s' % ('%d off the scale' % bad if bad else 'clean'))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
