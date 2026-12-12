"""Run against temporary storage with a stubbed AI command. No network or paid calls."""
import base64,sys,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import studio
with tempfile.TemporaryDirectory() as td:
    studio.PRIVATE=Path(td)
    studio.LIB=Path(td)/'library'
    calls=[]
    def mock(args,*unused):
        calls.append(args[:2])
        return '12 credits' if args[:2]==['generate','cost'] else '{}'
    studio.hf=mock
    data=(studio.ROOT/'plans/680677VR/01.jpg').read_bytes()
    key=studio.save_asset('project/test/Exterior/front.jpg',data)
    assert studio.save_asset(key,data)==key
    snap=studio.bundle({'version':1})
    studio.LIB=Path(td)/'restore'
    assert studio.restore(snap,True)=={'version':1}
    assert (studio.LIB/key).read_bytes()==data
    for bad in ('project/../Exterior/test.jpg','project/test/Exterior/../front.jpg','plan/test/Plan/test.txt'):
        try:studio.save_asset(bad,data)
        except ValueError:continue
        raise AssertionError(bad)
    request={'folder':'project/test','brief':'illustrative exterior','png':base64.b64encode(b'\x89PNGtest').decode()}
    response=studio.render_request(request)
    assert response['price']=='12 credits'
    assert calls==[['model','get'],['generate','cost']]
    studio.render_request(response)
    assert calls[-1]==['generate','create']
    try:studio.render_request(response)
    except ValueError:pass
    else:raise AssertionError('Repeated quote was accepted')
    print('PASS archived file recovery and simulated one-use AI quote confirmation')
