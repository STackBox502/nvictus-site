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

template = (src / 'index.template.html').read_text(encoding='utf-8')
(root / 'index.html').write_text(re.sub(r'@@([a-zA-Z./]+)@@', embed, template), encoding='utf-8')
