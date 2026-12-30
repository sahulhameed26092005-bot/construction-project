"""End-to-end check in demo mode. Start the app with PLT_DEMO=1 on port 3100 first."""
import json, sys, datetime, re, os
from playwright.sync_api import sync_playwright
B='http://localhost:3100'; OUT='test-output'; os.makedirs(OUT,exist_ok=True); fails=[]; T=datetime.date.today()
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m); 
    if not c: fails.append(m)
def iso(n): return (T+datetime.timedelta(days=n)).isoformat()
TYPES=[('High-rise tower',dict(blocks=1,basements=2,floors=12)),('Factory',dict(zones=6)),('Highway',dict(start=0,end=6)),('Bridge',dict(blocks=1,spans=5)),('Water treatment plant (WTP)',dict(zones=5)),('Interior fit-out',dict(zones=4))]
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx={}; errs=[]
    for r in ['admin','plan','site']:
        c=br.new_context(viewport={'width':1366,'height':800}); x=c.request.post(B+'/api/auth/demo',data={'role':r}); ok(x.ok,f'sign in as {r}'); ctx[r]=c
    P=ctx['plan'].request; ids={}
    pg=ctx['plan'].new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text+' @'+pg.url))
    # create through the real screens
    pg.goto(B+'/projects'); pg.get_by_role('button',name=re.compile('Add a sample')).first.click(); pg.get_by_text('Sample project added').wait_for(timeout=90000); q=[p for p in P.get(B+'/api/projects').json()['projects']][0]; ok(57<=q['sum']['overall']<=63,f"sample project is {q['sum']['overall']:.1f}% complete, {q['sum']['total']} activities"); smp=q['id']
    pg.get_by_role('alert').count(); LAB={'blocks':['Towers','Structures','Blocks'],'basements':['Basements'],'floors':['Floors above ground'],'zones':['Number of'],'start':['Start chainage'],'end':['End chainage'],'spans':['Spans']}
    for t,L in TYPES:
        pg.goto(B+'/projects/new'); pg.get_by_label('Or choose another type').select_option(t); nm=f'Test {t}'; pg.get_by_label('Project name (required)').fill(nm); pg.get_by_label('Project start').fill(iso(-120))
        for k,v in L.items():
            for l in LAB[k]:
                e=pg.get_by_label(l,exact=l not in('Number of','Start chainage','End chainage'))
                if e.count(): e.first.fill(str(v)); break
        pg.get_by_text('More details (optional)').click(); pg.get_by_label('Contract value (₹)').fill('123456789')
        pg.get_by_role('button',name=re.compile('^Next')).click(); b=pg.get_by_role('button',name=re.compile('^Create [0-9,]+ activities')); b.wait_for(); 
        for s in ['Statutory Approvals','Procurement and Contracts','Design and Drawings','Site Survey and Investigation']: 
            q=pg.get_by_role('checkbox',name=s,exact=True); 
            if q.count(): q.uncheck()
        n=b.inner_text(); b.click(); pg.get_by_test_id('editor').wait_for()
        if t=='High-rise tower':
            import datetime as D
            fin=pg.get_by_label('Project finish date'); f0=fin.input_value(); print('high-rise ends',f0,'start',iso(-120)); tgt=(D.date.fromisoformat(f0)-D.timedelta(days=120)); tgt-=D.timedelta(days=1 if tgt.weekday()==6 else 0); fin.fill(tgt.isoformat()); fin.press('Enter'); pg.wait_for_timeout(700)
            ok(fin.input_value()==tgt.isoformat(),f'project finish fits the days: {f0} to {fin.input_value()}'); pg.screenshot(path=OUT+'/wizard-fit.png'); pg.get_by_role('button',name='Back to calculated days').click(); pg.wait_for_timeout(300); ok(fin.input_value()==f0,'calculated days come back')
            e=pg.get_by_test_id('editor'); d=e.get_by_label('Duration').nth(2); fe=e.get_by_label('Finish').nth(2); st=e.get_by_label('Start').nth(2); nx=e.get_by_label('Start').nth(3).input_value(); d.dblclick(); pg.keyboard.type('5'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); ok(d.input_value()=='5' and e.get_by_label('Start').nth(3).input_value()>nx,'double-click a duration: value and next task change')
            z=D.date.fromisoformat(st.input_value())+D.timedelta(days=9); z+=D.timedelta(days=1 if z.weekday()==6 else 0); fe.fill(z.isoformat()); fe.press('Enter'); pg.wait_for_timeout(300); ok(fe.input_value()==z.isoformat() and d.input_value()!='5',f'task finish changes its duration to {d.input_value()}')
            pg.get_by_role('button',name='Undo').click(); pg.get_by_role('button',name='Undo').click(); pg.wait_for_timeout(300); pg.screenshot(path=OUT+'/wizard.png')
        ok(pg.get_by_text('tasks have no location').count()==0,f'{t}: every task has a location'); ok(pg.get_by_text('durations were calculated for you').count()==1,f'{t}: durations calculated'); pg.get_by_role('tab',name='Gantt chart').click(); pg.get_by_test_id('wizard-gantt').wait_for(); ok(pg.get_by_test_id('editor').count()==0,f'{t}: table and Gantt are separate')
        if t=='High-rise tower': pg.wait_for_timeout(300); pg.screenshot(path=OUT+'/wizard-gantt.png')
        pg.get_by_role('button',name=re.compile('^Next')).click(); pg.wait_for_timeout(150)
        if t=='High-rise tower': pg.screenshot(path=OUT+'/check.png')
        pg.get_by_role('button',name=re.compile('^Next')).click(); pg.get_by_text('I have checked this schedule').click(); pg.get_by_role('button',name='Approve schedule').click(); pg.wait_for_url(re.compile('/p/.*/dashboard'),timeout=20000); i=pg.url.split('/')[4]; ids[t]=i; pg.get_by_test_id('overall').wait_for(); ok(True,f'{t}: created through the five steps ({n})')
        # actuals
        a=P.get(f'{B}/api/projects/{i}').json(); ok(all(x['location_id'] for x in a['activities']),f'{t}: locations saved'); past=[x for x in a['activities'] if x['planned_start']<iso(0)]; ch=[]
        for j,x in enumerate(past):
            f={}
            if x['is_milestone'] or x['is_approval']: f={'approved_on':min(x['planned_end'],iso(-1))}
            elif x['planned_end']<iso(-12): f={'actual_start':x['planned_start'],'actual_end':x['planned_end'],'progress_percent':100}
            elif j%5!=4: f={'actual_start':x['planned_start'],'progress_percent':40}
            if f: ch.append({'id':x['id'],'fields':f})
        r=ctx['site'].request.patch(f'{B}/api/projects/{i}/activities',data={'changes':ch}); ok(r.ok,f'{t}: Site user saves {len(ch)} actuals '+('' if r.ok else r.text()))
    hi=ids['High-rise tower']; road=ids['Highway']
    # server refusals
    S=ctx['site'].request; A=ctx['admin'].request; a=P.get(f'{B}/api/projects/{hi}').json(); x=[q for q in a['activities'] if q['trade']][0]
    ok(S.patch(f'{B}/api/projects/{hi}/activities',data={'changes':[{'id':x['id'],'fields':{'planned_start':iso(0)}}]}).status==403,'Site user cannot change planned dates')
    for u in ['/r/boq','/r/contracts','/r/ra_bills','/r/payments','/r/variations','/r/measurements','/r/eot']: ok(S.get(f'{B}/api/projects/{hi}{u}').status==403,'Site user cannot read '+u)
    for u in ['/api/history','/api/users','/api/access','/api/backup','/api/notifications','/api/presence']: ok(S.get(B+u).status==403,'Site user cannot read '+u)
    ok(A.patch(f'{B}/api/projects/{hi}/activities',data={'changes':[]}).status==403,'Admin cannot save'); ok(A.post(f'{B}/api/projects/{hi}/r/snags',data={'row':{}}).status==403,'Admin cannot add records'); ok(A.get(B+'/api/notifications').status==403,'Admin gets no notifications')
    ok(P.post(B+'/api/projects',data={'activities':[{'id':'1'}]}).status==400,'Server refuses an unapproved project')
    post=lambda k,row,R=P: R.post(f'{B}/api/projects/{hi}/r/{k}',data={'row':row})
    con=x; P.patch(f'{B}/api/projects/{hi}/activities',data={'changes':[{'id':con['id'],'fields':{'quantity':100,'uom':'cu m'}}]})
    boq=post('boq',{'item':'1.1','description':'Excavation','uom':'cu m','quantity':100,'rate':987654,'links':[{'id':con['id']}]}).json()['ids'][0]; ok(True,'BOQ item added'); post('measurements',{'date':iso(-3),'boq_id':boq,'number':2,'length':5,'breadth':3,'depth':1})
    k=post('contracts',{'contractor':'Alpha Build','heading':'Civil','po_value':50000000,'eligible':1000000,'links':[{'id':con['id']}]}).json()['ids'][0]; post('payments',{'date':iso(-5),'contract_id':k,'type':'Invoice','amount':8000000}); post('payments',{'date':iso(-2),'contract_id':k,'type':'Payment','amount':5000000}); post('ra_bills',{'number':'RA-1','contract_id':k,'date':iso(-5),'gross':8000000,'retention_pct':5,'tds_pct':2,'gst_pct':18})
    m=post('materials',{'name':'Cement','uom':'Bags','min_stock':50}).json()['ids'][0]; ok(post('receipts',{'date':iso(-4),'material_id':m,'quantity':100},S).ok,'Site user records a receipt'); ok(post('issues',{'date':iso(-2),'material_id':m,'quantity':500},S).status==400,'Stock cannot go below 0'); ok(post('issues',{'date':iso(-2),'material_id':m,'quantity':70},S).ok,'Material issue within stock')
    ok(post('approvals',{'name':'Fire NOC','applied_on':iso(-30),'fee_paid':445566}).ok,'Approval added'); ok(post('safety',{'date':iso(-9),'type':'Lost-time injury','description':'Slip','person_names':'SECRETNAME'}).ok,'Injury record'); post('tests',{'date':iso(-28),'test':'Concrete cube 28 days','required':30,'result':26,'rule':'at least'},P); post('risks',{'risk':'Late steel delivery','likelihood':'4','impact':'5','owner':'Planning','action':'Order early'}); post('snags',{'date':iso(-1),'description':'Crack in plaster','trade':'Mason'},S); post('inspections',{'date':iso(-1),'work':'Excavation','activity_id':con['id'],'result':'Requested'},S)
    # no amounts for site
    txt=S.get(f'{B}/api/projects/{hi}').text()+S.get(B+'/api/projects').text(); keys=['approvals','safety','materials','receipts','issues','tests','snags','inspections','ncrs','risks','machines','drawings','handover','permits','material_plan','rfis','photos','plans','pins','machine_days','checklists']
    for q in keys: txt+=S.get(f'{B}/api/projects/{hi}/r/{q}').text()
    hit=re.search(r'(?<![\w.-])(987654|123456789|445566|50000000)(?![\w-])|SECRETNAME|contract_value|"rate"|fee_paid|po_value|approved_budget|person_names',txt); ok(not hit,'No Site API answer has a rate, amount or injured name '+(txt[max(0,hit.start()-60):hit.end()+20] if hit else ''))
    # dpr
    D=lambda q,sub=True,d=-1,reason='': S.put(f'{B}/api/projects/{hi}/dpr',data={'date':iso(d),'weather':'Rain','hours_lost':2,'submit':sub,'progress':[{'activity_id':con['id'],'quantity':q,'reason':reason}]})
    qty=lambda:[q for q in P.get(f'{B}/api/projects/{hi}').json()['activities'] if q['id']==con['id']][0]['completed_qty']
    q0=qty(); r=D(40); ok(r.ok and qty()==q0+40,'DPR adds its quantity once'); ok(D(50).status==409,'Submitted DPR is locked'); rid=S.get(f'{B}/api/projects/{hi}/dpr').json()['reports'][0]['id']; ok(S.post(f'{B}/api/projects/{hi}/dpr',data={'reopen':rid}).status==403,'Site user cannot reopen'); P.post(f'{B}/api/projects/{hi}/dpr',data={'reopen':rid}); D(30); ok(qty()==q0+30,'Edited DPR corrects the total, no double count'); ok(D(90,d=-2).status==422,'Passing the planned quantity needs a reason'); ok(D(20,d=-2).ok,'Second DPR')
    run=[q for q in P.get(f'{B}/api/projects/{hi}').json()['activities'] if q['actual_start'] and not q['actual_end']][:4]
    for z in range(25):
        for w,q in enumerate(run):
            if q['actual_start']<=iso(-z): S.put(f'{B}/api/projects/{hi}/manpower',data={'date':iso(-z),'activity_id':q['id'],'rows':[{'trade':['Mason','Bar bender','Welder','Helper (male)'][w],'contractor':'Alpha','number':5+(z*3+w)%9}]})
    # hold point
    hp=[q for q in P.get(f'{B}/api/projects/{hi}').json()['activities'] if not q['quantity'] and not q['is_milestone'] and not q['actual_start']][0]; P.patch(f'{B}/api/projects/{hi}/activities',data={'changes':[{'id':hp['id'],'fields':{'hold_point':True}}]}); f={'changes':[{'id':hp['id'],'fields':{'actual_start':iso(0),'actual_end':iso(0),'progress_percent':100}}]}; ok(S.patch(f'{B}/api/projects/{hi}/activities',data=f).status==400,'Hold point blocks 100% without an approved inspection')
    # EOT
    P.patch(f'{B}/api/projects/{hi}',data={'project':{'contract_completion':'2028-01-01'}}); post('eot',{'number':'E1','asked_on':iso(-1),'days_asked':20,'reason':'Rain','days_approved':10,'approved_on':iso(0)}); q=P.get(f'{B}/api/projects/{hi}').json(); ok(q['project']['contract_completion']=='2028-01-11' and all(z['baseline_end']==z['planned_end'] for z in q['activities']),'EOT moves the contract date only')
    # password
    P.post(f'{B}/api/projects/{road}/password',data={'password':'road-pass'}); ok(S.get(f'{B}/api/projects/{road}').status==423,'Locked project refused without its password'); tok=S.post(f'{B}/api/projects/{road}/unlock',data={'password':'road-pass'}).json()['token']; H={'x-plt-unlock':tok}; ok(S.get(f'{B}/api/projects/{road}',headers=H).ok,'Password opens it'); ok(S.get(f'{B}/api/projects/{hi}/r/snags',headers=H).ok,'Other project not affected'); P.post(f'{B}/api/projects/{road}/password',data={'password':'road-pass2'}); ok(S.get(f'{B}/api/projects/{road}',headers=H).status==423,'New password locks everyone out'); P.post(f'{B}/api/projects/{road}/password',data={'password':''})
    P.post(f'{B}/api/projects/{road}/password',data={'hiddenFrom':['admin']}); ok(A.get(f'{B}/api/projects/{road}').status==404 and road not in A.get(B+'/api/projects').text(),'Hidden project does not exist for Admin'); P.post(f'{B}/api/projects/{road}/password',data={'hiddenFrom':[]})
    ok(P.post(f'{B}/api/projects/{hi}/r/snags',data={'row':{}},headers={'Origin':'https://evil.example'}).status==403,'Requests from other sites are refused')
    P.post(B+'/api/groups',data={'groups':[{'id':'Residential','name':'Residential','color':'#2f6fb5','combined':True,'shares':{hi:100}},{'id':'Roads','name':'Roads','color':'#0f8a7e','combined':False,'shares':{}}]})
    r=P.patch(f'{B}/api/projects/{hi}/activities',data={'links':a['links']+[{'predecessor':a['links'][0]['successor'],'successor':a['links'][0]['predecessor'],'type':'FS','lag':0}]}); ok(r.status==400,'Server refuses a loop')
    # photo
    import base64; from io import BytesIO
    from PIL import Image
    for n,col in enumerate(['#6b8cae','#c98b54']):
        bio=BytesIO(); Image.new('RGB',(640,480),col).save(bio,'PNG'); u=S.post(f'{B}/api/projects/{hi}/files',multipart={'module':'photos','file':{'name':'p.png','mimeType':'image/png','buffer':bio.getvalue()}}); fl=[l for l in a['locations'] if l['parent_id']][2]['id']; ok(u.ok and post('photos',{'file_id':u.json()['id'],'caption':f'Test picture {n+1}','date':iso(-10+n*5),'location_id':fl},S).ok,'Photo upload')
    ok(S.get(B+u.json()['url'].split('?')[0]).status==403,'Photo needs a signed link'); ok(S.post(f'{B}/api/projects/{hi}/files',multipart={'module':'photos','file':{'name':'a.png','mimeType':'image/png','buffer':b'<script>alert(1)</script>'}}).status==415,'Fake image refused')
    # card = dashboard
    cards={p['id']:p['sum']['overall'] for p in P.get(B+'/api/projects').json()['projects']}
    for t,i in {**ids,'Sample':smp}.items():
        pg.goto(f'{B}/p/{i}/dashboard'); pg.get_by_test_id('overall').wait_for(); pg.get_by_role('button',name='Show more details').click(); v=pg.get_by_test_id('overall').inner_text(); ok(v==f'{cards[i]:.1f}%',f'{t}: card {cards[i]:.1f}% = dashboard {v}'); w=pg.locator('text=Warning,').all_inner_texts(); ok(not w,f'{t}: calculation checks pass {w}')
    # downloads
    for page in ['schedule','charts']:
        pg.goto(f'{B}/p/{hi}/{page}'); pg.wait_for_timeout(2500)
        for lab,ext in [('Download Excel','xlsx'),('Download PDF','pdf'),('Download PowerPoint','pptx')]:
            pg.get_by_label('Download',exact=True).click()
            with pg.expect_download(timeout=60000) as d: pg.get_by_label(lab,exact=True).click()
            d.value.save_as(f'{OUT}/{page}.{ext}'); ok(True,f'{page} {ext} downloaded')
    # backup and restore
    r=P.post(B+'/api/backup',data={'make':True}).json(); ok(r['verified'],'Backup verified'); before=P.get(f'{B}/api/projects/{hi}').json(); P.delete(f'{B}/api/projects/{road}',data={'confirm':'Test Highway'}); ok(P.get(f'{B}/api/projects/{road}').status==404,'Project deleted'); ok(P.post(B+'/api/backup',data={'restore':r['id'],'confirm':'RESTORE'}).ok and P.get(f'{B}/api/projects/{road}').ok and P.get(f'{B}/api/projects/{hi}').json()['activities']==before['activities'],'Restore brings everything back')
    json.dump(ids,open(OUT+'/ids.json','w'))
    # passwords, scheduled job
    ok(P.post(B+'/api/users',data={'id':'site','password':'a-long-test-pass'}).ok,'Planning sets a password'); ok(S.get(B+'/api/projects').status==401,'A new password ends old sessions'); z=br.new_context().request; ok(z.post(B+'/api/auth/login',data={'email':'site@demo.local','password':'wrong'}).status==401,'Wrong password refused'); ok(z.post(B+'/api/auth/login',data={'email':'SITE@demo.local','password':'a-long-test-pass'}).ok and z.get(B+'/api/projects').ok,'Right password signs in'); st=[z.post(B+'/api/auth/login',data={'email':'x@y.z','password':'q'}).status for _ in range(10)]; ok(st[-1]==429,'Repeated attempts are stopped'); S.post(B+'/api/auth/demo',data={'role':'site'})
    ok(z.get(B+'/api/cron/daily').status==401,'Scheduled job needs its secret'); r=z.get(B+'/api/cron/daily',headers={'Authorization':'Bearer test-cron'}).json(); ok(r.get('backup')=='verified','Scheduled backup verified')
    # every page, role, theme, width
    PG=['dashboard','schedule','gantt','lookahead','delays','locations','view3d','charts','plans','photos','dpr','manpower','machinery','materials','quality','safety','drawings','approvals','snags','boq','contracts']; AD=['command','overall','holidays','users','notifications','monitor','history','access','backup']; errs.clear(); n=0; bad=[]
    for role in (['plan'] if os.environ.get('QUICK') else ['plan','site','admin']):
        for th in ['dark','light']:
            p=ctx[role].new_page(); p.add_init_script(f"localStorage.setItem('plt-theme','{th}')"); p.on('pageerror',lambda e:errs.append(role+' '+p.url+' '+str(e))); p.on('console',lambda m:m.type=='error' and errs.append(role+' '+p.url+' '+m.text))
            for wd,ht in ([(1366,768),(390,844)] if os.environ.get('QUICK') else [(1920,1080),(1366,768),(390,844)]):
                p.set_viewport_size({'width':wd,'height':ht})
                for u in ['/projects']+[f'/p/{smp}/{x}' for x in PG if not(role=='site' and x in('boq','contracts'))]+[f'/a/{x}' for x in AD if not(role=='site' and x not in('command','overall','holidays')) and not(role=='admin' and x=='notifications')]:
                    p.goto(B+u); p.wait_for_timeout(700 if 'charts' not in u and 'view3d' not in u else 1500); n+=1
                    if p.evaluate('document.documentElement.scrollWidth>innerWidth+1||document.querySelector("#main")?.scrollWidth>document.querySelector("#main")?.clientWidth+1'): bad.append(f'{role} {th} {wd} {u}')
                    if p.get_by_text('This page could not be shown').count(): errs.append('ERROR PAGE '+u)
                    if role=='plan' and ((th=='dark' and wd!=1920) or (th=='light' and wd==1366)): p.screenshot(path=f"{OUT}/{th}-{wd}-{u.split('/')[-1]}.png")
            p.close()
    ok(not bad,f'{n} page views without sideways scroll {bad[:12]}'); ok(not errs,f'{n} page views without errors {list(dict.fromkeys(errs))[:12]}')
    br.close()
print(len(fails),'failed'); sys.exit(bool(fails))
