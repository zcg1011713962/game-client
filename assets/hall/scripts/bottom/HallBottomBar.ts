import HallUIManager from "../HallUIManager";
import I18n from "../../../scripts/i18n/I18n";

const { ccclass, property } = cc._decorator;

@ccclass
export default class HallBottomBar extends cc.Component {
   private depositNode: cc.Node | null = null;
   private withdrawNode: cc.Node | null = null;
   private quickPlayNode: cc.Node | null = null;

   protected onLoad(): void {
      this.bindButtons();
   }

   private bindButtons(): void {
      this.depositNode = this.node.getChildByName("DepositButton");
      this.withdrawNode = this.node.getChildByName("WithdrawButton");
      this.quickPlayNode = this.node.getChildByName("QuickPlayButton");
      this.refreshLabels();

      this.bindButton(this.depositNode, this.showDeposit);
      this.bindButton(this.withdrawNode, this.showWithdraw);
   }

   private refreshLabels(): void {
      const labels: { [key: string]: string } = {
         DepositButton: "hall.deposit",
         QuickPlayButton: "hall.quickPlay",
         WithdrawButton: "hall.withdraw",
      };
      Object.keys(labels).forEach(name => {
         const node = this.node.getChildByName(name);
         const labelNode = node && node.getChildByName("Label");
         const label = labelNode && labelNode.getComponent(cc.Label);
         if (label) label.string = I18n.t(labels[name]);
      });
      cc.systemEvent.on("LOCALE_CHANGED", this.refreshLabels, this);
   }

   private bindButton(node: cc.Node | null, handler: () => void): void {
      if (!node) {
         return;
      }
      node.off(cc.Node.EventType.TOUCH_END, handler, this);
      node.on(cc.Node.EventType.TOUCH_END, handler, this);
   }

   private showDeposit() {
      HallUIManager.instance.showDepositPopup();
   }

   private showWithdraw() {
      HallUIManager.instance.showWithdrawPopup();
   }

   protected onDestroy(): void {
      cc.systemEvent.off("LOCALE_CHANGED", this.refreshLabels, this);
      this.depositNode && this.depositNode.off(cc.Node.EventType.TOUCH_END, this.showDeposit, this);
      this.withdrawNode && this.withdrawNode.off(cc.Node.EventType.TOUCH_END, this.showWithdraw, this);
   }


}
