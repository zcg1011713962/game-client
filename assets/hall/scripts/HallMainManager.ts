import HallRes from "./HallRes";
import HallGameApi, { HallBannerConfig, HallGameEntryConfig } from "./HallGameApi";
import HallGameCard, { HallGameCardData } from "./HallGameCard";
import ToastManager from "../../scripts/common/ToastManager";
import I18n from "../../scripts/i18n/I18n";
import RoyalSlotsLoader from "./RoyalSlotsLoader";

const { ccclass } = cc._decorator;

enum HallGameCategory {
    Recommend = "recommend",
    Jackpot = "jackpot",
    All = "all",
}

@ccclass
export default class HallMainManager extends cc.Component {
    private allGameCards: HallGameCardData[] = [
        { id: 1001, gameCode: "royal_slots", gameType: 3, title: "Royal Slots", desc: "", online: "", tag: "new", cover: "royal_slots_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
        { id: 1002, gameCode: "olympus_fortune", gameType: 3, title: "Olympus Fortune", desc: "", online: "", tag: "hot", cover: "olympus_fortune_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
        { id: 1003, gameCode: "dragon_cash", gameType: 3, title: "Dragon Cash", desc: "", online: "", tag: "hot", cover: "dragon_cash_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
        { id: 1004, gameCode: "lucky_toad", gameType: 3, title: "Lucky Toad", desc: "", online: "", tag: "", cover: "lucky_toad_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
        { id: 1005, gameCode: "cleopatra_slots", gameType: 3, title: "Cleopatra Slots", desc: "", online: "", tag: "", cover: "cleopatra_slots_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
        { id: 1006, gameCode: "fruit_party", gameType: 3, title: "Fruit Party", desc: "", online: "", tag: "new", cover: "fruit_party_cover_clean", enabled: true, matchEnabled: false, roomEnabled: false },
    ];
    private bannerConfig: HallBannerConfig = null;
    private enterMatchHandler: (game: HallGameCardData) => void = null;
    private selectedCategory: HallGameCategory = HallGameCategory.Recommend;
    private bannerIndex = 0;
    private bannerFrames: cc.SpriteFrame[] = [];
    private bannerTimer: any = null;
    private royalCard: HallGameCard = null;
    private taskPanelBaseX: number = null;
    private taskToggleInitialized = false;

    public init(enterMatchHandler?: (game: HallGameCardData) => void): void {
        this.enterMatchHandler = enterMatchHandler || null;
        cc.systemEvent.on("LOCALE_CHANGED", this.refreshLocalView, this);
        this.refreshLocalView();
        this.loadRemoteConfig();
        this.initBannerCarousel();
    }

    protected onDestroy(): void {
        cc.systemEvent.off("LOCALE_CHANGED", this.refreshLocalView, this);
        if (this.bannerTimer != null) {
            clearInterval(this.bannerTimer);
            this.bannerTimer = null;
        }
    }

    private refreshLocalView(): void {
        this.translateStaticLabels();
        this.refreshTaskArea();
        this.refreshBanner();
        this.refreshTabs();
        this.refreshGameList();
        this.translateStaticLabels();
    }

    private translateStaticLabels(): void {
        const textMap: { [key: string]: string } = {
            "本周推荐": "hall.weeklyRecommend",
            "立即开始": "hall.startNow",
            "签到领好礼": "hall.signReward",
            "在线领奖励": "hall.onlineReward",
            "每日签到": "hall.dailySign",
            "每日奖励": "hall.dailyReward",
            "Slots": "hall.slots",
            "Coming soon": "hall.comingSoon",
            "敬请期待": "hall.comingSoon",
        };
        const labels = this.node.getComponentsInChildren(cc.Label);
        labels.forEach(label => {
            const key = textMap[label.string];
            if (key) label.string = I18n.t(key);
        });
        [
            "GameTabBar/FeaturedButton/Label",
            "GameTabBar/JackpotButton/Label",
            "GameTabBar/AllButton/Label",
            "GameTabBar/ViewAllButton/Label",
        ].forEach(path => this.centerLabel(path));
    }

    private centerLabel(path: string): void {
        const node = this.find(path);
        if (!node) return;
        const label = node.getComponent(cc.Label);
        if (!label) return;
        const parent = node.parent;
        if (parent && parent.width > 0) {
            node.width = parent.width;
        }
        label.horizontalAlign = cc.Label.HorizontalAlign.CENTER;
        label.verticalAlign = cc.Label.VerticalAlign.CENTER;
        node.anchorX = 0.5;
        node.anchorY = 0.5;
        node.x = 0;
        node.y = 0;
        I18n.fitLabel(label);
    }

    private async loadRemoteConfig(): Promise<void> {
        try {
            const res = await HallGameApi.list();
            if (!cc.isValid(this.node)) {
                return;
            }

            if (!res || res.code !== 0 || !res.data) {
                cc.warn("大厅游戏配置加载失败，使用本地默认配置", res && res.msg);
                return;
            }

            cc.log("[HallGameApi] game list response", JSON.stringify(res.data.games || []));

            this.applyRemoteConfig(res.data.banner, res.data.games || []);
            this.refreshLocalView();
        } catch (e) {
            cc.warn("大厅游戏配置请求异常，使用本地默认配置", e);
        }
    }

    private applyRemoteConfig(banner: HallBannerConfig, games: HallGameEntryConfig[]): void {
        this.bannerConfig = banner || null;

        cc.log("[HallGameApi] apply games", games.map(item => ({
            gameId: item.gameId,
            gameCode: item.gameCode,
            gameName: item.gameName,
            title: item.title,
            coverAsset: item.coverAsset,
        })));

        if (games.length === 0) {
            return;
        }

        this.allGameCards = games.map(item => ({
            id: item.gameId,
            gameCode: item.gameCode,
            gameType: this.normalizeGameType(item),
            title: item.title || item.gameName || "敬请期待",
            desc: item.subtitle || "",
            online: this.formatOnline(item.onlineCount),
            tag: this.normalizeTag(item.tag),
            cover: item.coverAsset || "",
            bgAsset: item.bgAsset,
            buttonAsset: item.buttonAsset,
            enabled: item.enabled === true || Number(item.enabled) === 1,
            matchEnabled: item.matchEnabled === true || Number(item.matchEnabled) === 1,
            roomEnabled: item.roomEnabled === true || Number(item.roomEnabled) === 1,
        }));
    }


    private refreshTaskArea(): void {
        this.bindTaskPanelToggle();
        this.bindTouch("TaskArea/ExpandPanel/ActivityList/SignInItem", () => {
            cc.systemEvent.emit("HALL_SIGN_IN_CLICK");
        });
    }

    /** Synchronize the task panel and the collapsed/expanded arrow sprites. */
    private updateTaskToggle(expanded?: boolean): void {
        const panel = this.find("TaskArea/ExpandPanel");
        const background = this.find("TaskArea/ToggleButton/Background");
        const left = this.find("TaskArea/ToggleButton/ArrowIcon/Left");
        const right = this.find("TaskArea/ToggleButton/ArrowIcon/Right");
        if (!panel) return;

        const isExpanded = expanded === undefined ? panel.active : expanded;
        if (this.taskPanelBaseX === null) {
            this.taskPanelBaseX = panel.x;
        }

        panel.stopAllActions();
        const hiddenX = this.taskPanelBaseX + Math.max(panel.width, 120);
        // Initial state is applied immediately; subsequent changes animate.
        if (!this.taskToggleInitialized) {
            panel.active = isExpanded;
            panel.x = isExpanded ? this.taskPanelBaseX : hiddenX;
            panel.opacity = isExpanded ? 255 : 0;
            this.taskToggleInitialized = true;
        } else {
            panel.active = true;
            panel.x = isExpanded ? hiddenX : this.taskPanelBaseX;
            panel.opacity = isExpanded ? 0 : 255;
            cc.tween(panel)
                .to(0.25, {
                    x: isExpanded ? this.taskPanelBaseX : hiddenX,
                    opacity: isExpanded ? 255 : 0,
                }, { easing: "quadOut" })
                .call(() => {
                    panel.active = isExpanded;
                })
                .start();
        }
        if (background) background.active = !isExpanded;
        if (left) left.active = isExpanded;
        if (right) right.active = !isExpanded;
    }

    private bindTaskPanelToggle(): void {
        const toggle = this.find("TaskArea/ToggleButton");
        const background = this.find("TaskArea/ToggleButton/Background");
        const panel = this.find("TaskArea/ExpandPanel");
        if (!toggle || !panel) return;

        const onToggle = (event: cc.Event.EventTouch) => {
            event.stopPropagation();
            this.updateTaskToggle(!panel.active);
        };
        toggle.targetOff(this);
        toggle.on(cc.Node.EventType.TOUCH_END, onToggle, this);
        // Background is the actual hit area in the prefab. Bind it as well so
        // clicks are handled even when the parent node does not receive the
        // bubbled touch event in the current Cocos input configuration.
        if (background) {
            background.targetOff(this);
            background.on(cc.Node.EventType.TOUCH_END, onToggle, this);
        }

        // The task list starts collapsed every time the hall is opened.
        this.updateTaskToggle(false);
    }

    private refreshBanner(): void {
        if (this.bannerConfig) {
            this.setLabelText("BannerArea/HallBanner/TagLabel", this.bannerConfig.tagText || "");
            this.setLabelText("BannerArea/HallBanner/TitleLabel", this.bannerConfig.title || "");
            this.setLabelText("BannerArea/HallBanner/SubTitleLabel", this.bannerConfig.subtitle || "");
            this.setLabelText("BannerArea/HallBanner/OnlineLabel", this.formatOnline(this.bannerConfig.onlineCount));
            this.setSprite("BannerArea/HallBanner/Background", this.bannerConfig.bgAsset);
        }

        this.setLabelColor("BannerArea/HallBanner/TagLabel", new cc.Color(255, 255, 255));
        this.setLabelColor("BannerArea/HallBanner/TitleLabel", new cc.Color(255, 255, 255));
        this.setLabelColor("BannerArea/HallBanner/SubTitleLabel", new cc.Color(255, 230, 80));
        this.setLabelColor("BannerArea/HallBanner/OnlineLabel", new cc.Color(220, 235, 230));

        const playButton = this.find("BannerArea/HallBanner/PlayButton");
        if (playButton) playButton.active = true;
        this.renderBannerFrame();
    }

    private async initBannerCarousel(): Promise<void> {
        try {
            await HallRes.instance.loadBannerContentImg();
            const map = HallRes.instance.bannerContentImgMap;
            const preferred = ["ContentImage", "ContentImage_Queen777", "ContentImage_Dragon777", "ContentImage_RoyalLion",
                "ContentImage_DragonFortune", "ContentImage_LuckyPhoenix", "ContentImage_EgyptianGold",
                "ContentImage_PirateTreasure", "ContentImage_FancyFruits"];
            this.bannerFrames = preferred.map(name => map[name]).filter(frame => !!frame);
            if (this.bannerFrames.length === 0) {
                this.bannerFrames = Object.keys(map).sort().map(name => map[name]);
            }
            this.bannerIndex = 0;
            this.renderBannerFrame();
            this.bindTouch("BannerArea/HallBanner/ArrowLeft", () => this.switchBanner(-1));
            this.bindTouch("BannerArea/HallBanner/ArrowRight", () => this.switchBanner(1));
            if (this.bannerFrames.length > 1) {
                this.bannerTimer = setInterval(() => this.switchBanner(1), 5000);
            }
        } catch (e) {
            cc.warn("Banner轮播资源加载失败", e);
        }
    }

    private switchBanner(offset: number): void {
        if (this.bannerFrames.length < 2) return;
        this.bannerIndex = (this.bannerIndex + offset + this.bannerFrames.length) % this.bannerFrames.length;
        this.renderBannerFrame();
    }

    private renderBannerFrame(): void {
        const node = this.find("BannerArea/HallBanner/ContentImage");
        const sprite = node && node.getComponent(cc.Sprite);
        if (sprite && this.bannerFrames[this.bannerIndex]) {
            sprite.spriteFrame = this.bannerFrames[this.bannerIndex];
        }
        ["Dot1", "Dot2", "Dot3"].forEach((dot, index) => {
            const item = this.find(`BannerArea/HallBanner/PageIndicator/${dot}`);
            if (item) {
                item.active = true;
                const selected = index === (this.bannerIndex % 3);
                const sprite = item.getComponent(cc.Sprite);
                if (sprite) {
                    const frameName = selected ? "Dot1" : "Dot2";
                    const frame = HallRes.instance.centerImgMap[frameName];
                    if (frame) sprite.spriteFrame = frame;
                }
            }
        });
    }

    private refreshTabs(): void {
        const imgMap = HallRes.instance.centerImgMap;
        this.setSprite("GameTabBar/FeaturedButton", "featured_button", imgMap);
        this.setSprite("GameTabBar/JackpotButton", "jackpot_button", imgMap);
        this.setSprite("GameTabBar/AllButton", "all_button", imgMap);
        this.setSprite("GameTabBar/ViewAllButton", "view_all_button", imgMap);
        this.refreshTab("GameTabBar/FeaturedButton", this.selectedCategory === HallGameCategory.Recommend);
        this.refreshTab("GameTabBar/JackpotButton", this.selectedCategory === HallGameCategory.Jackpot);
        this.refreshTab("GameTabBar/AllButton", this.selectedCategory === HallGameCategory.All);

        this.setLabelColor("GameTabBar/ViewAllButton/Label", new cc.Color(235, 240, 255));

        this.bindTouch("GameTabBar/FeaturedButton", () => this.selectCategory(HallGameCategory.Recommend));
        this.setLabelText("GameTabBar/FeaturedButton/Label", I18n.t("hall.recommend"));
        this.setLabelText("GameTabBar/JackpotButton/Label", I18n.t("hall.jackpot"));
        this.setLabelText("GameTabBar/AllButton/Label", I18n.t("hall.all"));
        this.setLabelText("GameTabBar/ViewAllButton/Label", I18n.t("hall.viewAll"));
        this.bindTouch("GameTabBar/JackpotButton", () => this.selectCategory(HallGameCategory.Jackpot));
        this.bindTouch("GameTabBar/AllButton", () => this.selectCategory(HallGameCategory.All));
        this.bindTouch("GameTabBar/ViewAllButton", () => ToastManager.show("更多游戏敬请期待"));
    }

    private refreshTab(path: string, selected: boolean): void {
        this.setLabelColor(`${path}/Label`, selected ? new cc.Color(255, 255, 255) : new cc.Color(205, 210, 230));
    }

    private refreshGameList(): void {
        const content = this.findGameListContent();
        if (!content || !HallRes.instance.hallGameCardPrefab) {
            cc.warn("大厅游戏列表容器或卡片预制体缺失");
            return;
        }

        content.removeAllChildren();
        this.royalCard = null;
        this.getVisibleGameCards().forEach(data => {
            const node = cc.instantiate(HallRes.instance.hallGameCardPrefab);
            node.parent = content;
            const comp = node.getComponent(HallGameCard) || node.addComponent(HallGameCard);
            comp.init(data, clickedData => this.enterGame(clickedData));
            if (data.gameCode === "royal_slots") this.royalCard = comp;
        });
    }

    private selectCategory(category: HallGameCategory): void {
        if (this.selectedCategory === category) {
            return;
        }

        this.selectedCategory = category;
        this.refreshTabs();
        this.refreshGameList();
    }

    private getVisibleGameCards(): HallGameCardData[] {
        if (this.selectedCategory === HallGameCategory.All) {
            return this.allGameCards;
        }

        if (this.selectedCategory === HallGameCategory.Jackpot) {
            return this.allGameCards.filter(item => item.gameType === 2);
        }

        const recommendCards = this.allGameCards.filter(item => item.enabled || !!item.tag);
        return recommendCards.length > 0 ? recommendCards : this.allGameCards;
    }

    private findGameListContent(): cc.Node {
        return this.find("GameList/ScrollView/Content") || this.find("GameList/Content");
    }

    private enterMatch(game: HallGameCardData): void {
        if (this.enterMatchHandler) {
            this.enterMatchHandler(game);
        }
    }

    private enterGame(game: HallGameCardData): void {
        if (game && game.gameCode === "royal_slots" && game.enabled) {
            const card = this.royalCard;
            const loading = I18n.getLocale() === "zh-CN" ? "加载中…" : I18n.getLocale() === "ja-JP" ? "読込中…" : "Loading...";
            const retry = I18n.getLocale() === "zh-CN" ? "点击重试" : I18n.getLocale() === "ja-JP" ? "再試行" : "Tap to retry";
            if (card && cc.isValid(card.node)) card.setDownloadStatus(loading);
            RoyalSlotsLoader.open((loaded, total) => {
                if (card && cc.isValid(card.node)) {
                    card.setDownloadStatus(total > 0 ? `${Math.floor(loaded * 100 / total)}%` : loading);
                }
            }).catch(error => {
                cc.error("Royal Slots bundle load failed", error);
                if (card && cc.isValid(card.node)) card.setDownloadStatus(retry);
                ToastManager.show(I18n.t("toast.network"));
            });
            return;
        }
        if (game && game.id === 2) {
            this.enterMatch(game);
            return;
        }

        if (!game || !game.enabled || game.matchEnabled === false) {
            ToastManager.show("敬请期待");
            return;
        }

        this.enterMatch(game);
    }

    private formatOnline(count: number): string {
        return I18n.t("hall.online", count || 0);
    }

    private normalizeTag(tag: string): "hot" | "new" | "" {
        if (tag === "hot" || tag === "new") {
            return tag;
        }
        return "";
    }

    private normalizeGameType(item: HallGameEntryConfig): number {
        if (item.gameType != null) {
            return Number(item.gameType);
        }
        return item.matchEnabled === true ? 2 : 1;
    }

    private setSprite(path: string, assetName: string): void {
        if (!assetName) {
            return;
        }

        const node = this.find(path);
        if (!node) {
            return;
        }

        const sprite = node.getComponent(cc.Sprite);
        const frame = HallRes.instance.centerImgMap[assetName];
        if (!sprite || !frame) {
            cc.warn(`大厅配置图片缺失: ${path} -> ${assetName}`);
            return;
        }

        sprite.spriteFrame = frame;
    }

    private setLabelText(path: string, text: string): void {
        const node = this.find(path);
        if (!node) {
            return;
        }

        const label = node.getComponent(cc.Label);
        if (!label) {
            return;
        }

        label.string = text || "";
    }

    private bindTouch(path: string, handler: () => void): void {
        const node = this.find(path);
        if (!node) {
            return;
        }
        node.targetOff(this);
        node.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
            event.stopPropagation();
            handler();
        }, this);
    }

    private setLabelColor(path: string, color: cc.Color): void {
        const node = this.find(path);
        if (!node) {
            return;
        }

        const label = node.getComponent(cc.Label);
        if (!label) {
            return;
        }

        node.color = color;
    }

    private find(path: string): cc.Node {
        return cc.find(path, this.node);
    }
}
