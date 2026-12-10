# Resize and label the downloaded publisher images into plans/<ID>/NN.jpg|png, write plans/index.json and the slim index.json the app build reads.
# Run from this folder after fetch.sh:  cat urls.txt | xargs -P 8 -n 2 ./fetch.sh && python3 -I build_gallery.py
import os,re,json,sys
from PIL import Image
src='raw';out='plans';os.makedirs(out,exist_ok=True)
order=[l.split() for l in open('urls.txt') if l.strip()]
def label(n):
    u=n.lower()
    if re.search(r'basement',u):return 'Basement stair plan','plan'
    m=re.search(r'(?:^|[_-])(?:f|fp|fl|fp-|fl-)-?(\d)(?:[_.-])',u)
    if re.search(r'floor-plan|main-floor|main-level|second-floor',u) or m or re.search(r'fp-?\d',u):
        lvl=(m.group(1) if m else ('2' if 'second' in u else '1'))
        return {'1':'Floor plan · main level','2':'Floor plan · second level','3':'Floor plan · third level'}.get(lvl,'Floor plan'),'plan'
    for side in ['front','left','rear','right']:
        if re.search(r'(elevation|el-|_el)',u) and side in u: return 'Elevation · '+side,'elev'
        if re.search(r'[_-]'+side+r'[_.]',u) and not re.search(r'render|perp|photo',u): return 'Elevation · '+side,'elev'
    if re.search(r'interior|kitchen|bedroom|bath|living|great-room',u):return 'Interior','int'
    if re.search(r'photo|build-photos|texas',u):return 'Build photo','photo'
    if re.search(r'ariel|aerial',u):return 'Aerial render','ext'
    return 'Exterior','ext'
man={};tot=0
for pid,p in order:
    b=os.path.basename(p).replace('%20','_');f=os.path.join(src,pid+'__'+b)
    lab,kind=label(b)
    im=Image.open(f);d=os.path.join(out,pid);os.makedirs(d,exist_ok=True)
    i=len(man.setdefault(pid,[]))+1
    if kind=='plan':
        im=im.convert('L') if im.mode in ('P','RGB','RGBA','LA','L') else im.convert('L')
        if im.width>1800: im=im.resize((1800,round(im.height*1800/im.width)),Image.LANCZOS)
        name='%02d.png'%i;im.save(os.path.join(d,name),optimize=True)
    else:
        im=im.convert('RGB')
        if im.width>1400: im=im.resize((1400,round(im.height*1400/im.width)),Image.LANCZOS)
        name='%02d.jpg'%i;im.save(os.path.join(d,name),quality=74,optimize=True,progressive=True)
    sz=os.path.getsize(os.path.join(d,name));tot+=sz
    man[pid].append({'f':'plans/%s/%s'%(pid,name),'label':lab,'kind':kind,'w':im.width,'h':im.height})
json.dump(man,open(os.path.join(out,'index.json'),'w'),separators=(',',':'))
print('images',sum(len(v) for v in man.values()),'MB',round(tot/1e6,1))
from collections import Counter
print(Counter(x['label'] for v in man.values() for x in v).most_common())
big=sorted(((os.path.getsize(os.path.join(r,f)),os.path.join(r,f)) for r,_,fs in os.walk(out) for f in fs),reverse=True)[:5];print(big)

# label fixes found on review, and card thumbnails
m=json.load(open(os.path.join(out,'index.json')))
fp=[x for x in m['67838MG'] if x['kind']=='plan'];fp[0]['label']='Floor plan · main level'
for x in m['46434LA']:
    if x['f'].endswith('01.jpg'):x['label']='Exterior';x['kind']='ext'
for pid,items in m.items():
    first=next((x for x in items if x['kind'] in('ext','photo')),items[0])
    im=Image.open(first['f']).convert('RGB');im.thumbnail((360,240));im.save('plans/%s/thumb.jpg'%pid,quality=72,optimize=True)
json.dump(m,open(os.path.join(out,'index.json'),'w'),separators=(',',':'))
json.dump({k:[{'f':x['f'],'label':x['label'],'kind':x['kind']} for x in v] for k,v in m.items()},open('index.json','w'),separators=(',',':'))
