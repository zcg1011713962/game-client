import json
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ui_common import load_png

root = Path(__file__).resolve().parents[3]
folder = root / 'assets/hall/bundle/hall/mail'
for name in ('mail_detail_panel_v2', 'mail_detail_title_v2', 'mail_header_ribbon_clean', 'mail_list_panel_v2', 'mail_panel_background_v2', 'mail_title_envelope_tilted', 'mail_item_envelope_v2', 'mail_item_gift_v2', 'mail_tab_selected_v2', 'mail_tab_normal_v2'):
    image_path = folder / (name + '.png')
    meta_path = folder / (name + '.png.meta')
    if meta_path.exists():
        continue
    image = load_png(image_path)
    texture_id, frame_id = str(uuid.uuid4()), str(uuid.uuid4())
    meta = {
        'ver': '2.3.7', 'uuid': texture_id, 'importer': 'texture',
        'type': 'sprite', 'wrapMode': 'clamp', 'filterMode': 'bilinear',
        'premultiplyAlpha': False, 'genMipmaps': False, 'packable': True,
        'width': image.width, 'height': image.height, 'platformSettings': {},
        'subMetas': {name: {
            'ver': '1.0.6', 'uuid': frame_id, 'importer': 'sprite-frame',
            'rawTextureUuid': texture_id, 'trimType': 'auto', 'trimThreshold': 1,
            'rotated': False, 'offsetX': 0, 'offsetY': 0,
            'trimX': 0, 'trimY': 0, 'width': image.width, 'height': image.height,
            'rawWidth': image.width, 'rawHeight': image.height,
            'borderTop': 0, 'borderBottom': 0, 'borderLeft': 0, 'borderRight': 0,
            'subMetas': {}
        }}
    }
    meta_path.write_text(json.dumps(meta, indent=2) + '\n', encoding='utf-8')
    print(name, image.width, image.height, frame_id)
