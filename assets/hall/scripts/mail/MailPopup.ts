const { ccclass, property } = cc._decorator;
import HallRes from "../HallRes";
import { MailItem } from "./MailItem";
import MailApi, { MailRecord, MailClaimResult, MailSummary } from "./MailApi";
import I18n from "../../../scripts/i18n/I18n";
import ToastManager from "../../../scripts/common/ToastManager";
import UserData from "../../../scripts/login/entity/UserData";

type MailCategory = 'inbox' | 'system';

@ccclass
export class MailPopup extends cc.Component {
    @property(cc.Node) public mailList: cc.Node | null = null;
    @property(cc.Node) public detail: cc.Node | null = null;
    @property(cc.Node) public emptyState: cc.Node | null = null;
    @property(cc.Node) public loading: cc.Node | null = null;
    @property(cc.Node) public errorState: cc.Node | null = null;
    @property(cc.Label) public detailTitleLabel: cc.Label | null = null;
    @property(cc.Label) public detailTimeLabel: cc.Label | null = null;
    @property(cc.Label) public detailContentLabel: cc.Label | null = null;

    private category: MailCategory = 'inbox';
    private selectedId = '';
    private rewardArea: cc.Node | null = null;
    private claimButton: cc.Node | null = null;
    private claimedLabel: cc.Node | null = null;
    private claimAllButton: cc.Node | null = null;
    private listVersion = 0;
    private requestVersion = 0;
    private busy = false;
    private touchesBound = false;
    private closing = false;
    private mails: MailRecord[] = [];
    private summaryData: MailSummary | null = null;
    private selectedTabFrame: cc.SpriteFrame | null = null;
    private normalTabFrame: cc.SpriteFrame | null = null;
    private pageNo = 1;
    private hasMore = false;
    private loadingMore = false;

    protected onLoad(): void {
        cc.systemEvent.on('LOCALE_CHANGED', this.onLocaleChanged, this);
        const mask = cc.find('Mask', this.node);
        if (mask) {
            for (const type of [cc.Node.EventType.TOUCH_START, cc.Node.EventType.TOUCH_MOVE,
                cc.Node.EventType.TOUCH_END, cc.Node.EventType.TOUCH_CANCEL]) {
                mask.on(type, (event: cc.Event.EventTouch) => event.stopPropagation(), this);
            }
        }
    }

    protected onDestroy(): void {
        cc.systemEvent.off('LOCALE_CHANGED', this.onLocaleChanged, this);
    }

    private onLocaleChanged(): void {
        if (this.node.active) this.showCategory(this.category);
    }

    protected onEnable(): void {
        this.autoBindNodes();
        this.setupMailScrollView();
        this.setupDetailScrollView();
        if (!this.touchesBound) {
            this.bindTouch('Panel/Header/CloseButton', () => this.close());
            this.bindTouch('Panel/CategoryTabs/InboxTab', () => this.showCategory('inbox'));
            this.bindTouch('Panel/CategoryTabs/SystemTab', () => this.showCategory('system'));
            this.bindTouch('Panel/Body/MailDetail/ClaimButton', () => this.claimSelected());
            this.bindTouch('Panel/Footer/ClaimAllButton', () => this.claimAll());
            this.bindTouch('Panel/Footer/DeleteReadButton', () => this.deleteMails(true));
            this.bindTouch('Panel/Footer/DeleteAllButton', () => this.deleteMails(false));
            const scroll = cc.find('Panel/Body/MailList/ScrollView', this.node);
            if (scroll) scroll.on('scroll-to-bottom', this.loadMore, this);
            this.touchesBound = true;
        }
        this.closing = false;
        this.loadTabFrames();
        this.playOpenAnimation();
        this.showCategory('inbox');
    }

    protected onDisable(): void {
        this.requestVersion++;
        this.listVersion++;
    }

    private playOpenAnimation(): void {
        const mask = cc.find('Mask', this.node);
        const panel = cc.find('Panel', this.node);
        if (!panel) return;
        cc.Tween.stopAllByTarget(panel);
        if (mask) cc.Tween.stopAllByTarget(mask);
        panel.opacity = 0;
        panel.setScale(0.94);
        if (mask) {
            mask.opacity = 0;
            cc.tween(mask).to(0.2, { opacity: 255 }).start();
        }
        cc.tween(panel)
            .to(0.22, { opacity: 255, scale: 1 }, { easing: 'backOut' })
            .start();
    }

