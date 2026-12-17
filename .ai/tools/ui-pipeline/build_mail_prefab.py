import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
target = ROOT / 'assets/hall/bundle/prefabs/mail/MailPopup.prefab'
toast = json.loads((ROOT / 'assets/resources/prefabs/ToastPrefab.prefab').read_text(encoding='utf-8'))
node_template = next(x for x in toast if x.get('__type__') == 'cc.Node')
sprite_template = next(x for x in toast if x.get('__type__') == 'cc.Sprite')
label_template = next(x for x in toast if x.get('__type__') == 'cc.Label')
button_gold = json.loads((ROOT / 'assets/hall/bundle/prefabs/common/CommonButtonGold.prefab').read_text(encoding='utf-8'))
outline_template = next(x for x in button_gold if x.get('__type__') == 'cc.LabelOutline')
data = [copy.deepcopy(toast[0])]
data[0]['name'] = 'MailPopup'
frames = {
    'panel': 'eec43fba-5e33-408c-adb9-e138fa34ee23',
    'crown': 'aabc7403-5413-414e-b721-d625b414826c',
    'headerRibbon': '9b00dfbe-d27a-459b-bc20-a575525a66a1',
    'tabSelected': 'ced2ac6c-b1df-42dd-b172-2d5618c57261',
    'tabNormal': '9e0f0e82-9ba5-48b0-b8d6-676d09726690',
    'categorySelected': '75267543-7e4b-4630-b099-23a822babbc4',
    'categoryNormal': '19d13722-0a41-46b2-9797-3ca700d90007',
    'item': '0bfc6b40-d6f4-4de0-a40d-6a086e689b7e',
    'reward': '80fc5126-baed-479f-be5a-6a34a501803b',
    'coins': 'bd71e063-e861-4d65-a356-3fe302d3182f',
    'gem': 'bd8adf53-b6d5-4a17-85e4-09ee14f7eada',
    'mailIcon': '04a2d6d4-eb96-4b08-be5b-283198fb06a4',
    'closeIcon': '6ef96173-938a-49d8-a635-b87b51c69ea4',
    'detailPanel': 'd5031db8-2bcd-48ab-8f02-1145168614ed',
    'detailTitle': '3c01df6d-ca8e-4c52-a04d-4c02afa2a483',
    'listPanel': '0633e24e-3235-4fe5-98b9-8413b95c7762',
}

def add(name, parent, x, y, w, h, frame=None, value=None, font=30, active=True):
    node = copy.deepcopy(node_template)
    node_id = len(data)
    node['_name'] = name
    node['_parent'] = {'__id__': parent} if parent is not None else None
    node['_children'] = []
    node['_components'] = []
    node['_prefab'] = None
    node['_active'] = active
    node['_contentSize']['width'] = w
    node['_contentSize']['height'] = h
    node['_trs']['array'][0:2] = [x, y]
    node['_trs']['array'][6:10] = [1, 1, 1, 1]
    data.append(node)
    if parent is not None:
        data[parent]['_children'].append({'__id__': node_id})
    if frame:
        component = copy.deepcopy(sprite_template)
        component['node'] = {'__id__': node_id}
        component['_spriteFrame'] = {'__uuid__': frames.get(frame, frame)}
        component['_sizeMode'] = 0
        component['_type'] = 0
        node['_components'].append({'__id__': len(data)})
        data.append(component)
    if value is not None:
        component = copy.deepcopy(label_template)
        component['node'] = {'__id__': node_id}
        component['_string'] = value
        component['_N$string'] = value
        component['_fontSize'] = font
        component['_lineHeight'] = font + 8
        component['_N$horizontalAlign'] = 1
        component['_N$verticalAlign'] = 1
        component['_N$overflow'] = 2
        component['_enableWrapText'] = name == 'ContentLabel'
        node['_components'].append({'__id__': len(data)})
        data.append(component)
    return node_id

