import HallRes from "./HallRes";
import WsClient from "../../scripts/net/WsClient";
import UserData from "../../scripts/login/entity/UserData";
import Config from "../../scripts/config/Config";
import RechargeRes from "../../recharge/scripts/RechargeRes";
import ToastManager from "../../scripts/common/ToastManager";
import HallTopBar from "./top/HallTopBar";
import UIZOrder from "../../scripts/common/ui/UIZOrder";
import HallMainManager from "./HallMainManager";
import SevenDaySignInPopup from "./SevenDaySignInPopup";
import { MailPopup } from "./mail/MailPopup";
import DepositPopup from "../../recharge/scripts/DepositPopup";
import WithdrawPopup from "../../recharge/scripts/WithdrawPopup";

const {ccclass} = cc._decorator;

@ccclass
export default class HallUIManager extends cc.Component {
   
    
    private topBar!: cc.Node;
    private bottomBar!: cc.Node;
    private hallMain!: cc.Node;
    public canvas!: cc.Node;
    private depositPopupNode: cc.Node | null = null;
    private depositLoading: boolean = false;
    private withdrawPopupNode: cc.Node | null = null;
    private withdrawLoading: boolean = false;
    private signInPopupNode: cc.Node | null = null;
    private signInLoading: boolean = false;
    private mailPopupNode: cc.Node | null = null;
    private mailLoading: boolean = false;
    private destroyed: boolean = false;
    private isPlayingBgm: boolean = false;
    private static _instance: HallUIManager = null;
    
    public static get instance(): HallUIManager {
        return this._instance;
    }

    async onLoad() {
        cc.debug.setDisplayStats(false);
        this.canvas = this.node;
        this.topBar = this.node.getChildByName("TopBar");
        this.hallMain = this.node.getChildByName("HallMain");
        ["JoinRoomPanel", "CreateRoomPopupPanel", "RoomSelectPanel", "MatchPopup"].forEach(name => {
            const legacyNode = this.node.getChildByName(name);
            if (legacyNode) legacyNode.active = false;
        });
      
        this.initBottomBar();
        // 保存单例引用
        HallUIManager._instance = this;
        cc.systemEvent.on("HALL_SIGN_IN_CLICK", this.showSevenDaySignIn, this);
        this.init();
    }

    public async init(){
        let t1 = Date.now();
        this.initTopBar();
        await this.initHallMain();
        this.playGameBgm();
        
        console.log("HallUIManager init:", Date.now() - t1, "ms");
        const guest = UserData.get();
        if(!guest){
            cc.log("用户数据为空，进入游戏失败");
            return;
        }
        let t2 = Date.now();
        await WsClient.instance.connectAsync(Config.WS_URL, guest.token, false);
        if (this.destroyed || !cc.isValid(this.node)) {
            return;
        }

        console.log("连接socket耗时:", Date.now() - t2, "ms");
    }

    public initTopBar(){
        this.topBar.removeAllChildren();
        
        const node = cc.instantiate(HallRes.instance.topBarPrefab);
        node.parent = this.topBar;
    }

    private async initHallMain(): Promise<void> {
        if (Object.keys(HallRes.instance.centerImgMap).length === 0) {
            await HallRes.instance.loadCenterImg();
            if (this.destroyed || !cc.isValid(this.node)) {
                return;
            }
        }

        if (!HallRes.instance.hallGameCardPrefab) {
            await HallRes.instance.loadHallGameCardPrefab();
            if (this.destroyed || !cc.isValid(this.node)) {
                return;
            }
        }

        if (!this.hallMain || !cc.isValid(this.hallMain) || this.hallMain.childrenCount === 0) {
            const prefab = await HallRes.instance.loadPrefab("prefabs/HallMain");
            if (this.destroyed || !cc.isValid(this.node)) {
                return;
            }
            const oldHallMain = this.hallMain;
            const oldPosition = oldHallMain && cc.isValid(oldHallMain) ? oldHallMain.getPosition() : cc.v2(0, -80);
            const oldIndex = oldHallMain && cc.isValid(oldHallMain) ? oldHallMain.getSiblingIndex() : -1;

            this.hallMain = cc.instantiate(prefab);
            this.hallMain.parent = this.node;
            this.hallMain.setPosition(oldPosition);
            if (oldIndex >= 0) {
                this.hallMain.setSiblingIndex(oldIndex);
            }

            if (oldHallMain && cc.isValid(oldHallMain)) {
                oldHallMain.removeFromParent();
                oldHallMain.destroy();
            }
        }

        let manager = this.hallMain.getComponent(HallMainManager);
        if (!manager) {
            manager = this.hallMain.addComponent(HallMainManager);
        }
        manager.init();
    }