    private close(): void {
        if (this.closing) return;
        this.closing = true;
        const mask = cc.find('Mask', this.node);
        const panel = cc.find('Panel', this.node);
        if (!panel) {
            this.node.active = false;
            return;
        }
        cc.Tween.stopAllByTarget(panel);
        if (mask) {
            cc.Tween.stopAllByTarget(mask);
            cc.tween(mask).to(0.16, { opacity: 0 }).start();
        }
        cc.tween(panel)
            .to(0.16, { opacity: 0, scale: 0.96 }, { easing: 'quadIn' })
            .call(() => {
                if (cc.isValid(this.node)) this.node.active = false;
            })
            .start();
    }

    private bindTouch(path: string, handler: () => void): void {
        const node = cc.find(path, this.node);
        if (node) node.on(cc.Node.EventType.TOUCH_END, handler, this);
    }

    private autoBindNodes(): void {
        const find = (path: string): cc.Node | null => {
            const parts = path.split('/').filter(Boolean);
            let current: cc.Node | null = this.node;
            parts.forEach(name => {
                if (current) current = current.getChildByName(name);
            });
            return current;
        };
        this.mailList = this.mailList || find('Panel/Body/MailList/ScrollView/Content');
        this.detail = this.detail || find('Panel/Body/MailDetail');
        this.emptyState = this.emptyState || find('Panel/EmptyState');
        this.loading = this.loading || find('Panel/Loading');
        this.errorState = this.errorState || find('Panel/ErrorState');
        this.detailTitleLabel = this.detailTitleLabel || find('Panel/Body/MailDetail/DetailTitleLabel')?.getComponent(cc.Label);
        this.detailTimeLabel = this.detailTimeLabel || find('Panel/Body/MailDetail/DetailTimeLabel')?.getComponent(cc.Label);
        this.detailContentLabel = this.detailContentLabel || find('Panel/Body/MailDetail/ContentScrollView/Content/ContentLabel')?.getComponent(cc.Label);
        this.rewardArea = this.rewardArea || find('Panel/Body/MailDetail/RewardArea');
        this.claimButton = this.claimButton || find('Panel/Body/MailDetail/ClaimButton');
        this.claimedLabel = this.claimedLabel || find('Panel/Body/MailDetail/ClaimedLabel');
        this.claimAllButton = this.claimAllButton || find('Panel/Footer/ClaimAllButton');
    }

    private setupMailScrollView(): void {
        const viewport = cc.find('Panel/Body/MailList/ScrollView', this.node);
        if (!viewport || !this.mailList) return;
        let mask = viewport.getComponent(cc.Mask);
        if (!mask) mask = viewport.addComponent(cc.Mask);
        mask.type = cc.Mask.Type.RECT;
        let scroll = viewport.getComponent(cc.ScrollView);
        if (!scroll) scroll = viewport.addComponent(cc.ScrollView);
        scroll.content = this.mailList;
        scroll.horizontal = false;
        scroll.vertical = true;
        this.mailList.setAnchorPoint(0.5, 1);
        this.mailList.setPosition(0, viewport.height / 2);
    }

    private setupDetailScrollView(): void {
        const viewport = cc.find('Panel/Body/MailDetail/ContentScrollView', this.node);
        const content = viewport?.getChildByName('Content');
        if (!viewport || !content) return;
        let mask = viewport.getComponent(cc.Mask);
        if (!mask) mask = viewport.addComponent(cc.Mask);
        mask.type = cc.Mask.Type.RECT;
        let scroll = viewport.getComponent(cc.ScrollView);
        if (!scroll) scroll = viewport.addComponent(cc.ScrollView);
        scroll.content = content;
        scroll.horizontal = false;
        scroll.vertical = true;
        content.setAnchorPoint(0.5, 1);
        content.setPosition(0, viewport.height / 2);
    }

