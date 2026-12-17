import json
from pathlib import Path

root = Path(__file__).resolve().parents[3]
path = root / 'assets/hall/bundle/prefabs/mail/MailItem.prefab'
data = json.loads(path.read_text(encoding='utf-8'))
sizes = {
    'MailItem': (390, 132), 'Background': (390, 132),
    'SelectedBackground': (390, 132), 'Content': (370, 112),
    'MailIcon': (48, 48), 'Info': (240, 96),
    'TitleLabel': (230, 45), 'TimeLabel': (230, 34),
    'RewardIcon': (34, 34), 'ArrowIcon': (18, 27),
}
positions = {
    'MailIcon': (-163, 0), 'Info': (5, 0),
    'TitleLabel': (0, 20), 'TimeLabel': (0, -22),
    'RightArea': (157, 0), 'RewardIcon': (-15, 0), 'ArrowIcon': (21, 0),
}
for item in data:
    if item.get('__type__') != 'cc.Node':
        continue
    name = item.get('_name')
    if name in sizes:
        item['_contentSize']['width'], item['_contentSize']['height'] = sizes[name]
    if name in positions:
        item['_trs']['array'][0:2] = positions[name]
    if name == 'RedDot':
        item['_contentSize']['width'] = 18
        item['_contentSize']['height'] = 18
        item['_trs']['array'][0:2] = [-143, 30]
for item in data:
    if item.get('__type__') == 'cc.Label' and item.get('node'):
        node = data[item['node']['__id__']]
        if node.get('_name') == 'TitleLabel':
            item['_fontSize'], item['_lineHeight'] = 23, 28
        elif node.get('_name') == 'TimeLabel':
            item['_fontSize'], item['_lineHeight'] = 16, 20
path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
