"""Local Planmill server. No account or hosted service is needed for the 3D studio."""
import argparse, base64, hashlib, io, json, os, re, secrets, shutil, subprocess, tempfile, threading, time, webbrowser, zipfile
import sys
from http.client import HTTPConnection, HTTPException
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
from urllib.request import urlopen

ROOT=Path(sys.executable if getattr(sys,'frozen',False) else __file__).resolve().parent
PRIVATE=ROOT/'private'
LIB=PRIVATE/'library'
LIB.mkdir(parents=True,exist_ok=True)
CLI=PRIVATE/'tools'/'hf.exe'
pending={}
lock=threading.Lock()
safe=re.compile(r'[a-zA-Z0-9_-]{1,100}')
reference=re.compile(r'(?:plan|project)/[a-zA-Z0-9_-]{1,100}/(?:Exterior|Interior|Plan|Elevation|Site|Model|Render)/[a-zA-Z0-9_. -]{1,155}\.(?:jpg|jpeg|webp|png|pdf|glb)',re.I)
gallery={a['f'] for v in json.loads((ROOT/'gallery/index.json').read_text()).values() for a in v}
gallery.update('plans/'+k+'/thumb.jpg' for k in json.loads((ROOT/'gallery/index.json').read_text()))

def save_asset(key,data):
    if not reference.fullmatch(key) or len(data)>40000000: raise ValueError('Invalid reference path or file over 40 MB.')
    signatures={'pdf':b'%PDF','glb':b'glTF','png':b'\x89PNG','jpg':b'\xff\xd8','jpeg':b'\xff\xd8','webp':b'RIFF'}
    if not data.startswith(signatures[key.rsplit('.',1)[1].lower()]): raise ValueError('File contents do not match the selected format.')
    dest=LIB/key
    dest.parent.mkdir(parents=True,exist_ok=True)
    if dest.exists():
        if dest.read_bytes()==data:return key
        dest=dest.with_name(dest.stem[:134]+'-'+hashlib.sha256(data).hexdigest()[:10]+dest.suffix)
    dest.write_bytes(data)
    return dest.relative_to(LIB).as_posix()

RENDER_ID=re.compile(r'[\w-]{1,100}')
RENDER_EXT={'image/jpeg':'jpg','image/png':'png','image/svg+xml':'svg'}

def split_renders(workspace):
    # Saved 3D renders travel as separate image files, not inside workspace.json.
    rows=[]
    for r in workspace.pop('renders',None) or []:
        if not (RENDER_ID.fullmatch(str(r.get('id',''))) and RENDER_ID.fullmatch(str(r.get('pid',''))) and r.get('type') in RENDER_EXT):raise ValueError('Invalid saved render.')
        raw=base64.b64decode(r['b64'],validate=True)
        if len(raw)>10000000:raise ValueError('Saved render over 10 MB.')
        meta={k:r.get(k) for k in ('id','pid','created','plan','view','style','addr','type')}
        rows.append((meta,raw))
    return rows

def bundle(workspace):
    out=io.BytesIO()
    renders=split_renders(workspace)
    with zipfile.ZipFile(out,'w',zipfile.ZIP_STORED) as z:
        z.writestr('workspace.json',json.dumps(workspace))
        if renders:
            z.writestr('renders/index.json',json.dumps([m for m,_ in renders]))
            for m,raw in renders:z.writestr('renders/'+m['id']+'.'+RENDER_EXT[m['type']],raw)
        for p in LIB.rglob('*'):
            if p.is_file() and reference.fullmatch(p.relative_to(LIB).as_posix()):
                z.write(p,'library/'+p.relative_to(LIB).as_posix())
        for name in sorted(gallery):
            if (ROOT/name).is_file():z.write(ROOT/name,name)
    return out.getvalue()

