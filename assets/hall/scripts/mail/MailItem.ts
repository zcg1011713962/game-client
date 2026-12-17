const { ccclass, property } = cc._decorator;

@ccclass
export class MailItem extends cc.Component {
    @property(cc.Label) public titleLabel: cc.Label | null = null;
    @property(cc.Label) public timeLabel: cc.Label | null = null;
    @property(cc.Node) public unreadRedDot: cc.Node | null = null;
    @property(cc.Node) public rewardIcon: cc.Node | null = null;

    public bind(title: string, time: string, unread: boolean, hasReward: boolean, selected: boolean): void {
        const find = (path: string): cc.Node | null => {
            const parts = path.split('/').filter(Boolean);
            let current: cc.Node | null = this.node;
            parts.forEach(name => {
                if (current) current = current.getChildByName(name);
            });
            return current;
        };
        const info = find('Content/Info') || this.node;
        this.titleLabel = this.titleLabel || this.ensureLabel(find('Content/Info/TitleLabel'), info, 'TitleLabel', 23, 20);
        this.timeLabel = this.timeLabel || this.ensureLabel(find('Content/Info/TimeLabel'), info, 'TimeLabel', 16, -22);
        this.unreadRedDot = this.unreadRedDot || this.node.getChildByName('RedDot');
        this.rewardIcon = this.rewardIcon || find('Content/RightArea/RewardIcon');
        if (this.titleLabel) this.titleLabel.string = title;
        if (this.timeLabel) this.timeLabel.string = time;
        if (this.unreadRedDot) this.unreadRedDot.active = unread;
        if (this.rewardIcon) this.rewardIcon.active = hasReward;
        const normalBackground = this.node.getChildByName('Background');
        const selectedBackground = this.node.getChildByName('SelectedBackground');
        if (normalBackground) normalBackground.active = !selected;
        if (selectedBackground) selectedBackground.active = selected;
        this.node.opacity = selected || unread ? 255 : 205;
    }

    private ensureLabel(existing: cc.Node | null, parent: cc.Node, name: string, fontSize: number, y: number): cc.Label {
        if (existing) {
            const label = existing.getComponent(cc.Label);
            if (label) return label;
        }
        const node = existing || new cc.Node(name);
        if (!existing) node.parent = parent;
        node.setPosition(0, y);
        node.setContentSize(230, name === 'TitleLabel' ? 45 : 34);
        const label = node.getComponent(cc.Label) || node.addComponent(cc.Label);
        label.fontSize = fontSize;
        label.lineHeight = fontSize + 8;
        label.overflow = cc.Label.Overflow.SHRINK;
        label.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
        label.node.color = cc.color(255, 239, 190);
        return label;
    }
}
