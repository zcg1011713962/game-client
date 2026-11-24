import HallUIManager from "../HallUIManager";

const { ccclass, property } = cc._decorator;

@ccclass
export default class HallBottomBar extends cc.Component {
   private shopNode: cc.Node | null = null;
   private recordNode: cc.Node | null = null;
   private centerNode: cc.Node | null = null;

   protected onLoad(): void {
      this.bindButtons();
   }

   private bindButtons(): void {
      this.shopNode = this.node.getChildByName("Shop");
      this.recordNode = this.node.getChildByName("Record");
      if (this.recordNode) this.recordNode.active = false;
      this.centerNode = this.node.getChildByName("Center");

      this.bindButton(this.shopNode, this.shopShow);
   }

   private bindButton(node: cc.Node | null, handler: () => void): void {
      if (!node) {
         return;
      }
      node.off(cc.Node.EventType.TOUCH_END, handler, this);
      node.on(cc.Node.EventType.TOUCH_END, handler, this);
   }

   private shopShow() {
      HallUIManager.instance.showShop();
   }

   protected onDestroy(): void {
      this.shopNode && this.shopNode.off(cc.Node.EventType.TOUCH_END, this.shopShow, this);
   }


}