def restore(data,apply):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if sum(i.file_size for i in z.infolist())>600000000 or z.getinfo('workspace.json').file_size>12000000:raise ValueError('Oversize archive.')
        workspace=json.loads(z.read('workspace.json'))
        if workspace.get('version')!=1:raise ValueError('Unsupported workspace.')
        rows=json.loads(z.read('renders/index.json')) if 'renders/index.json' in z.namelist() else []
        if not isinstance(rows,list):raise ValueError('Invalid saved renders.')
        out=[]
        for m in rows:
            if not (isinstance(m,dict) and RENDER_ID.fullmatch(str(m.get('id',''))) and RENDER_ID.fullmatch(str(m.get('pid',''))) and m.get('type') in RENDER_EXT):raise ValueError('Invalid saved render.')
            name='renders/'+m['id']+'.'+RENDER_EXT[m['type']]
            if name not in z.namelist() or z.getinfo(name).file_size>10000000:raise ValueError('Missing saved render image.')
            out.append({**{k:m.get(k) for k in ('id','pid','created','plan','view','style','addr','type')},**({'b64':base64.b64encode(z.read(name)).decode()} if apply else {})})
        if out:workspace['renders']=out
        if apply:
            for name in z.namelist():
                if name.startswith('library/') and reference.fullmatch(name[8:]):save_asset(name[8:],z.read(name))
                elif name in gallery and not (ROOT/name).exists():
                    raw=z.read(name)
                    if raw.startswith((b'\x89PNG',b'GIF8',b'\xff\xd8')):
                        (ROOT/name).parent.mkdir(parents=True,exist_ok=True);(ROOT/name).write_bytes(raw)
        return workspace

