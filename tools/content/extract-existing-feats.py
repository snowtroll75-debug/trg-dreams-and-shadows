#!/usr/bin/env python3
"""Read the "Existing feats" lists Graham supplied on 16 December 2026
(docs/sources/existing-feats-2026-12-16.md) into tools/content/existing-feats.json:
  { "racial": {Owner: [names]}, "archetype": {...}, "class": {...}, "notes": {kind: {Owner: sentence}} }
Names are split as printed ("A, B and C"); nothing is corrected here: the
readings are module/existing-feats.mjs's, and verify-existing-feats holds them
to this file."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'docs', 'sources', 'existing-feats-2026-12-16.md')
lines = [l.strip() for l in open(SRC, encoding='utf8')]
start = lines.index('EXISTING RACIAL FEATS')
KINDS = {'EXISTING RACIAL FEATS': 'racial', 'EXISTING ARCHETYPE FEATS': 'archetype', 'EXISTING CLASS FEATS': 'class'}
out = {'racial': {}, 'archetype': {}, 'class': {}, 'notes': {}}
kind = owner = None
for l in lines[start:]:
    if not l: continue
    if l in KINDS: kind = KINDS[l]; continue
    if l.startswith('The races in this') or l.startswith('The classes in this'): continue
    if re.fullmatch(r"[A-Z][A-Z\- ]+", l): owner = l.title(); continue
    if l.startswith('No additional'):
        out['notes'].setdefault(kind, {})[owner] = l; out[kind][owner] = []; continue
    body = l.rstrip('.')
    parts = re.split(r",\s*|\s+and\s+(?=[A-Z])", body)
    out[kind][owner] = [p.strip() for p in parts if p.strip()]
with open(os.path.join(HERE, 'existing-feats.json'), 'w', encoding='utf8') as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print({k: {o: len(v) for o, v in out[k].items()} for k in ('racial', 'archetype', 'class')})
