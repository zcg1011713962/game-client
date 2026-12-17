import copy
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
prefab_path = ROOT / 'assets/hall/bundle/prefabs/mail/MailPopup.prefab'
template_path = ROOT / 'assets/hall/bundle/prefabs/common/CommonButtonGold.prefab'
data = json.loads(prefab_path.read_text(encoding='utf-8'))
template = json.loads(template_path.read_text(encoding='utf-8'))
outline_template = next(item for item in template if item.get('__type__') == 'cc.LabelOutline')


def node_by_name(name):
    return next((index, node) for index, node in enumerate(data)
                if node.get('__type__') == 'cc.Node' and node.get('_name') == name)


def child_label(parent_name):
    _, parent = node_by_name(parent_name)
    return next((ref['__id__'], data[ref['__id__']]) for ref in parent['_children']
                if data[ref['__id__']].get('_name') == 'Label')


def style_label(node_id, node, color, outline_color, font_size):
    node['_color'] = {'__type__': 'cc.Color', 'r': color[0], 'g': color[1], 'b': color[2], 'a': 255}
    label = next(data[ref['__id__']] for ref in node['_components']
                 if data[ref['__id__']].get('__type__') == 'cc.Label')
    label['_fontSize'] = font_size
    label['_lineHeight'] = font_size + 8
    label['_N$fontFamily'] = 'Georgia'
    label['_styleFlags'] = 1
    outline = next((data[ref['__id__']] for ref in node['_components']
                    if data[ref['__id__']].get('__type__') == 'cc.LabelOutline'), None)
    if outline is None:
        outline = copy.deepcopy(outline_template)
        outline['node'] = {'__id__': node_id}
        node['_components'].append({'__id__': len(data)})
        data.append(outline)
    outline['_color'] = {'__type__': 'cc.Color', 'r': outline_color[0],
                         'g': outline_color[1], 'b': outline_color[2], 'a': 255}
    outline['_width'] = 2


gold = (255, 224, 122)
dark_red = (105, 27, 17)
button_red = (112, 31, 12)
pale_gold = (255, 230, 160)

style_label(*node_by_name('DetailTitleLabel'), gold, dark_red, 32)
style_label(*node_by_name('AmountLabel'), gold, dark_red, 42)
style_label(*child_label('InboxTab'), button_red, pale_gold, 34)
style_label(*child_label('ClaimButton'), button_red, pale_gold, 44)
style_label(*child_label('ClaimAllButton'), button_red, pale_gold, 30)

prefab_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