def hf(args,timeout=45):
    if not CLI.is_file():raise ValueError('Higgsfield CLI unavailable. See the local setup guide.')
    run=subprocess.run([str(CLI),*args],cwd=PRIVATE,timeout=timeout,capture_output=True,text=True,encoding='utf8',errors='replace',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    if run.returncode:
        raise ValueError('Choose a Higgsfield workspace and sign in using the local setup guide.' if re.search('workspace|auth|login|sign in',run.stderr,re.I) else 'Higgsfield did not complete the request. Check your account before trying again.')
    return run.stdout.strip()

def render_request(req):
    # Only user-confirmed captures reach the CLI. No project JSON, address, or budget.
    now=time.time()
    with lock:
        for key in list(pending):
            if pending[key][0]<now:pending.pop(key)
    if 'quote' in req:
        with lock:entry=pending.pop(req['quote'],None)
        if not entry:raise ValueError('Get a new quote before generating.')
        _,image,brief,folder,price=entry
    else:
        folder=req['folder']
        if not re.fullmatch(r'project/[a-zA-Z0-9_-]{1,100}',folder):raise ValueError('Invalid project.')
        image=base64.b64decode(req['png'],validate=True)
        if not image.startswith(b'\x89PNG') or len(image)>10000000:raise ValueError('Invalid capture.')
        brief=str(req['brief'])[:1600]
        hf(['model','get','nano_banana_2','--json'])
    with tempfile.TemporaryDirectory(dir=PRIVATE) as td:
        frame=Path(td)/'view.png';frame.write_bytes(image)
        args=['nano_banana_2','--image-references',str(frame),'--prompt',brief,'--aspect_ratio','16:9','--resolution','2k']
        if 'quote' not in req:
            cost=hf(['generate','cost',*args])
            if not re.search(r'\d',cost) or len(cost)>1000:raise ValueError('No usable quote returned.')
            token=secrets.token_hex(24)
            with lock:pending[token]=(now+300,image,brief,folder,cost)
            return {'quote':token,'price':cost}
        output=hf(['generate','create',*args,'--wait','--wait-timeout','6m'],400)
        urls=re.findall(r'https://[^\s"<>]+',output)
        for url in reversed(urls):
            host=urlsplit(url).hostname or ''
            if not host.endswith(('.higgsfield.ai','.higgsfield.com','.higgsfield.cloud','.cloudfront.net')):continue
            try:
                with urlopen(url,timeout=40) as res:raw=res.read(40000001)
                ext='png' if raw.startswith(b'\x89PNG') else 'webp' if raw.startswith(b'RIFF') else 'jpg'
                return {'file':save_asset(folder+'/Render/AI-'+secrets.token_hex(6)+'.'+ext,raw)}
            except Exception:continue
        return {'message':'Job sent. Check Higgsfield history for the output. Do not resubmit.'}

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        # Windowed applications have no console stream.
        if sys.stderr is not None:
            super().log_message(*args)
    def valid_host(self):
        return self.headers.get('Host')=='127.0.0.1:'+str(self.server.server_port)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Security-Policy',"frame-ancestors 'self'")
        super().end_headers()
    def send_data(self,data,kind='application/json'):
        if kind=='application/json':data=json.dumps(data).encode()
        self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def send_head(self):
        path=unquote(urlsplit(self.path).path).lstrip('/')
        if not self.valid_host() or '..' in path.split('/') or '\\' in path or ':' in path:return self.send_error(404)
        if not (path in ('','index.html','engine.js') or path in gallery or path.startswith(('cottage/','lot-studies/')) or (path.startswith('private/library/') and reference.fullmatch(path[16:]))):return self.send_error(404)
        return super().send_head()
    def guess_type(self,path):
        if str(path).lower().endswith('.png') and Path(path).is_file():
            with open(path,'rb') as f:
                if f.read(4)==b'GIF8':return 'image/gif'
        return super().guess_type(path)
    def list_directory(self,path):return self.send_error(404)
    def do_POST(self):
        if not self.valid_host() or self.headers.get('Origin')!='http://'+self.headers['Host'] or self.headers.get('X-Planmill')!='studio':return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<650000000:raise ValueError('File size is outside local limits.')
            data=self.rfile.read(n)
            if self.path=='/api/backup':return self.send_data(bundle(json.loads(data)),'application/zip')
            if self.path in ('/api/read','/api/restore'):return self.send_data(restore(data,self.path=='/api/restore'))
            if self.path=='/api/add':return self.send_data({'file':save_asset(unquote(self.headers['X-Path']),data)})
            arg=json.loads(data)
            if self.path=='/api/list':
                folders=arg['folders']
                if not all(re.fullmatch(r'(plan|project)/[a-zA-Z0-9_-]{1,100}',x) for x in folders):raise ValueError('Invalid library folder.')
                return self.send_data([p.relative_to(LIB).as_posix() for key in folders for p in sorted((LIB/key).glob('*/*')) if p.is_file() and reference.fullmatch(p.relative_to(LIB).as_posix())])
            if self.path=='/api/realism':return self.send_data(render_request(arg))
            self.send_error(404)
        except (ValueError,KeyError,zipfile.BadZipFile) as err:self.send_data({'error':str(err)[:250]})
        except Exception:self.send_data({'error':'Request incomplete. If generating, check Higgsfield history before retrying.'})

def running_studio(port):
    """Only reuse a local server that serves this build of Planmill."""
    conn = HTTPConnection('127.0.0.1', port, timeout=1)
    try:
        expected = (ROOT / 'index.html').read_bytes()
        conn.request('GET', '/index.html')
        response = conn.getresponse()
        return (response.status == 200
                and response.getheader('Content-Length') == str(len(expected))
                and response.read(len(expected)) == expected)
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()

def start_studio(port):
    os.chdir(ROOT)
    for name in ('index.html', 'engine.js'):
        if not (ROOT / name).is_file():
            raise FileNotFoundError(f'Keep Planmill Studio in its original folder with {name}.')
    class StudioServer(ThreadingHTTPServer):
        request_queue_size = 128
        allow_reuse_address = sys.platform != 'win32'
    return StudioServer(('127.0.0.1', port), Handler)

if __name__=='__main__':
    os.chdir(ROOT)
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8797)
    parser.add_argument('--open',action='store_true')
    args=parser.parse_args()
    url='http://127.0.0.1:'+str(args.port)+'/'
    if args.open and running_studio(args.port):
        print('Planmill is already running at ' + url, flush=True)
        webbrowser.open(url)
        raise SystemExit(0)
    httpd=start_studio(args.port)
    print(url,flush=True)
    if args.open:
        print('Minimize this window to keep Planmill running. Closing it stops the local server.', flush=True)
        webbrowser.open(url)
    httpd.serve_forever()