    private async populateList(): Promise<void> {
        if (!this.mailList || !cc.isValid(this.mailList)) return;
        const version = ++this.listVersion;
        this.mailList.removeAllChildren();
        if (this.mails.length === 0) return;
        const prefab = await HallRes.instance.loadPrefab('prefabs/mail/MailItem');
        if (!prefab || !this.mailList || !cc.isValid(this.mailList, true) || version !== this.listVersion) return;
        const topPadding = 18;
        const itemGap = 8;
        const viewport = this.mailList.parent;
        const contentHeight = Math.max(viewport ? viewport.height : 980,
            topPadding * 2 + this.mails.length * prefab.data.height + (this.mails.length - 1) * itemGap);
        this.mailList.setContentSize(this.mailList.width, contentHeight);
        this.mails.forEach((mail, index) => {
            const item = cc.instantiate(prefab);
            item.parent = this.mailList;
            item.setScale(1);
            const firstCenterY = -topPadding - item.height / 2;
            item.setPosition(0, firstCenterY - index * (item.height + itemGap));
            const component = item.getComponent(MailItem) || item.addComponent(MailItem);
            component.bind(mail.title, this.formatTime(mail.publishAt), mail.unread,
                !!mail.claimable, mail.mailId === this.selectedId);
            let touchStartY = 0;
            item.on(cc.Node.EventType.TOUCH_START, (event: cc.Event.EventTouch) => {
                touchStartY = event.getLocationY();
            }, this);
            item.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
                if (Math.abs(event.getLocationY() - touchStartY) < 15) this.selectMail(mail.mailId);
            }, this);
        });
    }

    public async showCategory(category: MailCategory): Promise<void> {
        this.category = category;
        this.refreshTabStyles();
        this.selectedId = '';
        this.mails = [];
        if (this.detailTitleLabel) this.detailTitleLabel.string = '';
        if (this.detailTimeLabel) this.detailTimeLabel.string = '';
        if (this.detailContentLabel) this.detailContentLabel.string = '';
        if (this.rewardArea) this.rewardArea.active = false;
        if (this.claimButton) this.claimButton.active = false;
        if (this.claimedLabel) this.claimedLabel.active = false;
        this.pageNo = 1;
        this.hasMore = false;
        const version = ++this.requestVersion;
        this.listVersion++;
        if (this.mailList) this.mailList.removeAllChildren();
        this.showState(false, true, false);
        try {
            const response = await MailApi.list(category === 'inbox' ? 1 : 2, 1, 50, I18n.getLocale());
            if (!this.isCurrent(version)) return;
            if (!response || response.code !== 0 || !response.data) {
                throw new Error(response && response.msg ? response.msg : 'Mail list failed');
            }
            this.mails = response.data.records || [];
            this.hasMore = (response.data.pages || 0) > 1;
            this.selectedId = this.mails.length > 0 ? this.mails[0].mailId : '';
            this.showState(this.mails.length === 0, false, false);
            this.refreshTabLabels();
            await this.populateList();
            const scroll = cc.find('Panel/Body/MailList/ScrollView', this.node)?.getComponent(cc.ScrollView);
            if (scroll) scroll.scrollToTop(0);
            if (this.selectedId && this.isCurrent(version)) await this.selectMail(this.selectedId);
            this.refreshSummary();
        } catch (error) {
            if (!this.isCurrent(version)) return;
            cc.error('Load mail list failed', category, error);
            this.showState(false, false, true);
            ToastManager.show(I18n.t('mail.loadFailed'));
        }
    }

    private async loadMore(): Promise<void> {
        if (!this.hasMore || this.loadingMore || this.busy) return;
        this.loadingMore = true;
        const version = this.requestVersion;
        try {
            const next = this.pageNo + 1;
            const response = await MailApi.list(this.category === 'inbox' ? 1 : 2,
                next, 50, I18n.getLocale());
            if (!this.isCurrent(version)) return;
            if (!response || response.code !== 0 || !response.data) {
                throw new Error(response && response.msg ? response.msg : 'Mail page failed');
            }
            this.pageNo = next;
            this.hasMore = next < (response.data.pages || next);
            this.mails.push(...(response.data.records || []));
            await this.populateList();
        } catch (error) {
            if (this.isCurrent(version)) cc.error('Load more mail failed', error);
        } finally {
            this.loadingMore = false;
        }
    }

    private async refreshSummary(): Promise<void> {
        try {
            const response = await MailApi.summary();
            if (!cc.isValid(this.node, true) || !this.node.active || !response || response.code !== 0) return;
            this.summaryData = response.data;
            this.refreshTabLabels();
            cc.systemEvent.emit('MAIL_CHANGED');
        } catch (error) {
            cc.warn('Load mail summary failed', error);
        }
    }

    public async selectMail(mailId: string): Promise<void> {
        const mail = this.mails.find(item => item.mailId === mailId);
        if (!mail) return;
        this.selectedId = mailId;
        this.refreshListAppearance();
        const version = this.requestVersion;
        try {
            const response = await MailApi.detail(mailId, I18n.getLocale());
            if (!this.isCurrent(version) || this.selectedId !== mailId) return;
            if (!response || response.code !== 0 || !response.data) {
                throw new Error(response && response.msg ? response.msg : 'Mail detail failed');
            }
            Object.assign(mail, response.data);
            this.refreshDetail(mail);
            this.refreshListAppearance();
            cc.systemEvent.emit('MAIL_CHANGED');
        } catch (error) {
            if (!this.isCurrent(version)) return;
            cc.error('Load mail detail failed', mailId, error);
            ToastManager.show(I18n.t('mail.loadFailed'));
        }
    }

    public async claimSelected(): Promise<void> {
        const mail = this.mails.find(item => item.mailId === this.selectedId);
        if (!mail || !mail.claimable || this.busy) return;
        await this.claim(() => MailApi.claim(mail.mailId));
    }

    public async claimAll(): Promise<void> {
        if (this.category !== 'inbox' || this.busy) return;
        await this.claim(() => MailApi.claimAll());
    }

    private async claim(action: () => Promise<any>): Promise<void> {
        this.busy = true;
        try {
            const response = await action();
            if (!response || response.code !== 0 || !response.data) {
                throw new Error(response && response.msg ? response.msg : 'Mail claim failed');
            }
            if (!cc.isValid(this.node, true) || !this.node.active) return;
            const result = response.data as MailClaimResult;
            const balance = await MailApi.balance();
            const user = UserData.get();
            if (user && balance && balance.code === 0 && balance.data) {
                user.gold = balance.data.gold;
                UserData.save(user);
                cc.systemEvent.emit('PAYMENT_ASSET_CHANGE');
            }
            await this.showCategory(this.category);
            cc.systemEvent.emit('MAIL_CHANGED');
            if (result.claimedCount > 0) ToastManager.show(I18n.t('mail.claimed'), true);
        } catch (error) {
            cc.error('Claim mail failed', error);
            ToastManager.show(I18n.t('mail.actionFailed'));
        } finally {
            this.busy = false;
        }
    }

    private async deleteMails(readOnly: boolean): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        try {
            const category = this.category === 'inbox' ? 1 : 2;
            const response = readOnly ? await MailApi.deleteRead(category) : await MailApi.deleteAll(category);
            if (!response || response.code !== 0) {
                throw new Error(response && response.msg ? response.msg : 'Delete mail failed');
            }
            if (!cc.isValid(this.node, true) || !this.node.active) return;
            await this.showCategory(this.category);
            cc.systemEvent.emit('MAIL_CHANGED');
        } catch (error) {
            cc.error('Delete mail failed', error);
            ToastManager.show(I18n.t('mail.actionFailed'));
        } finally {
            this.busy = false;
        }
    }

    private showState(empty: boolean, loading: boolean, error: boolean): void {
        if (this.emptyState) this.emptyState.active = empty;
        if (this.loading) this.loading.active = loading;
        if (this.errorState) this.errorState.active = error;
        if (this.detail) this.detail.active = !empty && !loading && !error;
        if (this.claimAllButton) this.claimAllButton.active = this.category === 'inbox';
    }

    private refreshTabLabels(): void {
        const inbox = cc.find('Panel/CategoryTabs/InboxTab/Label', this.node)?.getComponent(cc.Label);
        const system = cc.find('Panel/CategoryTabs/SystemTab/Label', this.node)?.getComponent(cc.Label);
        if (inbox) inbox.string = `${I18n.t('mail.inbox')} (${this.summaryData ? this.summaryData.inboxCount : this.category === 'inbox' ? this.mails.length : 0})`;
        if (system) system.string = I18n.t('mail.system');
        const footerLabels: { path: string; key: string }[] = [
            { path: 'DeleteReadButton/Label', key: 'mail.deleteRead' },
            { path: 'DeleteAllButton/Label', key: 'mail.deleteAll' },
            { path: 'ClaimAllButton/Label', key: 'mail.claimAll' },
        ];
        footerLabels.forEach(item => {
            const label = cc.find(`Panel/Footer/${item.path}`, this.node)?.getComponent(cc.Label);
            if (label) label.string = I18n.t(item.key);
        });
        const claimed = this.claimedLabel?.getComponent(cc.Label);
        if (claimed) claimed.string = I18n.t('mail.claimedStatus');
    }

    private loadTabFrames(): void {
        const bundle = cc.assetManager.getBundle('hall');
        if (!bundle) return;
        const load = (name: string, selected: boolean): void => {
            bundle.load(`hall/mail/${name}`, cc.SpriteFrame, (error, frame: cc.SpriteFrame) => {
                if (error || !frame || !cc.isValid(this.node, true)) {
                    if (error) cc.error('Load mail tab sprite failed', name, error);
                    return;
                }
                if (selected) this.selectedTabFrame = frame;
                else this.normalTabFrame = frame;
                this.refreshTabStyles();
            });
        };
        if (!this.selectedTabFrame) load('mail_tab_selected_v2', true);
        if (!this.normalTabFrame) load('mail_tab_normal_v2', false);
        this.refreshTabStyles();
    }

    private refreshTabStyles(): void {
        const tabs = [
            { path: 'Panel/CategoryTabs/InboxTab', selected: this.category === 'inbox' },
            { path: 'Panel/CategoryTabs/SystemTab', selected: this.category === 'system' },
        ];
        tabs.forEach(tab => {
            const node = cc.find(tab.path, this.node);
            if (!node) return;
            const sprite = node.getComponent(cc.Sprite);
            const frame = tab.selected ? this.selectedTabFrame : this.normalTabFrame;
            if (sprite && frame) sprite.spriteFrame = frame;
            const label = node.getChildByName('Label');
            if (label) label.color = tab.selected ? cc.color(112, 31, 12) : cc.Color.WHITE;
        });
    }

    private refreshDetail(mail: MailRecord): void {
        if (this.detailTitleLabel) this.detailTitleLabel.string = mail.title || '';
        if (this.detailTimeLabel) this.detailTimeLabel.string = this.formatTime(mail.publishAt);
        const hasReward = mail.rewardCoins > 0;
        if (this.detailContentLabel) {
            this.detailContentLabel.string = mail.content || '';
            this.scheduleOnce(() => {
                if (!cc.isValid(this.node, true) || !this.detailContentLabel || this.selectedId !== mail.mailId) return;
                const viewport = cc.find('Panel/Body/MailDetail/ContentScrollView', this.node);
                const content = viewport?.getChildByName('Content');
                if (!viewport || !content) return;
                viewport.height = hasReward ? 260 : 600;
                viewport.y = hasReward ? 96 : -80;
                content.height = Math.max(viewport.height, this.detailContentLabel.node.height + 24);
                content.setPosition(0, viewport.height / 2);
                this.detailContentLabel.node.y = -8;
                const scroll = viewport.getComponent(cc.ScrollView);
                if (scroll) scroll.scrollToTop(0);
            }, 0);
        }
        if (this.rewardArea) this.rewardArea.active = hasReward;
        if (this.claimButton) {
            this.claimButton.active = hasReward;
            this.claimButton.opacity = mail.claimable ? 255 : 165;
            const label = this.claimButton.getChildByName('Label')?.getComponent(cc.Label);
            if (label) label.string = I18n.t(mail.claimable ? 'mail.claim' : 'mail.claimedStatus');
        }
        if (this.claimedLabel) this.claimedLabel.active = false;
        const amountLabel = this.rewardArea
            ? cc.find('CoinRewardItem/AmountLabel', this.rewardArea)?.getComponent(cc.Label) : null;
        if (amountLabel) amountLabel.string = Number(mail.rewardCoins || 0).toLocaleString('en-US');
    }

    private refreshListAppearance(): void {
        if (!this.mailList || !cc.isValid(this.mailList)) return;
        this.mails.forEach((mail, index) => {
            const component = this.mailList?.children[index]?.getComponent(MailItem);
            if (component) component.bind(mail.title, this.formatTime(mail.publishAt), mail.unread,
                !!mail.claimable, mail.mailId === this.selectedId);
        });
    }

    private formatTime(timestamp: number): string {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const pad = (value: number) => String(value).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    private isCurrent(version: number): boolean {
        return cc.isValid(this.node, true) && this.node.active && version === this.requestVersion;
    }
}
