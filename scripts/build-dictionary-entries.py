"""Build the learner dictionary from attributed lexical extracts and editorial selections.

No network or database access. NFC and quantity-mark normalization are separate
from accent-insensitive searching; iota subscripts and diaereses are preserved.
"""
import json,re,unicodedata,pathlib,collections,gzip,hashlib,sys
ROOT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/xenophon-dictionary')
OUT=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/xenophon-dictionary/release/content/dictionary')
OUT.mkdir(parents=True,exist_ok=True)
def norm(s):return unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',s)if c not in '\u0304\u0306')).lower()
def display(s):
    # Greek editorial quantity marks can be omitted in learner citation forms;
    # Latin transliteration and reconstructed-root vowel lengths must survive.
    out=[];greek=False
    for c in unicodedata.normalize('NFD',s):
        if unicodedata.category(c).startswith('L'):greek='GREEK' in unicodedata.name(c,'')
        if c in '\u0304\u0306' and greek:continue
        out.append(c)
    return unicodedata.normalize('NFC',''.join(out))
def token(s):return norm(s).replace('\u0300','\u0301')
def tokens(s):return {unicodedata.normalize('NFC',unicodedata.normalize('NFD',norm(x)).replace('\u0300','\u0301'))for x in re.findall(r'[\w\u0300-\u036f\u1f00-\u1fff]+',s)}
if (ROOT/'source-records.json.gz').exists():
    P=json.load(gzip.open(ROOT/'source-records.json.gz','rt'))
else:P=json.load(open(ROOT/'prepared.json'))
O=json.load(open(ROOT/'editorial-overrides.json'))
L=json.load(open(pathlib.Path(sys.argv[3])if len(sys.argv)>3 else ROOT/'lesson-context.json'))
labels={'verb':'verb','noun':'noun','name':'proper noun','adj':'adjective','adv':'adverb','pron':'pronoun','det':'determiner','prep':'preposition','conj':'conjunction','particle':'particle','num':'numeral','intj':'interjection','phrase':'phrase'}
def unique(items):return list(dict.fromkeys(x for x in items if x))
def part(v):
    e=v['entry'];w=e['lemma']
    if w in O['partOfSpeech']:return O['partOfSpeech'][w]
    pos=[r['pos']for r in v['records']]
    if re.search(r',\s*(ὁ|ἡ|τό|οἱ|αἱ|τά)(\b|$)',e['citation']):return 'proper noun'if w[0].isupper()else'noun'
    if v['lexicalLemma']!=norm(w) and any(p=='verb'for p in pos):return 'verb'
    if pos:return labels.get(pos[0],pos[0])
    if re.search(r',\s*(ὁ|ἡ|τό|οἱ|αἱ|τά)(\b|$)',e['citation']):return 'proper noun'if w[0].isupper()else'noun'
    return e['partOfSpeech']
def primary(v,p):
    arr=[r for r in v['records']if labels.get(r['pos'],r['pos'])==p]
    if not arr:arr=v['records']
    if not arr:return None
    course=set(re.findall('[a-z]+',v['entry']['definition'].lower()))-{'to','be','a','the','of','or','and','in'}
    def score(r):
        text=' '.join(' '.join(s.get('glosses',[]))for s in r.get('senses',[])).lower()
        return len(course&set(re.findall('[a-z]+',text)))
    return max(arr,key=score)
def candidates(r):
    if not r:return []
    result=[];table='';index=-1
    for f in r.get('forms',[]):
        tags=f.get('tags',[])
        if 'table-tags'in tags:
            table=f['form'];index+=1
        elif {'first-person','singular','indicative'}<=set(tags):
            if re.search('Epic|Ionic|Koine|Doric|Aeolic|Cretan|Laconian|Byzantine|Homeric',table):continue
            if re.search('imperfect|pluperfect|future perfect',table):continue
            result.append({'form':display(f['form']),'table':table,'tags':tags})
    return result
def principal(v,r):
    w=v['entry']['lemma'];key=v['lexicalLemma'];C=candidates(r)
    middle=norm(w).endswith(('μαι','ομαι'))
    arr=[]
    def select(tense,voice):
        fs=[f for f in C if tense in f['table'] and voice in f['tags']]
        if tense in ['future','aorist'] and voice=='middle':fs=[f for f in fs if 'passive'not in f['tags']]
        if not fs:return None
        # Contracted future is the normal Attic citation; present lemma remains
        # the dictionary citation rather than the table's contracted spelling.
        f=sorted(fs,key=lambda f:('contracted'in f['table']),reverse=True)[0]
        return f['form']
    arr=[w if key==norm(w)or middle else display(r['word'])if r else w,
         select('future','middle'if middle else'active')or select('future','middle'),
         select('aorist','middle'if middle else'active'),
         None if middle else select('perfect','active'),select('perfect','middle')or select('perfect','passive'),select('aorist','passive')]
    override=O['principalParts'].get(w)or O['principalParts'].get(key)
    if override:arr=[None if x=='—'else x for x in override]
    if re.search(r'^[^\s]+(ει|εῖ)$',w)and key!=norm(w):
        base=O['principalParts'].get(key)
        if base:arr=[None if x=='—'else x for x in base]
    # Every principal part is a source selection or explicit editorial record.
    # Missing slots remain unknown/unused in the selected paradigm.
    result=[]
    for i,(label,f)in enumerate(zip(['Present','Future','Aorist active / middle','Perfect active','Perfect middle / passive','Aorist passive'],arr)):
        voice=('middle / passive'if middle else'active')if i==0 else 'middle'if i in [1,2]and f and ('μαι'in f or 'μην'in f)else'active'if i in [1,2,3]else'middle / passive'if i==4 else'passive'
        result.append({'label':label,'form':f,'voice':voice if f else None})
    if w in ['δεῖ','χρή']:
        for f in result:
            if f['form']:f['voice']='impersonal'
    return result
