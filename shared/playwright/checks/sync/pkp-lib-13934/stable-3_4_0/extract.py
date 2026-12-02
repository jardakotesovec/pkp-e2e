# Extract every stored rich-text candidate value from the three 3.4 dataset fleet DBs (fleet 5).
# Run: python3 -I extract.py <outdir>
import json, os, subprocess, sys
out = sys.argv[1]
os.environ['PGPASSWORD'] = 'e2e'
RICH = {'abstract','title','subtitle','prefix','biography','competingInterests','about','description','authorGuidelines',
 'reviewerGuidelines','copyeditInstructions','layoutInstructions','proofInstructions','refereeInstructions','privacyStatement',
 'openAccessPolicy','authorInformation','librarianInformation','readerInformation','editorialTeam','masthead','emailSignature',
 'signature','mailingAddress','contactAffiliation','contactName','additionalHomeContent','pageFooter','submissionChecklist',
 'copyrightNotice','licenseTerms','reviewPolicy','acknowledgments','agencies','coverage','rights','source','policy','body','content',
 'subject','descriptionShort','beginSubmissionHelp','contributorsHelp','detailsHelp','forTheEditorsHelp','reviewHelp','uploadFilesHelp',
 'searchDescription','customHeaders','paymentsInformation','paymentInstructions','editorialHistory','focusScope','supportName',
 'competingInterestsPolicy','sourceTitle','blockContent','dataAvailability','fundingStatement','question','possibleResponses',
 'interests','note','contents','comments'}
def q(db, sql):
    r = subprocess.run(['psql','-h','127.0.0.1','-U','e2e','-d',db,'-At','-c',sql], capture_output=True, text=True)
    if r.returncode: print(db, r.stderr[:300], file=sys.stderr); return []
    try:
        return json.loads(r.stdout or "null") or []
    except Exception:
        print("BAD", sql[:120], repr(r.stdout[:300]), file=sys.stderr); return []
    return json.loads(r.stdout or 'null') or []
for app in ['ojs','omp','ops']:
    db = f'{app}_test_3_4_ds5'
    tabs = q(db, "select json_agg(table_name) from information_schema.columns where table_schema='public' and column_name='setting_value' and table_name like '%settings'")
    rows = []
    for t in sorted(set(tabs)):
        names = ','.join("'%s'" % n for n in RICH)
        rows += q(db, f"""select json_agg(json_build_object('table','{t}','name',setting_name,'locale',{'locale' if t!='plugin_settings' else "plugin_name"},'value',setting_value))
          from {t} where setting_value is not null and setting_value<>'' and (setting_value like '%<%' or setting_value like '%&%' or setting_name in ({names}))
          and length(setting_value) < 200000 and setting_value not like 'a:%:{{%' and setting_value not like '{{%' and setting_value not like '[%'""")
    for t, col, name in [('email_templates_default_data','body','body'),('email_templates_default_data','subject','subject'),
                         ('notes','contents','contents'),('notes','title','title'),('submission_comments','comments','comments'),
                         ('users','mailing_address','mailing_address'),('review_assignments','competing_interests','competing_interests'),
                         ('review_form_responses','response_value','response_value'),('citations','raw_citation','raw_citation'),
                         ('institutional_subscriptions','mailing_address','mailing_address'),('subscriptions','notes','notes')]:
        try:
            rows += q(db, f"select json_agg(json_build_object('table','{t}','name','{name}','locale','','value',{col})) from {t} where {col} is not null and {col}<>''")
        except Exception as e:
            pass
    json.dump(rows, open(f'{out}/corpus-{app}.json','w'), ensure_ascii=False)
    print(app, len(rows), 'rows', len({r['value'] for r in rows}), 'distinct values')
