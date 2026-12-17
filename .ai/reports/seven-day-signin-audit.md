# Seven-day sign-in Prefab audit / 七天签到预制体审计

## Completed / 已完成

- All 12 existing sign-in PNG SpriteFrames are serialized into `SevenDaySignInPopup.prefab`; 54 Sprite components use the real UUIDs from PNG metadata.
- Each day card has a separate `DimOverlay` for locked or claimed state. The claim button has a serialized Label; opening the Prefab no longer depends on runtime art loading.
- `SevenDaySignInPopup.ts` now updates data, text, and state only. Chinese label strings were repaired.
- Static audit: 246 objects, 54 Sprites, 83 unique PrefabInfo fileIds, valid internal references; no sign-in image remains unbound. Project prefab validator passed.

## Remaining visual review / 仍需视觉复核

- The existing source art has a different aspect ratio from several target nodes, especially Day 7, StatusBackground, and ClaimButton. `CUSTOM` sizing can visibly stretch the gold border. Keep these as visual findings until the assets or nine-slice borders are corrected.
- `Mask` is still an empty node. It does not dim the hall or block touches.
- No Cocos Editor screenshot with the same state and resolution was captured in this audit, so pixel-level comparison against the high fidelity reference is pending.

## Editor comparison, 2026-12-05

Compared the Cocos Creator 2.4.11 Prefab editor view with `.ai/prototypes/slots-seven-day-signin-high-fi.png`. The editor preview used the serialized sample state (Day 3 available). Reward values differ by design: the Prefab shows configured server sample values, while the visual reference uses illustrative numbers.

| Priority | Prefab node / asset | Observed difference | Measurement and next action |
| --- | --- | --- | --- |
| P0 | `Panel/Background` / `signin_panel_bg` | Main frame is opaque warm brown with heavier gold trim; the reference uses a darker burgundy interior and a lighter, more spacious frame. | Existing art differs from the approved visual reference; geometry adjustments alone cannot make it match. Rework the source asset or use approved layered source art. |
| P0 | `Panel/StatusBackground` / `signin_status_bg` | Status plate appears as a thin gold line rather than a rounded dark-red plaque. | PNG 2172x724 (3:1), node 550x72 (7.64:1). Prepare a matching-ratio plate or verified nine-slice; keep the status label centered over it. |
| P0 | `DayItem07` / `signin_day_card` | Day 7 is a horizontally stretched copy of the short card. | PNG 3:1, node 690x136 (5.07:1). Use a dedicated wide card or a verified nine-slice with the same border thickness. |
| P0 | `TodayBadge` / `signin_today_badge` | Day 3 badge looks like a narrow blank gold strip; the reference has a prominent readable yellow badge. | PNG 2148x732 (2.93:1), node 142x52 (2.73:1). Check alpha bounds, badge text order and contrast; inspect at runtime in both languages. |
| P1 | `Panel/Header/Decoration` and `TitleLabel` | Crown and title overlap; title is much smaller and less prominent than the reference. | Decoration node 430x120 at y=94; title 530x76 at y=0. Separate crown and headline regions and recheck layering. |
| P1 | `DayItem01`?`DayItem06` / `signin_day_card` | Cards are flatter, darker red, with dense coin/icon placement. The reference uses warm brown cards, larger amounts, laurel detail and more breathing room. | PNG 3:1, node 330x136 (2.43:1), so border art stretches. Align card proportions and inset labels/coin. |
| P1 | `ClaimButton` | Button is narrower and visually lower-impact than the reference. | Node 560x104, PNG 3:1 (target 5.38:1). A matching-ratio gold button should occupy more of the panel width. |
| P1 | `Mask` | Editor preview has no dimmed hall behind the popup. | Node has no Sprite/opacity material or input-blocking component; validate in a hall runtime screenshot. |
| P2 | `ClaimedMark`, `LockedMark`, `AvailableGlow` | Mark art does not match the high-fidelity design; the available glow washes over Day 3 amount in the editor view. | Inspect source alpha and sibling order. Place glow behind reward text and use simpler tick/lock silhouettes. |

This is a visual audit, not a pixel-diff pass: the reference includes a full hall composition, while the observed image is a standalone Prefab editor view. Recheck after art/geometry corrections using a same-resolution hall screenshot in the same sign-in state.

## Correction pass, 2026-12-05

- Added project assets: `signin_panel_bg_v2`, `signin_status_bg_v2`, `signin_day_card_v2`, `signin_day7_card`, `signin_claim_button_v2`, `signin_claimed_v2`, `signin_locked_v2`, and `signin_mask`. New artwork is generated from the approved reference style, not claimed to be lossless source extraction. Original files remain available.
- `SevenDaySignInPopup.prefab` now binds these assets directly. The old separate title decoration is hidden because the new panel already contains the crown.
- Target ratios: panel 820x1260 against 1012x1555 source; status 470x90 against 2137x405 source; standard card 350x150 against 1915x821 source; wide Day 7 720x150 against 2172x450 source; claim button 620x145 against 2172x520 source. These are close to uniform scaling.
- The panel uses a uniform 1.06 scale. Title, status, list and claim button positions were adjusted to separate the crown and reserve bottom space. AvailableGlow now renders behind card text. Mask has a semi-transparent Sprite and blocks mask touch propagation in script.
- Editor preview after the first resource swap showed the revised burgundy panel, full-height status plaque, native wide Day 7 card and larger claim button. The later title/vertical-position and check/lock asset changes passed static validation but still require a fresh Cocos import and same-state editor screenshot.
- Remaining visual limitation: the approved reference is a flattened composition; some stylized letter treatment and the corner Today badge are approximated with editable Cocos Labels and existing badge art. Verify Chinese and English runtime text, claimed/locked states and hall background dimming in a 1080x1920 preview.

