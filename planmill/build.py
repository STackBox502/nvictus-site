from pathlib import Path
import base64
import re

root = Path(__file__).resolve().parent
src = root / 'src'
def embed(match):
    file = src / match.group(1)
    if file.suffix == '.mjs':
        return base64.b64encode(file.read_bytes()).decode('ascii')
    return file.read_text(encoding='utf-8')

# Saved-home layouts live in skills/plan-layouts/layouts/*.json (one file per plan).
import json
lay = {}
for f in sorted((root / 'skills' / 'plan-layouts' / 'layouts').glob('*.json')):
    d = json.loads(f.read_text(encoding='utf-8'))
    lay[d['id']] = d
(src / 'layoutdata.js').write_text('const LAYOUTS=' + json.dumps(lay, separators=(',', ':')) + ';\n', encoding='utf-8')

# Publisher gallery manifest (images live in plans/<ID>/ next to the published page).
gal = root / 'gallery' / 'index.json'
(src / 'gallerydata.js').write_text('const GALLERY_INDEX=' + (gal.read_text(encoding='utf-8') if gal.exists() else '{}') + ';\n', encoding='utf-8')

template = (src / 'index.template.html').read_text(encoding='utf-8')
(root / 'index.html').write_text(re.sub(r'@@([a-zA-Z./]+)@@', embed, template), encoding='utf-8')
