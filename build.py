from pathlib import Path
import json, hashlib
root = Path(__file__).resolve().parent
def read(name):
    return (root/'src'/name).read_text(encoding='utf8')
manifest = read('manifest.json')
info = json.loads(manifest)
ref = info['referenceData'][0]
prototype = root/ref['source']
if not prototype.exists():
    prototype = root.parent/ref['source']
if not prototype.is_file():
    print('Historical prototype absent. Source hash not checked. Using bundled manifest constants.')
elif hashlib.sha256(prototype.read_bytes()).hexdigest() != ref['sha256']:
    raise ValueError('Prototype reference hash mismatch')
page = read('page.html').replace('/*CSS*/',read('style.css')).replace('/*APP*/',
    "'use strict';\nconst manifest="+manifest+";\n"+read('engine.js')+read('workspace.js')+read('ui.js'))
# Keep the notice with the standalone distribution.
licence = (root/'LICENSE').read_text(encoding='utf8')
page = page.replace('<!doctype html>', '<!doctype html>\n<!--\n' + licence + '\n-->', 1)
(root/(info['toolId']+'.html')).write_text(page, encoding='utf8')
