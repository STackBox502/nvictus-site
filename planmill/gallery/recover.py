"""Re-create the private local cache from this checkout's existing publisher manifest."""
import json, subprocess, collections, concurrent.futures, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
index=json.loads((root/'gallery/index.json').read_text(encoding='utf8'))
counter=collections.Counter()
def retrieve(job):
    rel,url=job
    dst=root/rel
    assert dst.resolve().is_relative_to((root/'plans').resolve())
    dst.parent.mkdir(parents=True,exist_ok=True)
    if dst.is_file() and dst.stat().st_size>500: return True
    res=subprocess.run(['curl.exe','-fsS','--max-time','35','--retry','1',url],capture_output=True)
    if res.returncode or not res.stdout.startswith((b'\xff\xd8',b'GIF8',b'\x89PNG',b'RIFF')):
        print('Unavailable',rel,flush=True)
        return False
    dst.write_bytes(res.stdout)
    return True
jobs=[]
for line in (root/'gallery/urls.txt').read_text().splitlines():
    if not line.strip(): continue
    key,path=line.split()
    it=index[key][counter[key]]
    counter[key]+=1
    base='https://assets.architecturaldesigns.com/'
    def src(w):
        return base+('' if path.lower().endswith('.gif') else f'cdn-cgi/image/width={w},quality=80,format=jpeg/')+'plan_assets/'+path
    jobs.append((it['f'],src(1600)))
    if it==next((i for i in index[key] if i['kind'] in ('ext','photo')),index[key][0]):
        jobs.append(('plans/'+key+'/thumb.jpg',src(360)))
assert all(counter[k]==len(v) for k,v in index.items())
for key in index:
    assert key.isalnum()
    (root/'plans'/key).mkdir(exist_ok=True,parents=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    print('Recovered',sum(pool.map(retrieve,jobs)),'of',len(jobs),'including thumbnails')
