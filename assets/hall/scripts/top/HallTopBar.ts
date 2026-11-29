import UserData from "../../../scripts/login/entity/UserData";
import UIColorUtil from "../../../scripts/util/UIColorUtil";
import UIUtil from "../../../scripts/util/UIUtil";
import HallUIManager from "../HallUIManager";

const { ccclass } = cc._decorator;

@ccclass
export default class HallTopBar extends cc.Component {

    private playerInfoNode: cc.Node = null;
    private coinBoxNode: cc.Node = null;

    protected onLoad(): void {
        this.playerInfoNode = this.node.getChildByName("PlayerInfo");
        this.coinBoxNode = this.node.getChildByName("CoinBox");
        const legacyRoomCardBox = this.node.getChildByName("RoomCardBox");
        if (legacyRoomCardBox) {
            legacyRoomCardBox.active = false;
        }
        const legacyEmail = this.node.getChildByName("Email");
        if (legacyEmail) {
            legacyEmail.active = false;
        }
        const addCoinNode = this.coinBoxNode.getChildByName("Add");

        addCoinNode.on(cc.Node.EventType.TOUCH_END, this.shopShow, this);
        cc.systemEvent.on("PAYMENT_ASSET_CHANGE", this.refresh, this);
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
        HallUIManager.instance.showShop();
    }

    protected onDestroy(): void {
        cc.systemEvent.off("PAYMENT_ASSET_CHANGE", this.refresh, this);
    }

}
