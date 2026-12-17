import json
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ui_common import crop, load_png, save_png

root = Path(__file__).resolve().parents[3]
source = root / '.ai/prototypes/slots-mail-high-fi.png'
output = root / 'assets/hall/bundle/hall/mail'
image = load_png(source)

items = {
    'mail_header_reference_crop.png': [130, 125, 805, 285],
    'mail_detail_reference_crop.png': [414, 370, 916, 1340],
    'mail_button_gold_reference_crop.png': [630, 1370, 898, 1462],
    'mail_button_purple_reference_crop.png': [350, 1370, 615, 1462],
}

for name, box in items.items():
    path = output / name
    if not path.exists():
        part = crop(image, box)
        save_png(part, path)
        texture_id = str(uuid.uuid4())
        frame_id = str(uuid.uuid4())
        meta = {
            'ver': '2.3.7', 'uuid': texture_id, 'importer': 'texture',
            'type': 'sprite', 'wrapMode': 'clamp', 'filterMode': 'bilinear',
            'premultiplyAlpha': False, 'genMipmaps': False, 'packable': True,
            'width': part.width, 'height': part.height, 'platformSettings': {},
            'subMetas': {path.stem: {
                'ver': '1.0.6', 'uuid': frame_id, 'importer': 'sprite-frame',
                'rawTextureUuid': texture_id, 'trimType': 'auto', 'trimThreshold': 1,
                'rotated': False, 'offsetX': 0, 'offsetY': 0,
                'trimX': 0, 'trimY': 0, 'width': part.width, 'height': part.height,
                'rawWidth': part.width, 'rawHeight': part.height,
                'borderTop': 0, 'borderBottom': 0, 'borderLeft': 0, 'borderRight': 0,
                'subMetas': {}
            }}
        }
        path.with_suffix('.png.meta').write_text(json.dumps(meta, indent=2) + '\n', encoding='utf-8')
    print(name, box)
