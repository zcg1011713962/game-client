"""Verify the exact mail list crop and write its asset quality report."""

from pathlib import Path

from ui_common import Image, alpha_bbox, crop, load_png, save_json, save_png


root = Path(__file__).resolve().parents[3]
report_dir = root / '.ai/reports/mail-list-panel'
source_path = report_dir / 'source.png'
asset_path = root / 'assets/hall/bundle/hall/mail/mail_list_panel_v2.png'
source = load_png(source_path)
asset = load_png(asset_path)
crop_rect = [20, 70, 821, 1801]
assert source.width == 841 and source.height == 1870
assert asset.width == 801 and asset.height == 1731
assert crop(source, crop_rect).rgba == asset.rgba, 'Crop pixels differ from source'

rebuilt = Image(source.width, source.height, bytearray(len(source.rgba)))
for row in range(asset.height):
    start = ((row + crop_rect[1]) * source.width + crop_rect[0]) * 4
    rebuilt.rgba[start:start + asset.width * 4] = asset.rgba[row * asset.width * 4:(row + 1) * asset.width * 4]

diff = bytearray(len(source.rgba))
source_alpha = discarded_alpha = discarded_opaque = 0
for index in range(0, len(source.rgba), 4):
    alpha = source.rgba[index + 3]
    source_alpha += alpha
    if rebuilt.rgba[index + 3] == 0 and alpha:
        discarded_alpha += alpha
        discarded_opaque += alpha >= 128
        diff[index:index + 4] = bytes((255, 0, 0, alpha))
save_png(rebuilt, report_dir / 'comparison.png', True)
save_png(Image(source.width, source.height, diff), report_dir / 'diff.png', True)

old_bytes = source.width * source.height * 4
new_bytes = asset.width * asset.height * 4
save_json({
    'version': 1,
    'canvas': [1080, 1920],
    'elements': [{
        'name': 'mail_list_panel_v2',
        'file': '../../../assets/hall/bundle/hall/mail/mail_list_panel_v2.png',
        'source_bbox': crop_rect,
        'image_size': [asset.width, asset.height],
        'content_bbox': alpha_bbox(asset),
        'node': {'path': 'MailPopup/Panel/Body/MailList/Background',
                 'width': 428.6, 'height': 907.16, 'anchor': [0.5, 0.5]},
        'spriteType': 'SIMPLE', 'sizeMode': 'CUSTOM', 'scale': [1, 1],
        'textureBytes': new_bytes,
    }],
}, report_dir / 'asset_manifest.json', True)
save_json({
    'sourceSize': [source.width, source.height],
    'cropRect': crop_rect,
    'textureSize': [asset.width, asset.height],
    'nodeSizeBefore': [450, 980],
    'nodeSizeAfter': [428.6, 907.16],
    'method': 'exact pixel crop with node-size compensation',
    'estimatedTextureBytesBefore': old_bytes,
    'estimatedTextureBytesAfter': new_bytes,
    'estimatedMemorySavingFraction': round(1 - new_bytes / old_bytes, 6),
    'pngBytesBefore': source_path.stat().st_size,
    'pngBytesAfter': asset_path.stat().st_size,
}, report_dir / 'optimization_report.json', True)
save_json({
    'retainedCropPixelsExact': True,
    'discardedOpaquePixels': discarded_opaque,
    'discardedAlphaMassFraction': round(discarded_alpha / source_alpha, 8),
    'expectedVisualChange': 'none at the compensated node size; discarded edge specks only',
    'cocosRuntimeVerified': False,
    'comparisonImage': 'comparison.png',
    'diffImage': 'diff.png',
}, report_dir / 'quality_report.json', True)
print('Exact crop verified; discarded alpha fraction:', round(discarded_alpha / source_alpha, 8))
