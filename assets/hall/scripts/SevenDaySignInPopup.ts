import SevenDaySignInApi, { SignInStatus } from "./SevenDaySignInApi";
import ToastManager from "../../scripts/common/ToastManager";
import I18n from "../../scripts/i18n/I18n";

const { ccclass } = cc._decorator;

@ccclass
export default class SevenDaySignInPopup extends cc.Component {
    private activityId = 1001;
    private claiming = false;
    private lastStatus: SignInStatus = null;

    protected onLoad(): void {
        const mask = cc.find("Mask", this.node);
        if (mask) {
            for (const type of [cc.Node.EventType.TOUCH_START, cc.Node.EventType.TOUCH_MOVE,
                cc.Node.EventType.TOUCH_END, cc.Node.EventType.TOUCH_CANCEL]) {
                mask.on(type, (event: cc.Event.EventTouch) => event.stopPropagation(), this);
            }
        }
        this.bindTouch("Panel/Header/CloseButton", () => this.hide());
        this.bindTouch("Panel/ClaimButton", () => this.claim());
        cc.systemEvent.on("LOCALE_CHANGED", this.refreshLabels, this);
    }

    protected onDestroy(): void {
        cc.systemEvent.off("LOCALE_CHANGED", this.refreshLabels, this);
    }

    public async show(activityId: number = 1001): Promise<void> {
        this.activityId = activityId;
        this.node.active = true;
        await this.refresh();
    }

    public hide(): void {
        this.node.active = false;
    }

    public async refresh(): Promise<void> {
        try {
            const response = await SevenDaySignInApi.status(this.activityId);
            if (!response || response.code !== 0 || !response.data) {
                ToastManager.show("Failed to load sign-in status");
                return;
            }
            this.render(response.data);
        } catch (error) {
            cc.error("Load sign-in status failed", error);
            ToastManager.show("Network error");
        }
    }

    public async claim(): Promise<void> {
        if (this.claiming || !this.lastStatus || !this.lastStatus.canClaim) return;
        this.claiming = true;
        try {
            const response = await SevenDaySignInApi.claim(this.activityId);
            if (!response || response.code !== 0 || !response.data) {
                ToastManager.show(response && response.msg ? response.msg : "Claim failed");
                return;
            }
            this.render(response.data);
            ToastManager.show("Reward claimed", true);
        } catch (error) {
            cc.error("Claim sign-in reward failed", error);
            ToastManager.show("Network error");
        } finally {
            this.claiming = false;
        }
    }

    private render(status: SignInStatus): void {
        this.lastStatus = status;
        for (let i = 1; i <= 7; i++) {
            const item = cc.find(`Panel/DayList/DayItem0${i}`, this.node);
            if (!item) continue;
            const reward = status.rewards && status.rewards.find(value => value.day === i);
            const claimed = !!reward && reward.claimed;
            const available = !!reward && status.canClaim && status.currentDay === i;
            const locked = !claimed && !available && i > status.currentDay;
            this.setNode(item, "ClaimedMark", claimed);
            this.setNode(item, "LockedMark", locked);
            this.setNode(item, "TodayBadge", available);
            this.setNode(item, "AvailableGlow", available);
            this.setNode(item, "DimOverlay", claimed || locked);
            if (reward) this.setLabelNode(item, "RewardAmountLabel", `+${reward.amount.toLocaleString()}`);
        }
        const button = cc.find("Panel/ClaimButton", this.node);
        if (button) button.opacity = status.canClaim ? 255 : 150;
        this.refreshLabels();
    }

    private refreshLabels(): void {
        const zh = I18n.getLocale() === "zh-CN";
        this.setLabel("Panel/Header/TitleLabel", zh ? "\u4e03\u5929\u7b7e\u5230" : "Seven-Day Sign-in");
        const canClaim = !this.lastStatus || this.lastStatus.canClaim;
        const claimedToday = !!this.lastStatus && !!this.lastStatus.claimedDays
            && this.lastStatus.claimedDays.indexOf(this.lastStatus.currentDay) >= 0;
        this.setLabel("Panel/ClaimButton/Label", zh
            ? (canClaim ? "\u9886\u53d6\u5956\u52b1" : claimedToday ? "\u4eca\u65e5\u5df2\u7b7e\u5230" : "\u6682\u4e0d\u53ef\u9886\u53d6")
            : (canClaim ? "Claim Reward" : claimedToday ? "Claimed Today" : "Unavailable"));
        if (this.lastStatus) {
            this.setLabel("Panel/StatusLabel", zh
                ? `\u8fde\u7eed\u7b7e\u5230\u7b2c${this.lastStatus.currentDay}\u5929`
                : `Sign-in Day ${this.lastStatus.currentDay}`);
        }
        for (let i = 1; i <= 7; i++) {
            const item = cc.find(`Panel/DayList/DayItem0${i}`, this.node);
            if (!item) continue;
            this.setLabelNode(item, "DayLabel", zh ? `\u7b2c${i}\u5929` : `Day ${i}`);
            this.setLabelNode(item, "TodayBadge/Label", zh ? "\u4eca\u65e5\u53ef\u9886" : "Today");
        }
    }

    private setLabel(path: string, value: string): void {
        const node = cc.find(path, this.node);
        if (node) this.setLabelNode(this.node, path, value);
    }

    private setLabelNode(root: cc.Node, path: string, value: string): void {
        const node = path.indexOf("/") >= 0 ? cc.find(path, root) : root.getChildByName(path);
        const label = node && node.getComponent(cc.Label);
        if (label) label.string = value || "";
    }

    private setNode(root: cc.Node, name: string, active: boolean): void {
        const node = root.getChildByName(name);
        if (node) node.active = active;
    }

    private bindTouch(path: string, handler: () => void): void {
        const node = cc.find(path, this.node);
        if (!node) return;
        node.targetOff(this);
        node.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
            event.stopPropagation();
            handler();
        }, this);
    }
}
