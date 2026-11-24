import I18n from "./I18n";

const { ccclass, property } = cc._decorator;

@ccclass
export default class LocalizedLabel extends cc.Component {
    @property({ tooltip: "I18n key" })
    public key: string = "";

    protected onLoad(): void {
        cc.systemEvent.on("LOCALE_CHANGED", this.refresh, this);
        this.refresh();
    }

    protected onDestroy(): void {
        cc.systemEvent.off("LOCALE_CHANGED", this.refresh, this);
    }

    public refresh(): void {
        const label = this.getComponent(cc.Label);
        if (!label || !this.key) return;
        label.string = I18n.t(this.key);
        I18n.fitLabel(label);
    }
}
