const { ccclass, property } = cc._decorator;

@ccclass
export class MailRewardItem extends cc.Component {
    @property(cc.Label) public amountLabel: cc.Label | null = null;
    @property(cc.Label) public assetLabel: cc.Label | null = null;

    public bindCoins(amount: number): void {
        if (this.amountLabel) this.amountLabel.string = amount.toLocaleString('en-US');
        if (this.assetLabel) this.assetLabel.string = 'Coins';
    }
}
