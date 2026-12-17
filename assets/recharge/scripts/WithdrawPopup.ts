import WithdrawalApi, { WithdrawalConfig, WithdrawalOrder, WithdrawalQuote } from "./WithdrawalApi";
import I18n from "../../scripts/i18n/I18n";
import ToastManager from "../../scripts/common/ToastManager";
import UserData from "../../scripts/login/entity/UserData";

const { ccclass } = cc._decorator;

@ccclass
export default class WithdrawPopup extends cc.Component {
    private panel: cc.Node = null;
    private config: WithdrawalConfig = null;
    private quote: WithdrawalQuote = null;
    private amountInput: cc.EditBox = null;
    private addressInput: cc.EditBox = null;
    private busy = false;
    private submitted = false;
    private addressEditVersion = 0;
    private amountEditing = false;
    private addressEditing = false;

    protected onLoad(): void {
        this.panel = this.node.getChildByName("Panel");
        const mask = this.node.getChildByName("Mask");
        if (mask && !mask.getComponent(cc.BlockInputEvents)) mask.addComponent(cc.BlockInputEvents);
        if (!this.panel) { cc.error("WithdrawPopup Panel is missing"); return; }
        this.amountInput = this.edit("AmountSection/AmountField/AmountEditBox");
        this.addressInput = this.edit("AddressSection/AddressField/AddressEditBox");
        if (this.amountInput) {
            this.bindEditLabels(this.amountInput);
            this.amountInput.inputMode = cc.EditBox.InputMode.NUMERIC;
            this.amountInput.node.on("editing-did-began", this.onAmountEditingBegan, this);
            this.amountInput.node.on("text-changed", this.onInputChanged, this);
            this.amountInput.node.on("editing-did-ended", this.onAmountEditingEnded, this);
        }
        if (this.addressInput) {
            this.bindEditLabels(this.addressInput);
            this.addressInput.inputMode = cc.EditBox.InputMode.SINGLE_LINE;
            this.addressInput.node.on("editing-did-began", this.onAddressEditingBegan, this);
            this.addressInput.node.on("text-changed", this.onAddressChanged, this);
            this.addressInput.node.on("editing-did-ended", this.onAddressEditingEnded, this);
        }
        this.bind("Header/CloseButton", () => { this.saveAddress(); this.node.active = false; });
        this.bind("AmountSection/AmountField/MaxButton", this.useMax);
        this.bind("AddressSection/AddressField/PasteButton", this.pasteAddress);
        this.bind("SubmitButton", this.prepareSubmit);
        this.bind("ConfirmationView/CancelButton", () => this.showConfirmation(false));
        this.bind("ConfirmationView/ConfirmButton", this.confirmSubmit);
        this.bind("HistoryButton", () => {
            const view = this.find("HistoryView");
            if (view && view.active) this.showHistoryView(false);
            else this.showHistory();
        });
        cc.systemEvent.on("LOCALE_CHANGED", this.refreshLabels, this);
        this.refreshLabels();
        const hasSavedAddress = this.restoreSavedAddress();
        this.syncInputPlaceholders();
        this.loadConfig();
        if (!hasSavedAddress) this.loadPreviousAddress();
    }

    protected onEnable(): void { if (this.panel) this.loadConfig(); }
    protected onDestroy(): void { cc.systemEvent.off("LOCALE_CHANGED", this.refreshLabels, this); }

    protected lateUpdate(): void {
        if (this.amountEditing) this.hideEditLabels(this.amountInput);
        if (this.addressEditing) this.hideEditLabels(this.addressInput);
    }