    private initBottomBar(): void {
        const oldBottomBar = this.node.getChildByName("BottomBar");
        if (oldBottomBar) {
            oldBottomBar.removeFromParent();
            oldBottomBar.destroy();
        }

        if (!HallRes.instance.bottomBarPrefab) {
            cc.error("BottomBar prefab未预加载");
            return;
        }

        this.bottomBar = cc.instantiate(HallRes.instance.bottomBarPrefab);
        this.bottomBar.parent = this.node;
    }

    /* room management removed; legacy methods disabled
    private async initSelectPanelPrefabNode(){
        if (this.roomSelectPanelPrefabNode) {
            return;
        }

        if (!HallRes.instance.roomSelectPanelPrefab) {
            await HallRes.instance.loadRoomSelectPanelPrefabs();
        }

        this.roomSelectPanelPrefabNode = cc.instantiate(HallRes.instance.roomSelectPanelPrefab);  
        if(this.roomSelectPanelNode){
            this.roomSelectPanelPrefabNode.parent = this.roomSelectPanelNode;
        }
    }

    public async initJoinRoomPanelPrefabNode(){
        if (this.joinRoomPanelPrefabNode) {
            return;
        }

        if (!HallRes.instance.joinRoomPanelPrefab) {
            await HallRes.instance.joinRoomPanelPrefabs();
        }

        this.joinRoomPanelPrefabNode = cc.instantiate(HallRes.instance.joinRoomPanelPrefab);  
        if(this.joinRoomPanelNode){
            this.joinRoomPanelPrefabNode.parent = this.joinRoomPanelNode;
        }
    }


     public async initCreateRoomPopupPrefabNode(){
        if (this.createRoomPopupPrefabNode) {
            return;
        }

        if (!HallRes.instance.createRoomPopupPrefab) {
            await HallRes.instance.createRoomPopupPrefabs();
        }

        this.createRoomPopupPrefabNode = cc.instantiate(HallRes.instance.createRoomPopupPrefab);  
        if(this.createRoomPopupNode){
            this.createRoomPopupPrefabNode.parent = this.createRoomPopupNode;
        }
    }


     public async roomSelectPanelShow(){
        if(!this.roomSelectPanelPrefabNode){
            await this.initSelectPanelPrefabNode();
        }
        const roomSelectPopupNode = this.roomSelectPanelPrefabNode.getComponent(RoomSelectPopup);
        roomSelectPopupNode.show();
    }

    public async roomSelectPanelHide(){
        if(!this.roomSelectPanelPrefabNode){
            await this.initSelectPanelPrefabNode();
        }
        const roomSelectPopupNode = this.roomSelectPanelPrefabNode.getComponent(RoomSelectPopup);
        roomSelectPopupNode.hide();
    }


 

    }
    */
    public async showDepositPopup(): Promise<void> {
        const isAlive = () => !this.destroyed && cc.isValid(this.node, true) && cc.isValid(this.canvas, true);
        if (!isAlive() || this.depositLoading) return;
        if (cc.isValid(this.depositPopupNode, true)) {
            this.depositPopupNode.active = true;
            this.depositPopupNode.setSiblingIndex(this.canvas.childrenCount - 1);
            return;
        }

        this.depositLoading = true;
        try {
            const prefab = await RechargeRes.instance.loadDepositPrefab();
            if (!isAlive()) return;
            const popup = cc.instantiate(prefab);
            popup.zIndex = UIZOrder.POPUP;
            this.canvas.addChild(popup);
            popup.setPosition(0, 0);
            this.depositPopupNode = popup;
            popup.addComponent(DepositPopup);
        } catch (error) {
            if (isAlive()) {
                cc.error("Load DepositPopup failed", error);
                ToastManager.show("充值界面加载失败，请重试");
            }
        } finally {
            this.depositLoading = false;
        }
    }