records=[];review=[];by_lemma={norm(v['entry']['lemma']):v['entry']for v in P.values()}
for key,v in P.items():
    e=v['entry'];w=e['lemma'];p=part(v);r=primary(v,p);entry={'key':key,'lemma':w,'citation':e['citation'],'lexicalLemma':display(r['word'])if r else v['lexicalLemma'],'partOfSpeech':p,'courseMeaning':e['definition'],'senses':[],'grammar':[],'etymology':[],'principalParts':[],'usageNotes':[],'examples':[],'relatedWords':[],'references':[],'sources':[],'searchForms':[],'revision':'dictionary-2026-12-14-v1'}
    if w in O['definitions']:
        entry['senses']=[{'definition':s,'labels':[],'source':'Course editorial explanation; see cited references'}for s in O['definitions'][w]]
    else:
        seen=set()
        for rec in sorted(v['records'],key=lambda x:x is not r):
            for s in rec.get('senses',[]):
                defs=s.get('glosses',[])
                text='; '.join(display(d)for d in defs)
                if not text or text in seen:continue
                seen.add(text)
                if s.get('alt_of')or s.get('form_of')or 'form-of'in s.get('tags',[]):continue
                entry['senses'].append({'definition':text,'labels':[t.replace('-',' ') for t in s.get('tags',[])if t not in ['deponent','masculine','feminine','neuter','Greek']and not re.match(r'declension-|error-',t)],'source':'Wiktionary','constructions':unique([i.get('expansion','')for i in s.get('info_templates',[])if i.get('name')in ['+obj','ux','lb']])})
    if not entry['senses']:
        # The complete LSJ reference follows below, including all historical
        # senses. Keep the course meaning separate from reference definitions.
        entry['senses']=[{'definition':e['definition'],'labels':['course sense'],'source':'Course vocabulary'}]
    for rec in v['records']:
        for h in rec.get('head_templates',[]):
            if h.get('name','').startswith('grc-'):
                expansion=display(h.get('expansion',''))
                if expansion and expansion not in entry['grammar']:entry['grammar'].append(expansion)
        for s in rec.get('senses',[]):
            for info in s.get('info_templates',[]):
                if info.get('name')=='+obj':entry['usageNotes'].append(display(info.get('expansion','')))
    if not entry['grammar']:entry['grammar']=[e['citation']+' — '+p]
    etym=O['etymology'].get(w)
    if etym:entry['etymology']=[etym]
    else:entry['etymology']=unique([unicodedata.normalize('NFC',rec.get('etymology_text',''))for rec in v['records']])
    if not entry['etymology']:
        raw=unique([x for ref in v['lsj']for x in ref['etymology']])
        entry['etymology']=['LSJ connects this word with '+', '.join(raw)+'.']if raw else ['The historical derivation is uncertain or not supplied by the selected references. No speculative derivation is asserted.']
    entry['etymology']=[t+' No further secure derivation is supplied by this lexical source.'if len(t)<16 else t for t in entry['etymology']]
    if p=='verb':
        entry['principalParts']=principal(v,r)
        entry['usageNotes'].append('Principal parts are reference forms. A dash marks a part not supplied in this selected paradigm; it is not a claim that no historical form exists. Voice labels describe the Greek form; middle and passive forms can have active English meanings.')
    if w in O['notes']:entry['usageNotes'].insert(0,O['notes'][w])
    if v['lexicalLemma']!=norm(w):
        entry['usageNotes'].append('This course search entry is linked to the lexical family '+entry['lexicalLemma']+'. The course spelling and reading form are preserved; meanings and voice must be read in context.')
    entry['usageNotes']=unique(entry['usageNotes'])
    entry['searchForms']=unique([display(f['form'])for rec in v['records']for f in rec.get('forms',[])if 'canonical'in f.get('tags',[])]+[x['form']for x in entry['principalParts']if x['form']]+[entry['lexicalLemma']])
    # Retain full source context, including period/genre/voice labels; the
    # historical lexicon has a wider range than the course's Attic production.
    entry['references']=[{'title':'LSJ / Logeion: '+ref['headword'],'headword':ref['headword'],'introduction':ref['introduction'],'paragraphs':ref['paragraphs'],'url':'https://logeion.uchicago.edu/'+ref['headword']}for ref in v['lsj']]
    if v['lsj']:entry['sources'].append({'title':'Liddell–Scott–Jones, edited for Logeion by Helma Dik; Perseus, Tufts University','url':'https://logeion.uchicago.edu/'+v['lsj'][0]['headword'],'license':'CC BY-SA 4.0'})
    if v['records']:entry['sources'].append({'title':'English Wiktionary contributors, Ancient Greek; Kaikki / Wiktextract extract (2026-10-01 dump)','url':'https://en.wiktionary.org/wiki/'+(r['word']if r else w)+'#Ancient_Greek','license':'CC BY-SA 4.0'})
    entry['sources'].append({'title':'Course vocabulary and reading context','url':'lesson.html?lesson='+e['lessons'][0]['slug'].replace('lesson-','')+'&page=1','license':'Course material'})
    if w in O.get('sources',{}):entry['sources'].insert(0,O['sources'][w])
    related=[]
    for rec in v['records']:
        for field in ['related','derived']:
            for item in rec.get(field,[]):
                if item.get('word'):related.append(display(item['word']))
        for link in rec.get('etymology_links',[]):
            if isinstance(link,list)and len(link)>1 and '#Ancient_Greek'in link[1]and re.search('[α-ωΑ-Ωἀ-ῼ]',link[0]):related.append(display(link[0]))
    for rw in unique(related):
        match=by_lemma.get(norm(rw))
        if match and match['key']!=key:entry['relatedWords'].append({'key':match['key'],'lemma':match['lemma'],'meaning':match['definition']})
    entry['relatedWords']=entry['relatedWords'][:16]
    # Existing course paragraph and its aligned translation, never a newly
    # invented ancient quotation. Glosses identify contextual reading forms.
    possible=set(tokens(w))
    articles=tokens('ὁ ἡ τό οἱ αἱ τά τοῦ τῆς τῷ τῇ τόν τήν τῶν τοῖς ταῖς τούς τάς')
    for form in e.get('forms',[]):possible.update(tokens(form)-articles)
    for lesson in e['lessons']:
        for group in L.get(lesson['slug'],{}).get('vocabulary',[]):
            for item in group.get('items',[]):
                if norm(item.get('lemma',''))in [key,v['lexicalLemma']]:possible.update(tokens(item.get('greek',''))-articles)
    if w=='οὐ':possible.update(tokens('οὐκ οὐχ'))
    for rec in v['records']:
        for f in rec.get('forms',[]):
            if f.get('source')and not any(t in f.get('tags',[])for t in ['table-tags','class','inflection-template','romanization']):possible.update(tokens(display(f['form'])))
    found=None
    for lesson in e['lessons']:
        data=L.get(lesson['slug'],{});reading=data.get('reading',{});paragraphs=reading.get('paragraphs',[])
        translation=reading.get('translation','');english=re.split(r'\n\s*\n',translation.strip())if isinstance(translation,str)else[]
        for idx,para in enumerate(paragraphs):
            greek=para.get('greek','')
            common=tokens(greek)&possible
            if common:
                glosses=[g for g in para.get('gloss',[])if tokens(g.get('greek',''))&common]
                example={'greek':greek,'lessonSlug':lesson['slug'],'lessonLabel':lesson['numberLabel'],'paragraph':idx+1,'sourceNote':reading.get('sourceCitation')or'Course-authored teaching passage.','kind':'Course reading; see source note','matchedForms':sorted(common),'glosses':glosses}
                if len(english)==len(paragraphs):example['english']=english[idx]
                found=example;break
        if found:break
    if found:entry['examples']=[found]
    entry['coverage']={'lexicalReference':bool(v['lsj']or v['records']),'etymology':'editorial'if w in O['etymology']else'source'if any(rec.get('etymology_text')for rec in v['records'])else'uncertain','principalParts':'editorial selection'if w in O['principalParts']or v['lexicalLemma']in O['principalParts']else'source table selection'if p=='verb'else'not applicable','courseExample':bool(found)}
    if w in O.get('sources',{}):entry['coverage']['lexicalReference']=True
    records.append(entry)
    review.append({'key':key,'lemma':w,'partOfSpeech':p,'coverage':entry['coverage'],'principalParts':[f['form']for f in entry['principalParts']],'sourceHeads':[x['headword']for x in entry['references']]})
json.dump(records,open(OUT/'entries.json','w'),ensure_ascii=False,indent=2)
json.dump(review,open(OUT/'coverage.json','w'),ensure_ascii=False,indent=2)
print(json.dumps({'entries':len(records),'partsOfSpeech':dict(collections.Counter(x['partOfSpeech']for x in records)),'withReferences':sum(x['coverage']['lexicalReference']for x in records),'withExamples':sum(bool(x['examples'])for x in records),'etymology':dict(collections.Counter(x['coverage']['etymology']for x in records)),'verbs':sum(x['partOfSpeech']=='verb'for x in records)},indent=2))
print('Uncertain etymology:',[x['lemma']for x in records if x['coverage']['etymology']=='uncertain'])