root = add('MailPopup', None, 0, 0, 1080, 1920)
mask = add('Mask', root, 0, 0, 1080, 1920)
panel = add('Panel', root, 0, 0, 930, 1500)
add('Background', panel, 0, 0, 930, 1500, 'panel')
header = add('Header', panel, 0, 675, 820, 210)
add('CrownRibbon', header, 0, 38, 585, 130, 'crown')
add('TitleRibbon', header, 0, -20, 700, 166, 'headerRibbon')
add('TitleIcon', header, -190, -20, 82, 58, 'mailIcon')
title = add('TitleLabel', header, 50, -15, 360, 90, value='MAIL', font=76)
data[title]['_color'] = {'__type__': 'cc.Color', 'r': 255, 'g': 218, 'b': 101, 'a': 255}
title_label = data[data[title]['_components'][0]['__id__']]
title_label['_N$fontFamily'] = 'Georgia'
title_label['_styleFlags'] = 1
outline = copy.deepcopy(outline_template)
outline['node'] = {'__id__': title}
outline['_color'] = {'__type__': 'cc.Color', 'r': 107, 'g': 35, 'b': 15, 'a': 255}
outline['_width'] = 3
data[title]['_components'].append({'__id__': len(data)})
data.append(outline)
add('CloseButton', header, 385, 0, 72, 72, 'closeIcon')
tabs = add('CategoryTabs', panel, 0, 490, 820, 100)
for x, name, frame, label in [(-205, 'InboxTab', 'categorySelected', 'Inbox'), (205, 'SystemTab', 'categoryNormal', 'System')]:
    tab = add(name, tabs, x, 0, 390, 88, frame)
    add('Label', tab, 0, 0, 320, 60, value=label, font=34)
body = add('Body', panel, 0, -55, 850, 1040)
mail_list = add('MailList', body, -210, 0, 405, 980)
add('Background', mail_list, 0, 0, 405, 980, 'listPanel')
scroll = add('ScrollView', mail_list, 0, 0, 405, 980)
list_content = add('Content', scroll, 0, 0, 400, 980)
for index, (title, date) in enumerate([
    ('Welcome Gift', 'Jan 26, 2025'), ('Daily Bonus', 'Jan 26, 2025'),
    ('Special Event Reward', 'Jan 25, 2025'), ('Limited-Time Offer', 'Jan 25, 2025'),
    ('VIP Exclusive Gift', 'Jan 24, 2025'), ('Weekly Rewards', 'Jan 24, 2025'),
]):
    card = add('PreviewMailItem%02d' % (index + 1), list_content, 0, 390 - index * 155, 392, 142, 'item')
    add('TitleLabel', card, 0, 23, 350, 55, value=title, font=32)
    add('TimeLabel', card, 0, -32, 350, 38, value=date, font=24)
detail = add('MailDetail', body, 210, 0, 405, 980)
add('Background', detail, 0, 0, 405, 900, 'detailPanel')
add('DetailTitleDecoration', detail, 0, 380, 390, 130, 'detailTitle')
add('DetailTitleLabel', detail, 0, 380, 370, 72, value='Welcome Bonus', font=42)
add('DetailTimeLabel', detail, 0, 305, 370, 52, value='2026-10-13 14:20', font=29)
content_scroll = add('ContentScrollView', detail, 0, 155, 380, 260)
content = add('Content', content_scroll, 0, 0, 380, 260)
add('ContentLabel', content, 0, 0, 370, 250, value='Dear Player,\n\nWelcome to our Slots Casino!\nHere is your welcome bonus.', font=32)
reward_area = add('RewardArea', detail, 0, -240, 285, 250)
reward = add('CoinRewardItem', reward_area, 0, 0, 280, 240, 'reward')
add('CoinIcon', reward, 0, 45, 120, 90, 'coins')
add('AssetLabel', reward, 0, -30, 240, 42, value='Coins', font=29)
add('AmountLabel', reward, 0, -83, 240, 60, value='100,000', font=36)
claim = add('ClaimButton', detail, 0, -415, 365, 105, 'tabSelected')
add('Label', claim, 0, 0, 330, 75, value='Claim', font=44)
add('ClaimedLabel', detail, 0, -415, 330, 70, value='Claimed', active=False)
add('EmptyState', panel, 0, -80, 700, 160, value='No Mail', active=False)
add('Loading', panel, 0, -80, 700, 160, value='Loading...', active=False)
error = add('ErrorState', panel, 0, -80, 700, 160, active=False)
add('MessageLabel', error, 0, 0, 650, 100, value='Network Error')
footer = add('Footer', panel, 0, -650, 820, 120)
for x, name, value, frame in [(-275, 'DeleteReadButton', 'Delete Read', 'tabNormal'), (0, 'DeleteAllButton', 'Delete All', 'tabNormal'), (275, 'ClaimAllButton', 'Claim All', 'tabSelected')]:
    button = add(name, footer, x, 0, 245, 82, frame)
    add('Label', button, 0, 0, 220, 60, value=value, font=28)
add('CoinDecoration', panel, -395, -765, 160, 90, 'coins')
add('GemDecoration', panel, 395, -765, 145, 90, 'gem')
target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