    private find(path: string): cc.Node { return this.panel && cc.find(path, this.panel); }
    private edit(path: string): cc.EditBox { const node = this.find(path); return node && node.getComponent(cc.EditBox); }
    private bindEditLabels(editBox: cc.EditBox): void {
        const text = editBox.node.getChildByName("Text");
        const placeholder = editBox.node.getChildByName("Placeholder");
        if (text) editBox.textLabel = text.getComponent(cc.Label);
        if (placeholder) editBox.placeholderLabel = placeholder.getComponent(cc.Label);
        const generatedText = editBox.node.getChildByName("TEXT_LABEL");
        const generatedPlaceholder = editBox.node.getChildByName("PLACEHOLDER_LABEL");
        if (generatedText && generatedText !== text) generatedText.active = false;
        if (generatedPlaceholder && generatedPlaceholder !== placeholder) generatedPlaceholder.active = false;
    }
    private text(path: string, value: string): void {
        const node = this.find(path);
        const label = node && node.getComponent(cc.Label);
        if (label) label.string = value;
    }
    private bind(path: string, handler: () => void): void {
        const node = this.find(path);
        if (node) node.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
            event.stopPropagation(); handler.call(this);
        }, this);
        else cc.warn("WithdrawPopup node missing:", path);
    }
    private tr(en: string, zh: string): string { return I18n.getLocale() === "zh-CN" ? zh : en; }
    private format(value: number): string { return Number(value || 0).toLocaleString(); }
    private formatUsdt(value: string): string {
        const raw = String(value || "0");
        if (!/^\d+(\.\d+)?$/.test(raw)) return raw;
        const parts = raw.split(".");
        const decimals = ((parts[1] || "") + "00").replace(/0+$/, "");
        return parts[0] + "." + (decimals.length === 0 ? "00" : decimals.length === 1 ? decimals + "0" : decimals);
    }

    private refreshLabels(): void {
        this.text("Header/TitleLabel", this.tr("Withdraw", "提现"));
        this.text("NetworkSummary/SummaryLabel", this.tr("Coins to USDT", "金币兑换 USDT"));
        this.text("BalanceCard/CaptionLabel", this.tr("Available Balance", "可用余额"));
        this.text("AmountSection/HeadingLabel", this.tr("Withdrawal Amount (Coins)", "提现金额（金币）"));
        this.text("AddressSection/HeadingLabel", this.tr("USDT-TRC20 Address", "USDT-TRC20 地址"));
        this.text("EstimateCard/RateRow/CaptionLabel", this.tr("Conversion rate", "兑换比例"));
        this.text("EstimateCard/FeeRow/CaptionLabel", this.tr("Network fee", "网络手续费"));
        this.text("EstimateCard/ArrivalRow/CaptionLabel", this.tr("Estimated arrival", "预计到账"));
        this.text("Notice/BodyLabel", this.tr("Only USDT-TRC20 addresses are supported.\nCoins are reserved during review.", "仅支持 USDT-TRC20 地址。\n审核期间将预先扣除金币。"));
        this.text("SubmitButton/Label", this.submitted ? this.tr("Pending Review", "等待审核") : this.tr("Request Withdrawal", "申请提现"));
        this.text("HistoryButton/Label", this.tr("Withdrawal History", "提现记录"));
        this.text("ConfirmationView/TitleLabel", this.tr("Confirm Withdrawal", "确认提现"));
        this.text("ConfirmationView/CancelButton/Label", this.tr("Cancel", "取消"));
        this.text("ConfirmationView/ConfirmButton/Label", this.tr("Confirm", "确认"));
        if (this.amountInput) this.amountInput.placeholder = this.tr("Enter Coins", "输入金币数量");
        if (this.addressInput) this.addressInput.placeholder = this.tr("Enter your TRC20 address", "输入 TRC20 地址");
        this.syncInputPlaceholders();
        const history = this.find("HistoryView");
        if (history && history.active) this.showHistoryView(true);
    }

    private async loadConfig(): Promise<void> {
        try {
            const config = await WithdrawalApi.config();
            if (!cc.isValid(this.node, true)) return;
            this.config = config;
            this.limitAmountInput();
            this.syncInputPlaceholders();
            UserData.updateGold(config.balanceCoins);
            cc.systemEvent.emit("PAYMENT_ASSET_CHANGE");
            this.text("BalanceCard/BalanceLabel", this.format(config.balanceCoins));
            this.text("EstimateCard/RateRow/ValueLabel", `${this.format(config.coinsPerUsdt)} Coins = 1 USDT`);
            this.text("EstimateCard/FeeRow/ValueLabel", `${this.formatUsdt(config.feeUsdt)} USDT`);
            this.updateEstimatedArrival();
            this.text("StatusMessage", config.enabled ? "" : this.tr("Withdrawal is unavailable", "提现暂未开放"));
        } catch (error) {
            if (cc.isValid(this.node, true)) {
                const message = error instanceof Error ? error.message : this.tr("Could not load withdrawal rules", "无法加载提现规则");
                this.text("StatusMessage", message);
            }
            cc.error("Withdraw configuration failed", error);
        }
    }

    private readInput(): { coins: number; address: string } | null {
        const raw = this.amountInput ? this.amountInput.string.trim() : "";
        const address = this.addressInput ? this.addressInput.string.trim() : "";
        if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
            ToastManager.info(this.tr("Enter a whole number of coins", "请输入整数金币数量")); return null;
        }
        const coins = Number(raw);
        if (this.config && (coins < this.config.minCoins || coins > this.config.maxCoins || coins > this.config.balanceCoins)) {
            ToastManager.info(this.tr("Amount is outside the available range", "金额超出可用范围")); return null;
        }
        if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) {
            ToastManager.info(this.tr("Enter a valid TRC20 address", "请输入有效的 TRC20 地址")); return null;
        }
        return { coins, address };
    }

    private clearQuote(): void {
        this.quote = null;
        this.updateEstimatedArrival();
    }

    private updateEstimatedArrival(): void {
        const raw = this.amountInput ? this.amountInput.string.trim() : "";
        if (!this.config || !/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw)) ||
            !this.config.coinsPerUsdt) {
            this.text("EstimateCard/ArrivalRow/ValueLabel", "--");
            return;
        }
        const coins = Number(raw);
        const rate = this.config.coinsPerUsdt;
        const grossMicro = Math.floor(coins / rate) * 1000000 + Math.floor((coins % rate) * 1000000 / rate);
        const feeMicro = Math.round(Number(this.config.feeUsdt) * 1000000);
        const netMicro = grossMicro - feeMicro;
        this.text("EstimateCard/ArrivalRow/ValueLabel", netMicro > 0
            ? `${this.formatUsdt((netMicro / 1000000).toFixed(6))} USDT` : "--");
    }

    private onInputChanged(): void {
        this.limitAmountInput();
        this.syncInputPlaceholders();
        this.clearQuote();
    }

    private limitAmountInput(): void {
        if (!this.amountInput) return;
        const raw = this.amountInput.string;
        const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
        const max = this.config ? Math.max(0, Math.floor(Math.min(this.config.balanceCoins, this.config.maxCoins))) : null;
        const value = max !== null && digits && Number(digits) > max ? String(max) : digits;
        if (value === raw) return;
        this.amountInput.string = value;
        const impl = (this.amountInput as any)._impl;
        if (impl && impl._elem && impl._elem.value !== value) impl._elem.value = value;
    }

    private onAmountEditingBegan(): void {
        this.amountEditing = true;
        this.syncInputPlaceholders();
    }

    private onAmountEditingEnded(): void {
        this.amountEditing = false;
        this.syncInputPlaceholders();
        this.updateEstimatedArrival();
        this.loadQuote();
    }

    private onAddressEditingBegan(): void {
        this.addressEditing = true;
        this.syncInputPlaceholders();
    }

    private onAddressChanged(): void {
        this.addressEditVersion++;
        this.limitAddressInput();
        this.onInputChanged();
    }

    private limitAddressInput(): void {
        if (!this.addressInput) return;
        const raw = this.addressInput.string;
        const value = raw.startsWith("T") ? "T" + raw.slice(1).replace(/[^1-9A-HJ-NP-Za-km-z]/g, "").slice(0, 33) : "";
        if (value === raw) return;
        this.addressInput.string = value;
        const impl = (this.addressInput as any)._impl;
        if (impl && impl._elem && impl._elem.value !== value) impl._elem.value = value;
    }

    private onAddressEditingEnded(): void {
        this.addressEditing = false;
        this.syncInputPlaceholders();
        if (this.addressInput && this.addressInput.string && !this.validAddress(this.addressInput.string)) {
            ToastManager.info(this.tr("Enter a valid TRC20 address", "请输入有效的 TRC20 地址"));
            return;
        }
        this.saveAddress();
        this.loadQuote();
    }

    private addressStorageKey(): string {
        const user = UserData.get();
        return `withdraw-address:${user ? user.userId : "guest"}`;
    }

    private validAddress(address: string): boolean {
        return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address);
    }

    private restoreSavedAddress(): boolean {
        if (!this.addressInput) return false;
        const saved = cc.sys.localStorage.getItem(this.addressStorageKey());
        if (saved && this.validAddress(saved)) {
            this.addressInput.string = saved;
            this.syncInputPlaceholders();
            return true;
        }
        return false;
    }

    private async loadPreviousAddress(): Promise<void> {
        if (!this.addressInput) return;
        const version = this.addressEditVersion;
        try {
            const orders = await WithdrawalApi.history(1);
            if (!cc.isValid(this.node, true) || version !== this.addressEditVersion || this.addressInput.isFocused()) return;
            const latest = orders && orders.length ? orders[0].address : "";
            if (this.validAddress(latest)) {
                this.addressInput.string = latest;
                cc.sys.localStorage.setItem(this.addressStorageKey(), latest);
                this.syncInputPlaceholders();
            }
        } catch (error) {
            cc.warn("Previous withdrawal address unavailable", error);
        }
    }

    private saveAddress(): void {
        if (!this.addressInput) return;
        const address = this.addressInput.string.trim();
        if (this.validAddress(address)) cc.sys.localStorage.setItem(this.addressStorageKey(), address);
        else if (!address) cc.sys.localStorage.removeItem(this.addressStorageKey());
    }

    private syncInputPlaceholders(): void {
        this.syncInputDisplay(this.amountInput);
        this.syncInputDisplay(this.addressInput);
    }

    private syncInputDisplay(editBox: cc.EditBox): void {
        if (!editBox) return;
        const value = editBox.string || "";
        const editing = editBox === this.amountInput ? this.amountEditing : this.addressEditing;
        const text = editBox.node.getChildByName("Text");
        const placeholder = editBox.node.getChildByName("Placeholder");
        [text, placeholder].forEach(node => {
            if (!node) return;
            node.setAnchorPoint(0.5, 0.5);
            node.setPosition(0, 0);
            const label = node.getComponent(cc.Label);
            if (label) label.horizontalAlign = cc.Label.HorizontalAlign.LEFT;
        });
        if (text) {
            const label = text.getComponent(cc.Label);
            if (label) label.string = value;
            text.active = !editing && !!value;
        }
        if (placeholder) placeholder.active = !editing && !value;
    }

    private hideEditLabels(editBox: cc.EditBox): void {
        if (!editBox) return;
        const text = editBox.node.getChildByName("Text");
        const placeholder = editBox.node.getChildByName("Placeholder");
        if (text) text.active = false;
        if (placeholder) placeholder.active = false;
    }

    private async loadQuote(): Promise<void> {
        if (!this.config || this.busy) return;
        if (!this.amountInput || !this.amountInput.string.trim() || !this.addressInput || !this.addressInput.string.trim()) return;
        const input = this.readInput();
        if (!input) return;
        try {
            const quote = await WithdrawalApi.quote(input.coins, input.address);
            if (!cc.isValid(this.node, true)) return;
            if (String(input.coins) !== this.amountInput.string.trim() || input.address !== this.addressInput.string.trim()) return;
            this.quote = quote;
            this.text("EstimateCard/FeeRow/ValueLabel", `${this.formatUsdt(quote.feeUsdt)} USDT`);
            this.text("EstimateCard/ArrivalRow/ValueLabel", `${this.formatUsdt(quote.netUsdt)} USDT`);
            this.text("StatusMessage", "");
        } catch (error) {
            if (cc.isValid(this.node, true) && input.address === this.addressInput.string.trim()) {
                this.text("StatusMessage", error instanceof Error ? error.message : this.tr("Invalid TRC20 address", "TRC20 地址无效"));
            }
            cc.warn("Withdrawal quote failed", error);
        }
    }

    private useMax(): void {
        if (!this.config || !this.amountInput) return;
        const value = String(Math.min(this.config.balanceCoins, this.config.maxCoins));
        this.amountInput.blur();
        this.amountEditing = false;
        this.amountInput.string = value;
        if (this.amountInput.textLabel) this.amountInput.textLabel.string = value;
        this.syncInputPlaceholders();
        this.clearQuote();
        this.loadQuote();
    }

    private async pasteAddress(): Promise<void> {
        if (!this.addressInput || !cc.sys.isBrowser || !navigator.clipboard || !navigator.clipboard.readText) {
            ToastManager.info(this.tr("Tap the address field to paste", "请点击地址输入框粘贴")); return;
        }
        try {
            const address = (await navigator.clipboard.readText()).trim();
            if (!this.validAddress(address)) {
                ToastManager.info(this.tr("Enter a valid TRC20 address", "请输入有效的 TRC20 地址"));
                return;
            }
            this.addressInput.string = address;
            this.addressEditVersion++;
            this.syncInputPlaceholders();
            this.saveAddress();
            this.clearQuote();
            this.loadQuote();
        }
        catch (error) { ToastManager.info(this.tr("Clipboard access is unavailable", "无法读取剪贴板")); }
    }

    private async prepareSubmit(): Promise<void> {
        if (this.busy || this.submitted) return;
        if (!this.config || !this.config.enabled) { ToastManager.info(this.tr("Withdrawal is unavailable", "提现暂未开放")); return; }
        const input = this.readInput();
        if (!input) return;
        this.busy = true;
        try {
            this.quote = await WithdrawalApi.quote(input.coins, input.address);
            if (!cc.isValid(this.node, true)) return;
            this.text("ConfirmationView/AddressRow/ValueLabel", this.quote.address);
            this.text("ConfirmationView/NetworkRow/ValueLabel", this.quote.network);
            this.text("ConfirmationView/CoinsRow/ValueLabel", this.format(this.quote.coins));
            this.text("ConfirmationView/FeeRow/ValueLabel", `${this.formatUsdt(this.quote.feeUsdt)} USDT`);
            this.text("ConfirmationView/ArrivalRow/ValueLabel", `${this.formatUsdt(this.quote.netUsdt)} USDT`);
            this.showConfirmation(true);
        } catch (error) { ToastManager.error(error instanceof Error ? error.message : this.tr("Quote failed", "报价失败")); }
        finally { this.busy = false; }
    }

    private showConfirmation(visible: boolean): void {
        const view = this.find("ConfirmationView"); if (view) view.active = visible;
    }

    private requestKey(coins: number, address: string): string {
        const user = UserData.get();
        return `withdrawRequest:${user ? user.userId : "guest"}:${coins}:${address}`;
    }

    private async confirmSubmit(): Promise<void> {
        if (this.busy || !this.quote) return;
        const input = this.readInput();
        if (!input || input.coins !== this.quote.coins || input.address !== this.quote.address) {
            this.showConfirmation(false); this.clearQuote(); return;
        }
        const key = this.requestKey(input.coins, input.address);
        let requestId = cc.sys.localStorage.getItem(key);
        if (!requestId) {
            requestId = `wd-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
            cc.sys.localStorage.setItem(key, requestId);
        }
        this.busy = true;
        try {
            const order = await WithdrawalApi.create(requestId, input.coins, input.address);
            if (!cc.isValid(this.node, true)) return;
            cc.sys.localStorage.removeItem(key);
            this.submitted = true;
            this.saveAddress();
            this.showConfirmation(false);
            this.text("StatusMessage", order.status === 6
                ? this.tr("Request submitted · reserving coins", "申请已提交 · 正在冻结金币")
                : this.tr("Request submitted · pending review", "申请已提交 · 等待审核"));
            this.refreshLabels();
            ToastManager.success(this.tr("Withdrawal request submitted", "提现申请已提交"));
            cc.log("[WithdrawPopup] withdrawal order", order.id, order.status);
            this.loadConfig();
        } catch (error) { ToastManager.error(error instanceof Error ? error.message : this.tr("Request failed", "申请失败")); }
        finally { this.busy = false; }
    }

    private showHistoryView(visible: boolean): void {
        const view = this.find("HistoryView"); if (view) view.active = visible;
        const icon = this.find("Header/WalletIcon");
        if (icon) icon.active = !visible;
        const title = this.find("Header/TitleLabel");
        if (title) {
            title.x = visible ? 0 : 37.32;
            title.width = visible ? 760 : 530;
            const label = title.getComponent(cc.Label);
            if (label) {
                label.string = visible ? this.tr("Withdrawal History", "提现记录") : this.tr("Withdraw", "提现");
                label.fontSize = visible ? 62 : 80;
            }
        }
        this.text("HistoryButton/Label", visible ? this.tr("Back to Withdraw", "返回提现") : this.tr("Withdrawal History", "提现记录"));
        ["NetworkSummary", "BalanceCard", "AmountSection", "AddressSection", "EstimateCard", "Notice", "SubmitButton", "StatusMessage"].forEach(name => {
            const item = this.find(name); if (item) item.active = !visible;
        });
    }

    private async showHistory(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        try {
            const orders = await WithdrawalApi.history(1);
            if (!cc.isValid(this.node, true)) return;
            const content = this.find("HistoryView/Content");
            if (!content) return;
            const template = content.getChildByName("HistoryItemTemplate");
            const empty = content.getChildByName("EmptyLabel");
            if (!template || !empty) { cc.error("Withdraw history nodes are missing"); return; }
            content.children.slice().forEach(child => {
                if (child !== template && child !== empty) child.destroy();
            });
            const rows = new cc.Node("Rows");
            rows.setAnchorPoint(0.5, 1);
            rows.setContentSize(900, Math.max(content.height, orders.length * 196));
            rows.setPosition(0, content.height / 2);
            content.addChild(rows);
            let mask = content.getComponent(cc.Mask);
            if (!mask) mask = content.addComponent(cc.Mask);
            mask.type = cc.Mask.Type.RECT;
            let scrollView = content.getComponent(cc.ScrollView);
            if (!scrollView) scrollView = content.addComponent(cc.ScrollView);
            scrollView.content = rows;
            scrollView.horizontal = false;
            scrollView.vertical = true;
            empty.active = orders.length === 0;
            orders.forEach((order, index) => {
                const item = cc.instantiate(template);
                item.name = `HistoryItem${index + 1}`;
                item.setParent(rows);
                item.setPosition(0, -90 - index * 196);
                item.active = true;
                this.setItemLabel(item, "CoinsLabel", `${this.format(order.coins)} Coins`);
                this.setItemLabel(item, "AmountLabel", `${this.formatUsdt(order.netUsdt)} USDT`);
                this.setItemLabel(item, "TimeLabel", this.formatHistoryTime(order.createdAt));
                this.setItemLabel(item, "StatusLabel", this.historyStatus(order.status));
                const statusNode = item.getChildByName("StatusLabel");
                if (statusNode) statusNode.color = order.status === 4
                    ? new cc.Color(135, 255, 177)
                    : order.status === 3 || order.status === 5
                        ? new cc.Color(255, 151, 151) : new cc.Color(255, 210, 104);
            });
            this.showHistoryView(true);
            scrollView.scrollToTop(0);
        } catch (error) { ToastManager.error(error instanceof Error ? error.message : this.tr("History unavailable", "无法加载提现记录")); }
        finally { this.busy = false; }
    }

    private setItemLabel(item: cc.Node, name: string, value: string): void {
        const node = item.getChildByName(name);
        const label = node && node.getComponent(cc.Label);
        if (label) label.string = value;
    }

    private formatHistoryTime(value: string): string {
        return value ? String(value).replace("T", " ").replace(/\.\d+.*$/, "").slice(0, 16) : "";
    }

    private historyStatus(status: number): string {
        switch (status) {
            case 1: return this.tr("Pending review", "待审核");
            case 2: return this.tr("Approved", "已通过");
            case 3: return this.tr("Rejected", "已拒绝");
            case 4: return this.tr("Completed", "已完成");
            case 5: return this.tr("Failed", "失败");
            case 6: return this.tr("Reserving coins", "金币冻结中");
            default: return this.tr("Unknown", "未知状态");
        }
    }
}
