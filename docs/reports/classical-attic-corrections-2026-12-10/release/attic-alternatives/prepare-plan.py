"""Prepare review files from captured read-only baselines. Never opens a database.

Run from the course root. The parent release and its Neon rehearsal stay frozen.
"""
import copy
import hashlib
import json
from collections import Counter
from pathlib import Path

OUT = Path(__file__).resolve().parent
PARENT = OUT.parent
rows = json.loads((PARENT / 'database-row-plan.json').read_text())
delta = json.loads((OUT / 'source-content-changes.json').read_text())
baselines = json.loads((OUT / 'additional-database-baselines.json').read_text())
by_key = {(r['table'], r['id']): r for r in rows}
changed_keys = set()


def pg(value):
    if isinstance(value, dict):
        keys = sorted(value, key=lambda k: (len(k.encode()), k.encode()))
        return '{' + ', '.join(json.dumps(k, ensure_ascii=False) + ': ' + pg(value[k]) for k in keys) + '}'
    if isinstance(value, list):
        return '[' + ', '.join(pg(v) for v in value) + ']'
    return json.dumps(value, ensure_ascii=False)


def get(value, path):
    for key in path:
        value = value[int(key)] if isinstance(value, list) else value[key]
    return value


def put(value, path, replacement):
    parent = get(value, path[:-1])
    key = int(path[-1]) if isinstance(parent, list) else path[-1]
    parent[key] = copy.deepcopy(replacement)


def update(baseline, proposed):
    key = baseline['table'], baseline['id']
    original = baseline['values']
    existing = by_key.get(key)
    changes = {k: v for k, v in proposed.items() if v != (existing['after'].get(k, original[k]) if existing else original[k])}
    if not changes:
        return
    row = existing or {k: baseline[k] for k in ['table', 'key', 'id', 'slug']}
    row.setdefault('before', {})
    row.setdefault('after', {})
    for field, value in changes.items():
        row['before'].setdefault(field, original[field])
        row['after'][field] = value
    if row['table'] == 'lesson_content_overrides':
        row['before']['version'] = original['version']
        row['after']['version'] = original['version'] + 1
    if 'content' in row['after']:
        for side in ['before', 'after']:
            row[side + '_hash'] = hashlib.md5(pg(row[side]['content']).encode()).hexdigest()
    row['alternatives_followup'] = True
    by_key[key] = row
    changed_keys.add(key)


rules = [
    ('ἀναγνώστης', 'ἀναγιγνώσκων'),
    ('ἀναγνώστου', 'ἀναγιγνώσκοντος'),
    ('ἀναγνώστην', 'ἀναγιγνώσκοντα'),
    ('ἔχει σημασίαν πρὸς τὸ δίκαιον', 'πολὺ διαφέρει'),
    ('Trying each person separately has significance for justice.', 'Trying each person separately makes a great difference.'),
    ('βουλὴν ἔλαβον', 'ἐβουλεύοντο'),
    ('The Greeks took counsel about survival.', 'The Greeks were deliberating about survival.'),
    ('δεῖ νέαν βουλὴν λαβεῖν.', 'δεῖ πάλιν βουλεύεσθαι.'),
    ('They must take new counsel.', 'They must deliberate again.'),
]


def replace(value):
    if isinstance(value, str):
        for before, after in rules:
            value = value.replace(before, after)
    return value


gloss_changes = {}
for change in delta:
    p = change['path']
    if len(p) == 6 and p[:2] == ['reading', 'paragraphs'] and p[3] == 'gloss':
        gloss_changes.setdefault((change['slug'], p[2], p[4]), {})[p[5]] = change

for baseline in baselines:
    table, key = baseline['table'], (baseline['table'], baseline['id'])
    current = copy.deepcopy(baseline['values'])
    if key in by_key:
        current.update(copy.deepcopy(by_key[key]['after']))
    if table in ['lesson_content_overrides', 'lesson_content_blocks']:
        content = current['content']
        for change in delta:
            if change['slug'] != baseline['slug']:
                continue
            path = change['path']
            if table == 'lesson_content_blocks':
                if path[0] != content['kind'] or content['value'] is None:
                    continue
                path = ['value'] + path[1:]
            actual = get(content, path)
            assert actual in [change['before'], change['after']], (baseline['slug'], table, path, 'snapshot conflict')
            put(content, path, change['after'])
    elif table == 'readings':
        current = {k: replace(v) for k, v in current.items()}
    elif table == 'reading_glosses':
        for (slug, _, _), fields in gloss_changes.items():
            if slug != baseline['slug']:
                continue
            # Greek and English together identify each reviewed contextual gloss.
            greek = fields.get('greek')
            english = fields.get('english')
            if greek and current['greek'] != greek['before']:
                continue
            if english and current['english'] != english['before']:
                continue
            if greek:
                current['greek'] = greek['after']
                if current['display_form'] == greek['before']:
                    current['display_form'] = greek['after']
                if current['lemma'] == greek['before']:
                    current['lemma'] = {'ἀναγιγνώσκων': 'ἀναγιγνώσκω', 'ἐβουλεύοντο': 'βουλεύομαι', 'πάλιν βουλεύεσθαι': 'βουλεύομαι'}.get(greek['after'], current['lemma'])
            if english:
                current['english'] = english['after']
    else:
        # No raw vocabulary lemma in these snapshots contains a disputed expression.
        assert not any(isinstance(v, str) and any(a in v for a, _ in rules[:4]) for v in current.values())
    update(baseline, current)

table_order = ['lesson_content_overrides', 'lesson_content_blocks', 'readings', 'reading_glosses', 'vocabulary_items']
rows = sorted(by_key.values(), key=lambda r: (table_order.index(r['table']), int(r['slug'].split('-')[1]), r['id']))
(OUT / 'database-row-plan.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n')
(OUT / 'database-plan-summary.json').write_text(json.dumps({
    'status': 'prepared; not executed on Neon or production',
    'tables': dict(Counter(r['table'] for r in rows)),
    'rows': len(rows),
    'followupRows': len(changed_keys),
    'sourceLeafChanges': len(delta),
    'snapshotBasis': 'December 10 read-only production snapshots already checked in the preceding rehearsal; no fresh drift claim.',
    'previousRehearsalCoversThisSQL': False,
}, indent=2) + '\n')
print('Prepared', len(rows), 'guarded rows;', len(changed_keys), 'rows updated or added by this follow-up. No database connection.')
