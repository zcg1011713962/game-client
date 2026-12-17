import HallRes from "./HallRes";
import ToastManager from "../../scripts/common/ToastManager";
import I18n from "../../scripts/i18n/I18n";

const { ccclass } = cc._decorator;

export interface HallGameCardData {
    id: number;
    gameCode?: string;
    gameType?: number;
    title: string;
    desc: string;
    online: string;
    tag: "hot" | "new" | "";
    cover: string;
    bgAsset?: string;
    buttonAsset?: string;
    enabled: boolean;
    matchEnabled?: boolean;
    roomEnabled?: boolean;
}

@ccclass
export default class HallGameCard extends cc.Component {
    private data: HallGameCardData = null;
    private clickHandler: (data: HallGameCardData) => void = null;

    public setDownloadStatus(text: string): void {
        const overlay = this.node.getChildByName("DownloadOverlay");
        if (!overlay) return;
        overlay.active = !!text;
        const status = overlay.getChildByName("StatusLabel");
        const label = status && status.getComponent(cc.Label);
        if (label) label.string = text;
    }

    public init(data: HallGameCardData, clickHandler: (data: HallGameCardData) => void): void {
        this.data = data;
        this.clickHandler = clickHandler;

        this.setupLayout();
        this.refreshView();
        this.bindClick();
        this.setDownloadStatus("");
    }

    private setupLayout(): void {
        this.ensureSize(this.node, 300, 330);
        this.ensureNodeSize("Background", 300, 330);
        this.ensureNodeSize("CoverImage", 300, 225);
        this.ensureNodeSize("TagLabel", 86, 44);
        this.ensureNodeSize("NameArea/FavoriteButton", 58, 58);
        this.ensureNodeSize("ComingSoonMask", 300, 330);

        this.setPositionIfZero("CoverImage", 0, 40);
        this.setPositionIfZero("TagLabel", -100, 150);
        this.setPositionIfZero("NameArea/NameLabel", -15, 0);
        this.setPositionIfZero("DescLabel", 0, -135);
        this.setPositionIfZero("OnlineGroup", 0, -178);
        this.setPositionIfZero("NameArea/FavoriteButton", 112, 0);
        this.setPositionIfZero("ComingSoonMask", 0, 0);

        const onlineGroup = this.node.getChildByName("OnlineGroup");
        if (onlineGroup) {
            this.ensureSize(onlineGroup, 150, 32);
            const dot = onlineGroup.getChildByName("Dot");
            if (dot) {
                this.ensureSize(dot, 16, 16);
                this.setPositionIfZero("OnlineGroup/Dot", -58, 0);
            }
            this.setPositionIfZero("OnlineGroup/OnlineLabel", 12, 0);
        }
    }

