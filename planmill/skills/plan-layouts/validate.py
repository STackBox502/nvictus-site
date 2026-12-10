import json,glob,sys,os
def rects(room):
    x,y,w,d=room['x'],room['y'],room['w'],room['d']
    out=[(x,y,w,d)]
    c=room.get('cut')
    if c:
        # subtract corner cut: split into up to 2 rects
        cx,cy,cw,cd=c['x'],c['y'],c['w'],c['d']
        # verify cut is a corner
        corner=(abs(cx-x)<1e-6 or abs(cx+cw-(x+w))<1e-6) and (abs(cy-y)<1e-6 or abs(cy+cd-(y+d))<1e-6)
        if not corner: print('  NON-CORNER CUT',room['n'],room)
        out=[]
        # horizontal band without cut rows
        if abs(cy-y)<1e-6: out.append((x,cy+cd,w,d-cd)); band=(x,y,w,cd)
        else: out.append((x,y,w,d-cd)); band=(x,cy,w,cd)
        bx,by,bw,bd=band
        if abs(cx-x)<1e-6: out.append((cx+cw,by,bw-cw,bd))
        else: out.append((bx,by,bw-cw,bd))
    return out
def overlap(a,b):
    ax,ay,aw,ad=a;bx,by,bw,bd=b
    ox=min(ax+aw,bx+bw)-max(ax,bx);oy=min(ay+ad,by+bd)-max(ay,by)
    return ox>0.01 and oy>0.01 and ox*oy>0.05
bad=0
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'layouts','*.json'))):
    d=json.load(open(f));
    floors=[('F1',d['rooms']+d.get('shared',[]))]+[(fl['name'],fl['rooms']+fl.get('shared',[])) for fl in d.get('floors',[])]
    for name,rooms in floors:
        rs=[]
        for r in rooms:
            if r['w']<=0 or r['d']<=0: print(d['id'],name,'ZERO',r['n']);bad+=1;continue
            if min(r['w'],r['d'])<1.5 and r.get('kind') not in ('porch',): print(d['id'],name,'narrow',r['n'],r['w'],r['d'])
            for rr in rects(r): rs.append((r['n'],rr,r.get('kind')))
        for i in range(len(rs)):
            for j in range(i+1,len(rs)):
                if overlap(rs[i][1],rs[j][1]):
                    print(d['id'],name,'OVERLAP',rs[i][0],rs[i][1],'|',rs[j][0],rs[j][1]);bad+=1
        # coverage of conditioned bbox (non-porch rooms) vs w*d
        cond=[r for r in rs if r[2] not in ('porch',)]
        area=sum(w*h for _,(x,y,w,h),_ in cond)
        if name=='F1' and not d.get('mirror'):
            print(d['id'],name,'conditioned area',round(area),'of',round(d['w']*d['d']),'(%d%%)'%(100*area/(d['w']*d['d'])))
        elif name=='F1':
            frac=0.5 if d.get('units',1)<=2 else 0.5
            print(d['id'],name,'unit area',round(area),'bbox half',round(d['w']*d['d']*frac))
print('issues',bad)
