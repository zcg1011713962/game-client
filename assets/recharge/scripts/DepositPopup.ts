import PaymentApi, { PaymentConfig, PaymentOrder } from "./PaymentApi";
import ToastManager from "../../scripts/common/ToastManager";
import UserData from "../../scripts/login/entity/UserData";
import I18n from "../../scripts/i18n/I18n";
import RechargeRes from "./RechargeRes";

const { ccclass } = cc._decorator;
const AMOUNTS = [10, 20, 50, 100, 500];
const AMOUNT_NAMES = ["Amount10", "Amount20", "Amount50", "Amount100", "Amount500", "AmountCustom"];

@ccclass
export default class DepositPopup extends cc.Component {
    private panel: cc.Node = null;
    private items: cc.Node[] = [];
    private selectedIndex = 0;
    private customInput: cc.EditBox = null;
    private config: PaymentConfig = null;
    private configLoading: Promise<boolean> = null;
    private order: PaymentOrder = null;
    private creating = false;
    private polling = false;
    private lastPaidOrderId = "";
    private historyView: cc.Node = null;
    private historyPage = 1;
    private historyLoading = false;
    private historyMode = false;

    protected onLoad(): void {
        cc.log("[DepositPopup] onLoad");
        this.panel = this.node.getChildByName("Panel");
        const mask = this.node.getChildByName("Mask");
        if (mask && !mask.getComponent(cc.BlockInputEvents)) mask.addComponent(cc.BlockInputEvents);
        if (!this.panel) {
            cc.error("DepositPopup Panel node is missing");
            return;
        }
        const grid = cc.find("AmountSection/AmountGrid", this.panel);
        if (!grid) {
            cc.error("DepositPopup AmountGrid node is missing");
            return;
        }
        this.items = AMOUNT_NAMES.map(name => grid.getChildByName(name));
        this.items.forEach((item, index) => {
            if (item) item.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
                event.stopPropagation();
                this.selectAmount(index);
            }, this);
        });
        const close = cc.find("Header/CloseButton", this.panel);
        if (close) close.on(cc.Node.EventType.TOUCH_END, () => this.node.active = false, this);
        this.bind("CreateOrderButton", () => {
            cc.log("[DepositPopup] CreateOrderButton clicked");
            this.createOrder();
        });
        this.bind("PaymentSection/AddressCard/CopyAddressButton", () => this.copyAddress());
        this.bind("HistoryButton", () => this.toggleHistory());
        this.setupCustomInput();
        this.selectAmount(0);
        this.renderOrder();
        this.loadConfig();
        this.schedule(this.pollOrder, 5);
    }

    protected onEnable(): void {
        if (this.panel && this.order) this.pollOrder();
        this.renderOrder();
    }

    protected update(): void {
        if (this.order && this.order.status === "PENDING") this.renderCountdown();
    }

    protected onDestroy(): void {
        this.unschedule(this.pollOrder);
    }

    private bind(path: string, action: () => void): void {
        const node = cc.find(path, this.panel);
        if (node) node.on(cc.Node.EventType.TOUCH_END, action, this);
        else cc.warn("DepositPopup node is missing:", path);
    }

    private label(path: string): cc.Label {
        const node = cc.find(path, this.panel);
        return node && node.getComponent(cc.Label);
    }

    private text(path: string, value: string): void {
        const label = this.label(path);
        if (label) label.string = value;
    }

    private tr(en: string, zh: string): string {
        return I18n.getLocale() === "zh-CN" ? zh : en;
    }

    private selectAmount(index: number): void {
        if (this.creating || this.isOrderOpen()) {
            ToastManager.info(this.tr("Complete the current order first.", "请先完成当前订单。"));
            return;
        }
        this.selectedIndex = index;
        this.items.forEach((item, i) => {
            if (!item) return;
            const background = item.getChildByName("SelectedBackground");
            const icon = item.getChildByName("SelectedIcon");
            if (background) background.active = i === index;
            if (icon) icon.active = i === index;
        });
        if (index !== 5 && this.customInput) this.customInput.string = "";
    }

    private setupCustomInput(): void {
        const item = this.items[5];
        if (!item) return;
        const valueLabel = item.getChildByName("ValueLabel");
        if (valueLabel) valueLabel.active = false;
        const inputNode = new cc.Node("CustomAmountInput");
        inputNode.setContentSize(250, 64);
        inputNode.setPosition(0, 13);
        item.addChild(inputNode);
        this.customInput = inputNode.addComponent(cc.EditBox);
        this.customInput.inputMode = cc.EditBox.InputMode.DECIMAL;
        this.customInput.maxLength = 9;
        this.customInput.fontSize = 38;
        this.customInput.fontColor = new cc.Color(255, 226, 123);
        this.customInput.placeholder = this.tr("Custom", "自定义");
        this.customInput.placeholderFontSize = 38;
        this.customInput.placeholderFontColor = new cc.Color(255, 226, 123);
        this.customInput.node.on("editing-did-began", () => this.selectAmount(5), this);
        this.customInput.node.on("editing-did-ended", () => {
            const amount = this.selectedAmount();
            const labelNode = item.getChildByName("CoinsLabel");
            const label = labelNode && labelNode.getComponent(cc.Label);
            if (label) label.string = amount && this.config ?
                "≈ " + (Number(amount) * this.config.coinsPerUsdt).toLocaleString() + " " + this.tr("Coins", "金币") :
                this.tr("Enter amount", "输入金额");
        }, this);
    }

    private selectedAmount(): string {
        if (this.selectedIndex < 5) return AMOUNTS[this.selectedIndex].toFixed(2);
        const value = this.customInput ? this.customInput.string.trim() : "";
        return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0 ? Number(value).toFixed(2) : "";
    }

    private loadConfig(): Promise<boolean> {
        if (this.config) return Promise.resolve(true);
        if (this.configLoading) return this.configLoading;
        this.configLoading = (async () => {
            try {
                const config = await PaymentApi.config();
                if (!cc.isValid(this.node, true)) return false;
                this.config = config;
                this.text("RateSummary/RateLabel", "1 USDT ≈ " + config.coinsPerUsdt + " " + this.tr("Coins", "金币"));
                this.items.slice(0, 5).forEach((item, index) => {
                    const label = item && item.getChildByName("CoinsLabel") && item.getChildByName("CoinsLabel").getComponent(cc.Label);
                    if (label) label.string = "≈ " + (AMOUNTS[index] * config.coinsPerUsdt).toLocaleString() + " " + this.tr("Coins", "金币");
                });
                if (!config.enabled) ToastManager.info(this.tr("Deposit is unavailable.", "充值暂不可用。"));
                await this.restorePendingOrder();
                return true;
            } catch (error) {
                cc.error("[DepositPopup] Load payment config failed", error);
                if (cc.isValid(this.node, true)) ToastManager.error(this.errorText(error));
                return false;
            } finally {
                this.configLoading = null;
            }
        })();
        return this.configLoading;
    }

    private async restorePendingOrder(): Promise<void> {
        try {
            const orders = await PaymentApi.history(1);
            if (!cc.isValid(this.node, true) || this.order) return;
            const pending = orders.find(item => item.status === "PENDING" || item.status === "CREDITING");
            if (pending) this.applyOrder(pending);
        } catch (error) {
            cc.warn("[DepositPopup] Restore pending order failed", error);
        }
    }

    private isOrderOpen(): boolean {
        return !!this.order && (this.order.status === "CREDITING" ||
            (this.order.status === "PENDING" && this.order.expiresAt > Date.now()));
    }

    private async createOrder(): Promise<void> {
        if (this.creating) return;
        this.creating = true;
        this.text("CreateOrderButton/Label", this.tr("Creating...", "正在创建..."));
        try {
            if (this.configLoading) await this.configLoading;
            if (!this.config && !await this.loadConfig()) return;
            if (!this.config.enabled) { ToastManager.info(this.tr("Deposit is unavailable.", "充值暂不可用。")); return; }
            if (this.isOrderOpen()) { ToastManager.info(this.tr("Complete the current order first.", "请先完成当前订单。")); return; }
            const amount = this.selectedAmount();
            if (!amount) { ToastManager.info(this.tr("Enter a valid USDT amount.", "请输入有效的 USDT 金额。")); return; }
            if (Number(amount) < Number(this.config.minAmount) || Number(amount) > Number(this.config.maxAmount)) {
                ToastManager.info(this.tr("Amount must be between ", "金额范围：") + this.config.minAmount + "–" + this.config.maxAmount + " USDT");
                return;
            }
            cc.log("[DepositPopup] Create payment order", amount);
            const order = await PaymentApi.create(amount, PaymentApi.requestId(amount));
            cc.log("[DepositPopup] Create payment order response", order && order.orderId, order && order.status);
            if (cc.isValid(this.node, true)) this.applyOrder(order);
        } catch (error) {
            cc.error("[DepositPopup] Create payment order failed", error);
            if (cc.isValid(this.node, true)) ToastManager.error(this.errorText(error));
        } finally {
            this.creating = false;
            if (cc.isValid(this.node, true)) this.text("CreateOrderButton/Label", this.tr("Create Deposit Order", "创建充值订单"));
        }
    }

    private applyOrder(order: PaymentOrder): void {
        if (!order || !order.orderId) { ToastManager.error("Invalid payment order response"); return; }
        this.order = order;
        const index = AMOUNTS.indexOf(Number(order.amount));
        this.selectedIndex = index < 0 ? 5 : index;
        this.items.forEach((item, i) => {
            if (!item) return;
            const background = item.getChildByName("SelectedBackground");
            const icon = item.getChildByName("SelectedIcon");
            if (background) background.active = i === this.selectedIndex;
            if (icon) icon.active = i === this.selectedIndex;
        });
        if (index < 0 && this.customInput) this.customInput.string = order.amount;
        if (order.status === "PAID") {
            PaymentApi.clearRequest(order.amount);
            if (this.lastPaidOrderId !== order.orderId && typeof order.gold === "number") {
                this.lastPaidOrderId = order.orderId;
                UserData.updateGold(order.gold);
                cc.systemEvent.emit("PAYMENT_ASSET_CHANGE");
            }
        } else if (order.status === "EXPIRED") PaymentApi.clearRequest(order.amount);
        this.renderOrder();
    }

    private renderOrder(): void {
        if (!this.panel) return;
        const order = this.order;
        const payable = !!order && order.status === "PENDING" && order.expiresAt > Date.now();
        this.text("OrderSummary/PayAmountLabel", order ? order.payAmount + " USDT" : "-- USDT");
        const status = order ? order.status : "";
        this.text("OrderSummary/StatusLabel", status === "PENDING" ? this.tr("Pending", "待支付") :
            status === "CREDITING" ? this.tr("Crediting", "入账中") :
            status === "PAID" ? this.tr("Paid", "已支付") :
            status === "EXPIRED" ? this.tr("Expired", "已过期") : this.tr("Awaiting order", "等待订单"));
        this.text("PaymentSection/AddressCard/AddressLabel", payable ? order.address || "--" : "--------------------");
        this.renderCountdown();
        this.renderQr(payable ? order.qrRows : null);
    }

    private renderCountdown(): void {
        const left = this.order && this.order.status === "PENDING" ? Math.max(0, this.order.expiresAt - Date.now()) : 0;
        const seconds = Math.ceil(left / 1000);
        this.text("OrderSummary/CountdownLabel", left > 0 ?
            String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0") : "--:--");
    }

    private renderQr(rows: string[]): void {
        const frame = cc.find("PaymentSection/QRFrame", this.panel);
        if (!frame) return;
        const renderer = frame.getChildByName("QRRenderer");
        const placeholder = frame.getChildByName("QRPlaceholder");
        const valid = !!rows && rows.length > 0 && rows.length <= 177 && rows.every(row => row.length === rows.length && /^[01]+$/.test(row));
        if (placeholder) placeholder.active = !valid;
        if (!renderer) return;
        renderer.active = valid;
        if (!valid) return;
        const graphics = renderer.getComponent(cc.Graphics) || renderer.addComponent(cc.Graphics);
        const moduleSize = Math.floor(Math.min(renderer.width, renderer.height) / (rows.length + 8));
        const qrSize = moduleSize * rows.length;
        graphics.clear();
        graphics.fillColor = cc.Color.WHITE;
        graphics.rect(-renderer.width / 2, -renderer.height / 2, renderer.width, renderer.height);
        graphics.fill();
        graphics.fillColor = cc.Color.BLACK;
        rows.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) {
                if (row.charAt(x) === "1") graphics.rect(x * moduleSize - qrSize / 2, qrSize / 2 - (y + 1) * moduleSize, moduleSize, moduleSize);
            }
        });
        graphics.fill();
    }

    private async pollOrder(): Promise<void> {
        if (this.polling || !this.order || this.order.status === "PAID") return;
        const id = this.order.orderId;
        this.polling = true;
        try {
            const order = await PaymentApi.status(id);
            if (cc.isValid(this.node, true) && this.order && this.order.orderId === id) this.applyOrder(order);
        } catch (error) {
            cc.warn("Deposit order status request failed:", id, error);
        } finally {
            this.polling = false;
        }
    }

    private async copyAddress(): Promise<void> {
        const address = this.order && this.order.status === "PENDING" ? this.order.address : "";
        if (!address) { ToastManager.info(this.tr("Create an order first.", "请先创建订单。")); return; }
        try {
            if (cc.sys.isBrowser && navigator.clipboard) {
                await navigator.clipboard.writeText(address);
                ToastManager.success(this.tr("Address copied.", "地址已复制。"));
            } else {
                this.node.emit("deposit-copy-address", address);
                ToastManager.info(this.tr("Copy the address shown above.", "请复制上方显示的地址。"));
            }
        } catch (error) {
            ToastManager.error(this.tr("Copy failed. Please copy manually.", "复制失败，请手动复制。"));
        }
    }

    private toggleHistory(): void {
        if (this.historyMode) {
            this.historyMode = false;
            this.updateHeaderForHistory(false);
            if (this.historyView && cc.isValid(this.historyView)) this.historyView.destroy();
            this.historyView = null;
            ["RateSummary", "AmountSection", "CreateOrderButton", "OrderSummary", "PaymentSection", "Notice"].forEach(name => {
                const node = this.panel.getChildByName(name);
                if (node) node.active = true;
            });
            this.text("Header/TitleLabel", this.tr("Deposit", "充值"));
            this.text("HistoryButton/Label", this.tr("Deposit History", "充值记录"));
            return;
        }
        this.historyMode = true;
        this.updateHeaderForHistory(true);
        ["RateSummary", "AmountSection", "CreateOrderButton", "OrderSummary", "PaymentSection", "Notice"].forEach(name => {
            const node = this.panel.getChildByName(name);
            if (node) node.active = false;
        });
        this.text("Header/TitleLabel", this.tr("Deposit History", "充值记录"));
        this.text("HistoryButton/Label", this.tr("Back to Deposit", "返回充值"));
        this.loadHistory(1);
    }

    private updateHeaderForHistory(history: boolean): void {
        const icon = cc.find("Header/WalletIcon", this.panel);
        if (icon) icon.active = !history;
        const title = cc.find("Header/TitleLabel", this.panel);
        if (!title) return;
        title.x = history ? 0 : 36;
        title.y = history ? -27 : -11;
        title.width = history ? 760 : 560;
        const label = title.getComponent(cc.Label);
        if (label) label.fontSize = history ? 62 : 80;
    }

    private async loadHistory(page: number): Promise<void> {
        if (this.historyLoading) return;
        this.historyLoading = true;
        try {
            const [orders, prefab] = await Promise.all([PaymentApi.history(page), RechargeRes.instance.loadRechargeHistoryItemPrefab()]);
            if (!cc.isValid(this.node, true) || !this.historyMode) return;
            if (this.historyView && cc.isValid(this.historyView)) this.historyView.destroy();
            const view = new cc.Node("HistoryItems");
            view.setContentSize(920, 1240);
            view.setPosition(0, -40);
            this.panel.addChild(view);
            view.addComponent(cc.Mask).type = cc.Mask.Type.RECT;
            const content = new cc.Node("Content");
            content.setAnchorPoint(0.5, 1);
            content.setContentSize(920, Math.max(1240, orders.length * 196));
            content.setPosition(0, 620);
            view.addChild(content);
            const scrollView = view.addComponent(cc.ScrollView);
            scrollView.content = content;
            scrollView.horizontal = false;
            scrollView.vertical = true;
            this.historyView = view;
            this.historyPage = page;
            this.text("Header/TitleLabel", this.tr("Deposit History", "充值记录"));
            let startY = 0;
            orders.forEach((order, index) => {
                const item = cc.instantiate(prefab);
                item.setPosition(0, -94 - index * 196);
                content.addChild(item);
                const time = item.getChildByName("TimeLabel");
                const amount = item.getChildByName("AmountLabel");
                const status = item.getChildByName("StatusLabel");
                if (time) time.getComponent(cc.Label).string = new Date(order.createdAt).toLocaleString();
                if (amount) amount.getComponent(cc.Label).string = order.payAmount + " USDT · " + order.coins + " " + this.tr("Coins", "金币");
                if (status) {
                    const label = status.getComponent(cc.Label);
                    label.string = order.status;
                    status.color = order.status === "PAID" ? new cc.Color(121, 255, 165) :
                        order.status === "PENDING" ? new cc.Color(255, 215, 97) : new cc.Color(190, 178, 192);
                }
                item.on(cc.Node.EventType.TOUCH_END, async (event: cc.Event.EventTouch) => {
                    if (Math.abs(startY - event.getLocationY()) > 20) return;
                    try {
                        const current = await PaymentApi.status(order.orderId);
                        if (!cc.isValid(this.node, true)) return;
                        this.applyOrder(current);
                        this.toggleHistory();
                    } catch (error) {
                        ToastManager.error(this.errorText(error));
                    }
                }, this);
            });
            if (!orders.length) ToastManager.info(this.tr("No deposit records.", "暂无充值记录。"));
            view.on(cc.Node.EventType.TOUCH_START, (event: cc.Event.EventTouch) => {
                startY = event.getLocationY();
            }, this);
            view.on(cc.Node.EventType.TOUCH_END, (event: cc.Event.EventTouch) => {
                const distance = startY - event.getLocationY();
                if (distance > 80 && orders.length === 20) this.loadHistory(this.historyPage + 1);
                else if (distance < -80 && this.historyPage > 1) this.loadHistory(this.historyPage - 1);
            }, this);
        } catch (error) {
            if (cc.isValid(this.node, true)) ToastManager.error(this.errorText(error));
        } finally {
            this.historyLoading = false;
        }
    }

    private errorText(error: any): string {
        return error && error.message ? error.message : "Payment request failed";
    }
}