## Runtime screenshot review, 2026-12-05 / 运行截图复核

用户提供的运行截图显示当前为第 2 天可领取；高保真图展示第 3 天可领取，奖励数值也只是示意。这些数据差异不能算作视觉缺陷，复核时要用同一天和同一语言状态。

| Priority | Difference / 差异 | Correction / 修正方向 |
| --- | --- | --- |
| P0 | 高保真图以中文金色浮雕标题和装饰麦穗为视觉中心；运行图是大号英文平面标题，缺少两侧装饰，顶部留白和层级明显不同。 | 将标题拆成独立可本地化 Label、金色装饰底图和左右麦穗；分别检查中英文宽度。 |
| P0 | 参考图的普通卡片是暖棕金材质；运行图是统一暗红卡片。已领取、今日、未解锁三种卡片区分不足。 | 为三种状态建立明确的卡片底色、亮度和图层；今日卡使用金色边缘与可控光束，已领取和未解锁分别处理。 |
| P0 | 运行图 Today 角标文字很暗，光束出现白色中心并盖住奖励内容；参考图角标清晰，金色光效局限在今日卡内。 | 重新裁切或制作无字角标，使用深色或金色高对比 Label；光束放在文字和金币下层，裁剪到卡片。 |
| P1 | 运行图金币图标偏小且位置靠左下，奖励文字与金币未构成统一视觉组；参考图金币更饱满，奖励数值更突出。 | 将金币与数值作为同一内容区，以卡片宽度比例设定位置和尺寸；第 7 天单独布局。 |
| P1 | 运行图关闭按钮贴近顶框，状态条、卡片和底部按钮整体更密；参考图各段有更明确的间距。 | 在 1080×1920 同尺寸截图上标定各节点坐标后修改 Prefab。 |
| P1 | 高保真图背景是暗化且虚化的 Slots 大厅，运行图仍透出高亮大厅元素，干扰弹窗。 | 检查 Mask 的实际覆盖、遮罩强度和弹窗层级；需要虚化时单独实现并复核性能。 |

下一轮先固定相同的语言、日期状态和 1080×1920 截图，再制作状态分层素材并调整 Prefab。当前已确认：只靠现有节点坐标微调无法达到高保真图的材质和层次。

### Button and icon proportions / 按钮与图标比例补充

Prefab 源文件当前节点尺寸：`ClaimButton` 620×145、`CloseButton` 68×68、七天 `RewardIcon` 均为 110×98、`ClaimedMark` 与 `LockedMark` 均为 66×66、`TodayBadge` 155×55。尺寸是节点矩形，仍需检查 PNG 的透明留白与运行时可见像素边界。

- 领取按钮：运行图里按钮的整体宽度占面板比例与参考图接近，但高度、上下留白、文字占比和高光形态不同。应对比按钮可见金边，不仅对比节点宽高；不要直接按截图像素缩放整张 PNG。
- 关闭按钮：运行图在右上角显得偏小且贴近外框；参考图是更醒目的圆形红金按钮，并与标题区域有内边距。需要按可见圆环直径及右上安全边距校准。
- 金币图标：运行图在每张卡左下形成密集小块，参考图金币与奖励数值是横向排列、位置更居中；应分别量化可见图标宽高、与文字的间距、与卡片边界的内边距。第 7 天金币需要独立尺寸和位置。
- 勾选和锁：运行图勾选、锁占卡片右上角的视觉面积偏大，且锁图标与背景亮度接近；参考图的标记更简洁，状态层次更清楚。需要按卡片高的比例统一尺寸，并测试三种状态。
- Today 角标：节点 155×55，但运行图文字和底图视觉尺寸不匹配，且覆盖卡片金边。应先检查图片 Alpha 可见边界，再调整文字居中、前后层级与角标位置。

下一轮视觉验收需要同分辨率、同语言和同签到日的完整截图。先形成可见像素尺寸表，再修改节点和素材；Prefab 节点数值本身不足以判断视觉比例。

### Alpha bounds and node correction / Alpha 边界及节点修正

按 PNG Alpha > 8 测得：关闭图标可见 947×960 / 1536×1024；金币可见 819×825 / 1536×1024；勾选可见 1142×1162 / 1254×1254；锁可见 834×1126 / 1254×1254；Today 角标可见 2079×486 / 2148×732。原节点宽高不能直接代表这些图的可见宽高。

据此将 Prefab 的 CloseButton 由 68×68 调为 112×74，使可见圆环接近正圆；RewardIcon 由 110×98 调为 145×97，使金币可见区域接近正方形，并将普通卡内 x 从 -108 调到 -87、第 7 天从 -185 调到 -155。ClaimedMark/LockedMark 由 66×66 调为 56×56；TodayBadge 由 155×55 调为 170×68。ClaimButton 的 Alpha 可见区域为 2111×507 / 2172×520，现有 620×145 的可见宽度已接近目标，暂未改动。Prefab 与编码静态校验通过；实际运行视觉需开发者刷新编辑器后复核。