    public async showWithdrawPopup(): Promise<void> {
        const isAlive = () => !this.destroyed && cc.isValid(this.node, true) && cc.isValid(this.canvas, true);
        if (!isAlive() || this.withdrawLoading) return;
        if (cc.isValid(this.withdrawPopupNode, true)) {
            this.withdrawPopupNode.active = true;
            this.withdrawPopupNode.setSiblingIndex(this.canvas.childrenCount - 1);
            return;
        }
        this.withdrawLoading = true;
        try {
            const prefab = await RechargeRes.instance.loadWithdrawPrefab();
            if (!isAlive()) return;
            const popup = cc.instantiate(prefab);
            popup.zIndex = UIZOrder.POPUP;
            this.canvas.addChild(popup);
            popup.setPosition(0, 0);
            this.withdrawPopupNode = popup;
            popup.addComponent(WithdrawPopup);
        } catch (error) {
            if (isAlive()) {
                cc.error("Load WithdrawPopup failed", error);
                ToastManager.show("Withdrawal screen failed to load");
            }
        } finally {
            this.withdrawLoading = false;
        }
    }

    private async playGameBgm(): Promise<void> {
        if (this.isPlayingBgm) {
            return;
        }

        if (!HallRes.instance.hallBgmAudio) {
            await HallRes.instance.loadHallBgmAudio();
        }

        if (this.destroyed || !cc.isValid(this.node)) {
            return;
        }

        if (!HallRes.instance.hallBgmAudio) {
            cc.error("大厅背景音乐不存在");
            return;
        }

        cc.audioEngine.stopMusic();

        cc.audioEngine.playMusic(HallRes.instance.hallBgmAudio, true);
        cc.audioEngine.setMusicVolume(0.3);

        this.isPlayingBgm = true;

        console.log("播放大厅背景音乐");
    }

    /* room actions removed
    public onClickCard(roomCardType: any, req?: any) {
        const data = JSON.stringify(req || {});
        console.log("进房", roomCardType, data)
        if(roomCardType === RoomCardType.MATCH){
            // 匹配
            WsClient.instance.send(Cmd.FREE_MATCH, data);
        }else if(roomCardType === RoomCardType.CREATE){
            // 创房
            WsClient.instance.send(Cmd.CREATE_ROOM, data);
        }
    }


    }
    */
    public refreshHallTopBar(){
        if(this.topBar && this.topBar.getChildByName("TopBar")){
            const hallTopBar = this.topBar.getChildByName("TopBar").getComponent(HallTopBar);
            if (hallTopBar) {
                hallTopBar.refresh();
            }
        }
    }

