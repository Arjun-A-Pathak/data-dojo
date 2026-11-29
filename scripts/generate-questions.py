#!/usr/bin/env python3
from pathlib import Path
import re, json

ROOT = Path(__file__).resolve().parents[1]
raw = json.loads((ROOT / 'parsed_sql_questions.json').read_text())

TAG_RULES = [
    (r'over\s*\(|rank\s*\(|dense_rank|lag\s*\(|lead\s*\(|row_number|cume_dist|ntile|percentile', 'window'),
    (r'with\s+recursive|recursive\s+cte', 'recursive-cte'),
    (r'\bwith\b.+\bas\b|cte', 'cte'),
    (r'\bjoin\b|self join|cross join|full outer', 'joins'),
    (r'group by|having|avg\s*\(|count\s*\(|sum\s*\(|max\s*\(|min\s*\(', 'aggregation'),
    (r'subquery|exists|in\s*\(\s*select', 'subquery'),
    (r'date|interval|month|year|weekend|age\b', 'dates'),
    (r'email|concat|substr|regexp|like |string|reverse|domain', 'strings'),
    (r'pivot|unpivot|cube|rollup|grouping sets', 'advanced'),
    (r'\bdelete\b|\bupdate\b|swap', 'dml'),
    (r'\bjson\b', 'json'),
]

def tags_for(title, sql):
    t = f'{title}\n{sql}'.lower()
    tags = []
    for pat, tag in TAG_RULES:
        if re.search(pat, t, re.I) and tag not in tags:
            tags.append(tag)
    return tags[:3] or ['general']

def difficulty(sql, tags):
    hard = {'recursive-cte', 'window', 'advanced', 'json'}
    med = {'cte', 'subquery', 'dates', 'dml', 'joins'}
    low = sql.lower()
    if tags & hard or 'recursive' in low or 'over (' in low:
        return 'Advanced'
    if tags & med or 'join' in low:
        return 'Intermediate'
    return 'Beginner'

out = []
for q in raw:
    tags = tags_for(q['title'], q['sql'])
    tagset = set(tags)
    out.append({
        'id': f"q{q['id']:03d}",
        'number': q['id'],
        'title': q['title'],
        'prompt': q['title'],
        'explanation': q.get('explanation') or '',
        'solutionSql': q['sql'],
        'starterSql': '-- Write your SQL solution here\n',
        'difficulty': difficulty(q['sql'], tagset),
        'topic': tags[0].replace('-', ' ').title(),
        'tags': tags,
        'inputNote': 'Use the shared practice database tables listed under Raw data.',
        'expectedOutputNote': 'Match the question intent. Auto-check compares your result to the reference solution when SQLite can run it.',
    })

out_path = ROOT / 'src' / 'data' / 'questions.raw.json'
out_path.write_text(json.dumps(out, indent=2))
print(f'Wrote {len(out)} questions -> {out_path}')
print({d: sum(1 for q in out if q['difficulty'] == d) for d in ['Beginner', 'Intermediate', 'Advanced']})
