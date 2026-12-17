import copy
import json
from pathlib import Path

root = Path(__file__).resolve().parents[3]
path = root / 'assets/hall/bundle/prefabs/mail/MailItem.prefab'
data = json.loads(path.read_text(encoding='utf-8'))
template = next(x for x in json.loads((root / 'assets/resources/prefabs/ToastPrefab.prefab').read_text(encoding='utf-8')) if x.get('__type__') == 'cc.Label')

for node_id, value, y, size in [(15, 'Welcome Gift', 29, 48), (17, 'Jan 26, 2025', -30, 34)]:
    node = data[node_id]
    node['_contentSize']['width'] = 520
    node['_contentSize']['height'] = 60
    node['_trs']['array'][0] = 0
    node['_trs']['array'][1] = y
    if not node['_components']:
        component = copy.deepcopy(template)
        component['node'] = {'__id__': node_id}
        component['_string'] = value
        component['_N$string'] = value
        component['_fontSize'] = size
        component['_lineHeight'] = size + 8
        component['_N$horizontalAlign'] = 0
        component['_N$verticalAlign'] = 1
        component['_N$overflow'] = 2
        component['_enableWrapText'] = False
        node['_components'].append({'__id__': len(data)})
        data.append(component)
    for reference in node['_components']:
        component = data[reference['__id__']]
        if component.get('__type__') == 'cc.Label':
            component['_N$horizontalAlign'] = 0

data[14]['_contentSize']['width'] = 520
data[14]['_contentSize']['height'] = 112
data[14]['_trs']['array'][0] = 25
data[20]['_trs']['array'][0] = 350
path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