    /* matching removed; legacy methods disabled
    public async startMatchWithPopup(game?: HallGameCardData): Promise<void> {
        if (this.isMatching) {
            return;
        }

        this.isMatching = true;
        try {
            await this.showMatchPopup(this.canvas);
        } catch (e) {
            this.isMatching = false;
            cc.error("打开匹配弹窗失败", e);
            ToastManager.show("打开匹配界面失败");
            return;
        }

        // Matching is temporarily paused while the popup visual is being adjusted.
    }

    public async showMatchPopup(parent: cc.Node): Promise<void> {
        const valid = () => !this.destroyed && cc.isValid(this.node) && cc.isValid(parent);

        if (!HallRes.instance.matchPopupPrefab) {
            HallRes.instance.matchPopupPrefab = await HallRes.instance.loadMatchPopupPrefab();
            if (!valid()) {
                return;
            }
        }

        if (Object.keys(HallRes.instance.matchImgMap).length === 0) {
            await HallRes.instance.loadMatchImg();
            if (!valid()) {
                return;
            }
        }

        let popupNode = this.matchPopupNode;
        if (!popupNode || !cc.isValid(popupNode)) {
            popupNode = cc.instantiate(HallRes.instance.matchPopupPrefab);
            parent.addChild(popupNode);
            this.matchPopupNode = popupNode;
        } else {
            popupNode.active = true;
            popupNode.setSiblingIndex(parent.childrenCount - 1);
        }

        let popup = popupNode.getComponent(MatchPopup);
        if (!popup) {
            popup = popupNode.addComponent(MatchPopup);
        }

        popup.show(() => {
            this.isMatching = false;
            ToastManager.show("已取消匹配");
        });
    }

    public hideMatchPopup(): void {
        if (this.matchPopupNode && cc.isValid(this.matchPopupNode)) {
            const popup = this.matchPopupNode.getComponent(MatchPopup);
            if (popup) {
                popup.hide();
            } else {
                this.matchPopupNode.active = false;
            }
        }
        this.isMatching = false;
    }
    
    }
    */

    protected onDestroy(): void {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;
        cc.systemEvent.off("HALL_SIGN_IN_CLICK", this.showSevenDaySignIn, this);

        cc.audioEngine.stopMusic();

        this.isPlayingBgm = false;

        console.log("hall onDestroy");
    }

    private async showSevenDaySignIn(): Promise<void> {
        if (this.destroyed || this.signInLoading) return;
        if (this.signInPopupNode && cc.isValid(this.signInPopupNode, true)) {
            this.signInPopupNode.active = true;
            this.signInPopupNode.setSiblingIndex(this.canvas.childrenCount - 1);
            return;
        }
        this.signInLoading = true;
        try {
            const prefab = await HallRes.instance.loadPrefab("prefabs/activity/SevenDaySignInPopup");
            if (this.destroyed || !cc.isValid(this.canvas, true)) return;
            this.signInPopupNode = cc.instantiate(prefab);
            this.signInPopupNode.parent = this.canvas;
            this.signInPopupNode.zIndex = UIZOrder.POPUP;
            this.signInPopupNode.setPosition(0, 0);
            const popup = this.signInPopupNode.getComponent(SevenDaySignInPopup) ||
                this.signInPopupNode.addComponent(SevenDaySignInPopup);
            await popup.show(1001);
        } catch (error) {
            cc.error("Load seven-day sign-in popup failed", error);
            ToastManager.show("Failed to load sign-in popup");
        } finally {
            this.signInLoading = false;
        }
    }

    public async showMail(): Promise<void> {
        if (this.destroyed || this.mailLoading) return;
        if (this.mailPopupNode && cc.isValid(this.mailPopupNode, true)) {
            this.mailPopupNode.active = true;
            this.mailPopupNode.setSiblingIndex(this.canvas.childrenCount - 1);
            return;
        }

        this.mailLoading = true;
        try {
            const prefab = await HallRes.instance.loadPrefab("prefabs/mail/MailPopup");
            if (this.destroyed || !cc.isValid(this.canvas, true)) return;
            this.mailPopupNode = cc.instantiate(prefab);
            this.mailPopupNode.parent = this.canvas;
            this.mailPopupNode.zIndex = UIZOrder.POPUP;
            this.mailPopupNode.setPosition(0, 0);
            if (!this.mailPopupNode.getComponent(MailPopup)) {
                this.mailPopupNode.addComponent(MailPopup);
            }
        } catch (error) {
            cc.error("Load mail popup failed", error);
            ToastManager.show("Failed to load mail popup");
        } finally {
            this.mailLoading = false;
        }
    }


}
