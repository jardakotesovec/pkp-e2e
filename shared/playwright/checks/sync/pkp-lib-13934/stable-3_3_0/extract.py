# Extract every stored text value that a rich-text field could hold from the fleet-6 DBs.
# Out: values-<app>.json  [{table, field, id, value}]
import subprocess, json, sys, os
OUT = os.path.dirname(os.path.abspath(__file__))
def q(db, sql):
    r = subprocess.run(['psql', '-X', '-d', db, '-tA', '-F', '\x1f', '-R', '\x1e', '-c', sql], capture_output=True, text=True)
    if r.returncode: print(db, r.stderr[:300], file=sys.stderr); return []
    return [row.split('\x1f') for row in r.stdout.split('\x1e') if row]
for app in ['ojs', 'omp', 'ops']:
    db = f'{app}_test_3_3_ds6'
    vals = []
    tables = [t[0] for t in q(db, "select table_name from information_schema.columns where column_name='setting_value' and table_schema='public'")]
    for t in tables:
        cols = [c[0] for c in q(db, f"select column_name from information_schema.columns where table_name='{t}'")]
        for row in q(db, f"select setting_name, setting_value from {t} where setting_value is not null and setting_value <> '' and (setting_value ~ '[<>&{{]' or length(setting_value) > 60) and setting_value !~ '^(a:|O:|\\[|\\{{\")'"):
            vals.append({'table': t, 'field': row[0], 'value': row[1]})
    extra = [
        ('email_templates_default_data', 'body', "select 'body', body from email_templates_default_data"),
        ('email_templates_default_data', 'subject', "select 'subject', subject from email_templates_default_data"),
        ('email_templates_settings', 'body', "select setting_name, setting_value from email_templates_settings"),
        ('notes', 'contents', "select 'contents', contents from notes where contents is not null"),
        ('submission_comments', 'comments', "select 'comments', comments from submission_comments where comments is not null"),
        ('review_assignments', 'competing_interests', "select 'competing_interests', competing_interests from review_assignments where competing_interests is not null"),
        ('review_form_responses', 'response_value', "select 'response_value', response_value from review_form_responses where response_value is not null"),
    ]
    for t, f, sql in extra:
        for row in q(db, sql):
            if len(row) == 2 and row[1]:
                vals.append({'table': t, 'field': row[0], 'value': row[1]})
    # dedupe on (table, field, value)
    seen = set(); out = []
    for v in vals:
        k = (v['table'], v['field'], v['value'])
        if k in seen: continue
        seen.add(k); out.append(v)
    json.dump(out, open(f'{OUT}/values-{app}.json', 'w'), ensure_ascii=False, indent=0)
    from collections import Counter
    c = Counter((v['table']) for v in out)
    print(app, len(out), dict(c))
