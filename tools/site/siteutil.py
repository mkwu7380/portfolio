#!/usr/bin/env python3
"""Shared helpers for the portfolio's data pipeline.

The pipeline writes generated files into the repository. If it rewrites a file
byte-for-byte on every run, every run dirties the working tree and the diff
becomes noise -- which is how a real change gets lost in a wall of noise.

So: write only when the content actually changed. Files that carry a volatile
field (a generation timestamp) are compared with that field excluded, and the
timestamp is refreshed only when the rest of the payload moved. The timestamp
therefore means "when the content last changed", not "when the script last ran".
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))

# Fields that change on every run and must not, on their own, count as drift.
VOLATILE = ('generated',)


def data_dir_in():
    """Where the pipeline reads its JSON inputs from."""
    return os.environ.get('PORTFOLIO_DATA_IN') or os.path.join(REPO, 'assets', 'js', 'data')


def data_dir_out():
    """Where the pipeline writes its outputs to.

    `check_drift.py` points this at a scratch directory so it can regenerate
    the modules and compare them against the committed ones without touching
    the working tree.
    """
    return os.environ.get('PORTFOLIO_DATA_OUT') or os.path.join(REPO, 'assets', 'js', 'data')


def _canonical(payload):
    """The JSON text of a payload, ignoring volatile fields.

    Comparison happens on the serialised form, not on the Python objects. The
    scanner builds tuples where the committed file holds lists -- JSON renders
    both identically -- so comparing the objects directly reports a
    difference that does not exist in the file, and the pipeline rewrites an
    unchanged file on every run.
    """
    if isinstance(payload, dict):
        payload = {k: v for k, v in payload.items() if k not in VOLATILE}
    return json.dumps(payload, sort_keys=True, ensure_ascii=False)


def write_json_if_changed(path, payload):
    """Write `payload` as JSON to `path` only if the content differs.

    Returns True when the file was written.
    """
    old = None
    if os.path.exists(path):
        try:
            with open(path, encoding='utf-8') as fh:
                old = json.load(fh)
        except (ValueError, OSError):
            old = None
    if old is not None and _canonical(old) == _canonical(payload):
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(payload, fh, indent=1, ensure_ascii=False)
    return True


def write_text_if_changed(path, text):
    """Write `text` to `path` only if the content differs.

    Returns True when the file was written.
    """
    if os.path.exists(path):
        with open(path, encoding='utf-8') as fh:
            if fh.read() == text:
                return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(text)
    return True
