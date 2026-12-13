"""List plan-specific evidence in a Planmill checkout without modifying files."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[3]
gallery = json.loads((root / 'gallery/index.json').read_text(encoding='utf8'))
notes = (root / 'src/visual.js').read_text(encoding='utf8')
notes = json.loads(notes.split('const visualNotes=', 1)[1].split(';\nfunction', 1)[0])
targets = [arg.upper() for arg in sys.argv[1:]] or list(gallery)
count = missing = 0
for key in targets:
    if key not in gallery:
        raise SystemExit('Unknown catalog ID ' + key)
    raw = json.loads((root / 'skills/plan-layouts/layouts' / (key+'.json')).read_text(encoding='utf8'))
    if raw.get('id') != key or not notes.get(key):
        raise SystemExit('Missing review or mismatched ID ' + key)
    items = gallery[key]
    print(key, 'trace', raw.get('w'), 'x', raw.get('d'), 'ft', raw.get('src',''))
    print('  Visual check:', notes[key])
    for kind in ['plan','elev','ext','int','photo']:
        files = [item['f'] for item in items if item['kind']==kind]
        if files:
            print(' ',kind,', '.join(files))
        elif kind in ('plan','elev','ext'):
            print(' ',kind,'unavailable')
    for item in items:
        count += 1
        file = root / item['f']
        if not file.is_file() or file.stat().st_size == 0:
            missing += 1
            print('  Missing local file', item['f'])
print(len(targets),'designs,',count,'references,',missing,'missing. Presence does not verify geometry.')
if missing:
    raise SystemExit(1)