    private refreshView(): void {
        const imgMap = HallRes.instance.centerImgMap;
        const isRoyalSlots = this.data.cover === "royal_slots_cover" || this.data.cover === "royal_slots_cover_clean";
        ["Background"].forEach(path => {
            const node = this.findNode(path);
            if (node) node.active = !isRoyalSlots;
        });
        this.setSprite("Background", this.data.bgAsset || "", imgMap);
        this.setSprite("CoverImage", this.data.cover, imgMap);
        const coverNode = this.findNode("CoverImage");
        if (coverNode) coverNode.zIndex = 0;
        const frameNode = this.findNode("Frame");
        if (frameNode) frameNode.zIndex = 10;
        this.setSprite("TagLabel", this.data.tag === "hot" ? "hall_tag_hot" : this.data.tag === "new" ? "hall_tag_new" : "", imgMap);
        this.setSprite("OnlineGroup/Dot", "hall_online_dot", imgMap);
        const nameAreaNode = this.findNode("NameArea");
        const nameBackgroundNode = this.findNode("NameArea/NameBackground");
        if (nameAreaNode) {
            nameAreaNode.active = true;
            nameAreaNode.zIndex = -10;
        }
        if (nameBackgroundNode) {
            nameBackgroundNode.active = true;
            nameBackgroundNode.zIndex = 0;
        }
        this.setSprite("NameArea/NameBackground", "game_card_name_background_clean", imgMap);
        this.setSprite("NameArea/FavoriteButton", this.data.enabled ? (this.data.buttonAsset || "hall_btn_start_small") : "", imgMap);
        const tagNode = this.findNode("TagLabel");
        if (tagNode) tagNode.zIndex = 30;
        this.setSprite("ComingSoonMask", "", imgMap);
        if (isRoyalSlots) {
            ["Background"].forEach(path => {
                const node = this.findNode(path);
                if (node) node.active = false;
            });
            const nameBackground = this.findNode("NameBackground");
            if (nameBackground) nameBackground.active = true;
        }

        const nameArea = this.findNode("NameArea");
        const nameLabel = this.findNode("NameArea/NameLabel");
        if (nameArea) nameArea.active = true;
        if (nameLabel) {
            nameLabel.active = true;
            nameLabel.zIndex = 1;
        }
        const favoriteButton = this.findNode("NameArea/FavoriteButton");
        if (favoriteButton) favoriteButton.zIndex = 2;
        const title = this.data.title || this.data.gameCode || I18n.t("hall.slots");
        this.setLabel("NameArea/NameLabel", title === "Slots" ? I18n.t("hall.slots") : title, new cc.Color(255, 245, 220));
        cc.log("[HallGameCard] bind", {
            gameId: this.data.id,
            gameCode: this.data.gameCode,
            title,
            nameArea: !!nameArea,
            nameLabel: !!nameLabel,
            labelText: nameLabel && nameLabel.getComponent(cc.Label) ? nameLabel.getComponent(cc.Label).string : null,
            nameBackground: !!this.findNode("NameArea/NameBackground"),
        });
        this.setLabel("DescLabel", this.data.desc === "Coming soon" ? I18n.t("hall.comingSoon") : this.data.desc, new cc.Color(210, 220, 245));
        this.setLabel("OnlineGroup/OnlineLabel", this.data.online, new cc.Color(220, 235, 230));
        this.node.getComponentsInChildren(cc.Label).forEach(label => I18n.fitLabel(label));

        const tag = this.node.getChildByName("TagLabel");
        if (tag) {
            tag.active = !!this.data.tag;
        }

        const mask = this.node.getChildByName("ComingSoonMask");
        if (mask) {
            mask.active = !this.data.enabled;
            mask.opacity = 160;
        }
    }

    private bindClick(): void {
        this.node.targetOff(this);
        this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);

        const area = this.node.getChildByName("NameArea");
        const btn = area && area.getChildByName("FavoriteButton");
        if (btn) {
            btn.targetOff(this);
            btn.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
        }
    }

    private onTouchEnd(event: cc.Event.EventTouch): void {
        event.stopPropagation();
        this.onClick();
    }

    private onClick(): void {
        if (!this.data) {
            return;
        }

        if (this.data.gameCode !== "royal_slots" && this.data.id !== 2 && (!this.data.enabled || this.data.matchEnabled === false)) {
            ToastManager.show("敬请期待");
            return;
        }

        if (this.clickHandler) {
            this.clickHandler(this.data);
        }
    }

    private setSprite(path: string, name: string, imgMap: { [key: string]: cc.SpriteFrame }): void {
        const node = this.findNode(path);
        if (!node) {
            return;
        }

        if (!name) {
            node.active = false;
            return;
        }

        const sprite = node.getComponent(cc.Sprite);
        const frame = imgMap[name];
        if (!sprite || !frame) {
            return;
        }

        node.active = true;
        sprite.spriteFrame = frame;
    }

    private setLabel(path: string, text: string, color: cc.Color): void {
        const node = this.findNode(path);
        if (!node) {
            return;
        }

        const label = node.getComponent(cc.Label);
        if (!label) {
            return;
        }

        label.string = text;
        node.color = color;
    }

    private ensureNodeSize(path: string, width: number, height: number): void {
        const node = this.findNode(path);
        if (node) {
            this.ensureSize(node, width, height);
        }
    }

    private ensureSize(node: cc.Node, width: number, height: number): void {
        if (node.width <= 0) {
            node.width = width;
        }
        if (node.height <= 0) {
            node.height = height;
        }
    }

    private setPositionIfZero(path: string, x: number, y: number): void {
        const node = this.findNode(path);
        if (node && node.x === 0 && node.y === 0) {
            node.setPosition(x, y);
        }
    }

    private findNode(path: string): cc.Node {
        return cc.find(path, this.node);
    }

    protected onDestroy(): void {
        this.node.targetOff(this);

        const area = this.node.getChildByName("NameArea");
        const btn = area && area.getChildByName("FavoriteButton");
        if (btn) {
            btn.targetOff(this);
        }
    }
}
