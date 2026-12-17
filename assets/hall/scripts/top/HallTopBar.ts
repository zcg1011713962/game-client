import UserData from "../../../scripts/login/entity/UserData";
import UIColorUtil from "../../../scripts/util/UIColorUtil";
import UIUtil from "../../../scripts/util/UIUtil";
import HallUIManager from "../HallUIManager";
import HallRes from "../HallRes";
import MailApi from "../mail/MailApi";

const { ccclass } = cc._decorator;

@ccclass
export default class HallTopBar extends cc.Component {

    private playerInfoNode: cc.Node = null;
    private coinBoxNode: cc.Node = null;
    private mailRequestVersion = 0;

    protected onLoad(): void {
        this.playerInfoNode = this.node.getChildByName("PlayerInfo");
        this.coinBoxNode = this.node.getChildByName("CoinBox");
        const legacyRoomCardBox = this.node.getChildByName("RoomCardBox");
        if (legacyRoomCardBox) {
            legacyRoomCardBox.active = false;
        }
        const emailNode = this.node.getChildByName("Email");
        if (emailNode) {
            emailNode.active = true;
            emailNode.on(cc.Node.EventType.TOUCH_END, this.mailShow, this);
            this.refreshMailSummary();
        }
        const addCoinNode = this.coinBoxNode.getChildByName("Add");

        addCoinNode.on(cc.Node.EventType.TOUCH_END, this.shopShow, this);
        cc.systemEvent.on("PAYMENT_ASSET_CHANGE", this.refresh, this);
        cc.systemEvent.on("MAIL_CHANGED", this.refreshMailSummary, this);
        this.refresh();
    }

    /**
     * 刷新顶部栏显示
     */
    public refresh() {
        const user = UserData.get();
        console.log("刷新顶部栏显示", user);
        if (!user) return;

        const nameLabelNode = this.playerInfoNode?.getChildByName("NameLabel");
        const idLabelNode = this.playerInfoNode?.getChildByName("IdLabel");
        const coinValNode = this.coinBoxNode?.getChildByName("CoinVal");

        UIUtil.setLabel(nameLabelNode, String(user.nickname),  UIColorUtil.NICKNAME, UIColorUtil.NICKNAME_OUTLINE, 2);
        UIUtil.setLabel(idLabelNode, `ID: ${user.userId}`, UIColorUtil.USER_ID, UIColorUtil.USER_ID_OUTLINE, 2);
        UIUtil.setLabel(coinValNode, String(user.gold), UIColorUtil.GOLD, UIColorUtil.TITLE, 1);

    }

    private shopShow(){
        HallUIManager.instance.showDepositPopup();
    }

    private mailShow(): void {
        if (HallUIManager.instance) {
            HallUIManager.instance.showMail();
        }
    }

    private async refreshMailSummary(): Promise<void> {
        const version = ++this.mailRequestVersion;
        try {
            const response = await MailApi.summary();
            if (!cc.isValid(this.node, true) || version !== this.mailRequestVersion) return;
            if (!response || response.code !== 0 || !response.data) {
                cc.warn("Mail summary request failed", response && response.msg);
                return;
            }
            const email = this.node.getChildByName("Email");
            const sprite = email && email.getComponent(cc.Sprite);
            const frameName = response.data.redDot ? "email_red_point" : "email";
            const frame = HallRes.instance.topImgMap[frameName];
            if (sprite && frame && cc.isValid(frame)) sprite.spriteFrame = frame;
        } catch (error) {
            cc.warn("Mail summary request failed", error);
        }
    }

    protected onDestroy(): void {
        this.mailRequestVersion++;
        const emailNode = this.node.getChildByName("Email");
        if (emailNode) {
            emailNode.off(cc.Node.EventType.TOUCH_END, this.mailShow, this);
        }
        cc.systemEvent.off("PAYMENT_ASSET_CHANGE", this.refresh, this);
        cc.systemEvent.off("MAIL_CHANGED", this.refreshMailSummary, this);
    }

}
