import RoyalSlotsApi, { RoyalSlotsPage, RoyalSlotsPaytable, RoyalSlotsRound, RoyalSlotsState } from "./RoyalSlotsApi";
import I18n from "../../../scripts/i18n/I18n";
import { SceneUtil } from "../../../scripts/util/SceneUtil";
import UserData from "../../../scripts/login/entity/UserData";

const { ccclass } = cc._decorator;

@ccclass
export default class RoyalSlotsScene extends cc.Component {
    private pendingKey(): string {
        const user = UserData.get();
        return `royal_slots_pending_request_${user ? user.userId : "guest"}`;
    }
    private bets: number[] = [];
    private betIndex = 0;
    private pendingId = "";
    private busy = false;
    private stateLoading = false;
    private active = true;
    private historyPage = 1;
    private historyPages = 1;
    private paytable: RoyalSlotsPaytable = null;

    protected onLoad(): void {
        this.active = true;
        cc.log("[RoyalSlotsScene] onLoad: requesting state");
        this.loadState();
        this.bind("TopBar/BackButton", () => this.back());
        this.bind("BetArea/MinusButton", () => this.changeBet(-1));
        this.bind("BetArea/PlusButton", () => this.changeBet(1));
        this.bind("SpinButton", () => this.spin());
        this.bind("SecondaryActions/HistoryButton", () => this.showHistory(1));
        this.bind("SecondaryActions/PaytableButton", () => this.showPaytable());
        this.bind("OverlayLayer/HistoryPopup/CloseButton", () => this.closeOverlay());
        this.bind("OverlayLayer/HistoryPopup/PreviousButton", () => this.showHistory(this.historyPage - 1));
        this.bind("OverlayLayer/HistoryPopup/NextButton", () => this.showHistory(this.historyPage + 1));
        this.bind("OverlayLayer/PaytablePopup/CloseButton", () => this.closeOverlay());
        cc.systemEvent.on("LOCALE_CHANGED", this.refreshText, this);
        this.closeOverlay();
        this.refreshText();
    }

    protected onDestroy(): void {
        this.active = false;
        cc.systemEvent.off("LOCALE_CHANGED", this.refreshText, this);
    }

    private t(zh: string, en: string, ja: string): string {
        const locale = I18n.getLocale();
        return locale === "zh-CN" ? zh : locale === "ja-JP" ? ja : en;
    }

    private find(path: string): cc.Node {
        return cc.find(path, this.node);
    }

    private label(path: string, value: string): void {
        const node = this.find(path);
        const component = node && node.getComponent(cc.Label);
        if (component) component.string = value;
    }

    private bind(path: string, action: () => void): void {
        const node = this.find(path);
        if (!node) {
            cc.warn("Royal Slots scene node missing", path);
            return;
        }
        node.on(cc.Node.EventType.TOUCH_END, event => {
            event.stopPropagation();
            action();
        }, this);
    }

    private refreshText(): void {
        this.label("TopBar/BackButton", this.t("返回", "Back", "戻る"));
        this.label("BrandArea/TitleLabel", "ROYAL SLOTS");
        this.label("BetArea/BetTitle", this.t("投注金币", "BET COINS", "ベット"));
        this.label("SpinButton", this.busy ? this.t("结算中", "SETTLING", "精算中") : "SPIN");
        this.label("SecondaryActions/HistoryButton", this.t("中奖记录", "HISTORY", "履歴"));
        this.label("SecondaryActions/PaytableButton", this.t("赔率表", "PAYTABLE", "配当表"));
        this.label("OverlayLayer/HistoryPopup/Title", this.t("中奖记录", "SPIN HISTORY", "履歴"));
        this.label("OverlayLayer/PaytablePopup/Title", this.t("赔率表", "PAYTABLE", "配当表"));
        this.label("OverlayLayer/HistoryPopup/PreviousButton", this.t("上一页", "PREV", "前へ"));
        this.label("OverlayLayer/HistoryPopup/NextButton", this.t("下一页", "NEXT", "次へ"));
        this.label("OverlayLayer/HistoryPopup/CloseButton", "×");
        this.label("OverlayLayer/PaytablePopup/CloseButton", "×");
        this.refreshBet();
    }

    private async loadState(): Promise<void> {
        if (this.stateLoading) return;
        this.stateLoading = true;
        let stateLoaded = false;
        this.message(this.t("正在加载游戏…", "Loading game…", "ゲームを読み込み中…"));
        try {
            const stateResponse = await RoyalSlotsApi.state();
            if (!this.active) return;
            if (stateResponse.code !== 0 || !stateResponse.data) throw new Error(stateResponse.msg || "State unavailable");
            this.applyState(stateResponse.data);
            stateLoaded = true;
            const savedId = cc.sys.localStorage.getItem(this.pendingKey()) || "";
            const pendingId = stateResponse.data.pendingRequestId || savedId;
            if (pendingId) await this.recover(pendingId);
        } catch (error) {
            cc.error("Royal Slots state load failed", error);
            if (this.active) this.message(this.t("加载失败，点击 SPIN 重试", "Load failed. Tap SPIN to retry.", "読込失敗。SPIN で再試行"));
        } finally {
            this.stateLoading = false;
        }
        if (stateLoaded) this.loadPaytable();
    }

    private async loadPaytable(): Promise<void> {
        try {
            const response = await RoyalSlotsApi.paytable();
            if (!this.active) return;
            if (response.code !== 0 || !response.data) throw new Error(response.msg || "Paytable unavailable");
            this.paytable = response.data;
        } catch (error) {
            cc.warn("Royal Slots paytable load failed", error);
        }
    }

    private applyState(state: RoyalSlotsState): void {
        this.bets = (state.betCoins || []).filter(value => isFinite(value) && Math.floor(value) === value && value > 0);
        if (this.betIndex >= this.bets.length) this.betIndex = 0;
        this.label("TopBar/BalanceArea/BalanceLabel", Number(state.balance || 0).toLocaleString());
        this.refreshBet();
        if (!state.pendingRequestId) this.message(this.t("选择投注并旋转", "Choose a bet and spin", "ベットを選んでスピン"));
    }

    private refreshBet(): void {
        this.label("BetArea/BetAmountLabel", this.bets.length ? this.bets[this.betIndex].toLocaleString() : "--");
    }

    private changeBet(delta: number): void {
        if (this.busy || this.pendingId || !this.bets.length) return;
        this.betIndex = Math.max(0, Math.min(this.bets.length - 1, this.betIndex + delta));
        this.refreshBet();
    }

    private requestId(): string {
        const bytes = new Uint8Array(16);
        const cryptoApi = typeof crypto !== "undefined" ? crypto : null;
        if (cryptoApi && cryptoApi.getRandomValues) cryptoApi.getRandomValues(bytes);
        else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        const hex = Array.prototype.map.call(bytes, (value: number) => (value + 256).toString(16).slice(1)).join("");
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    private async spin(): Promise<void> {
        cc.log("[RoyalSlotsScene] Spin tapped", { stateLoading: this.stateLoading, betCount: this.bets.length, pendingId: this.pendingId });
        if (this.busy || this.stateLoading) return;
        if (!this.bets.length) {
            await this.loadState();
            if (!this.active || !this.bets.length) return;
        }
        if (this.pendingId) {
            await this.recover(this.pendingId);
            return;
        }
        const requestId = this.requestId();
        this.pendingId = requestId;
        cc.sys.localStorage.setItem(this.pendingKey(), requestId);
        this.setBusy(true);
        this.message(this.t("旋转中…", "Spinning…", "スピン中…"));
        try {
            const response = await RoyalSlotsApi.spin(requestId, this.bets[this.betIndex]);
            if (!this.active) return;
            if (response.code !== 0 || !response.data) {
                if (response.code === 6002 || response.code === 1001) {
                    this.clearPending();
                    this.message(response.code === 6002
                        ? this.t("金币不足", "Insufficient coins", "コイン不足")
                        : this.t("投注无效", "Invalid bet", "無効なベット"));
                    return;
                }
                throw new Error(response.msg || "Spin failed");
            }
            this.acceptRound(response.data);
            if (response.data.status === 0) await this.recover(requestId);
        } catch (error) {
            if (!this.active) return;
            cc.error("Royal Slots spin failed", { requestId, error });
            this.message(this.t("结果未确认，正在恢复", "Checking spin result", "結果を確認中"));
            await this.recover(requestId);
        } finally {
            if (this.active) this.setBusy(false);
        }
    }

    private async recover(requestId: string): Promise<void> {
        if (!requestId) return;
        this.pendingId = requestId;
        this.setBusy(true);
        for (let attempt = 0; attempt < 6 && this.active; attempt++) {
            try {
                const response = await RoyalSlotsApi.round(requestId);
                if (!this.active) return;
                if (response.code === 0 && response.data) {
                    this.acceptRound(response.data);
                    if (response.data.status !== 0) return;
                } else if (response.code === 1001) {
                    this.clearPending();
                    return;
                }
            } catch (error) {
                cc.warn("Royal Slots round recovery retry", requestId, attempt, error);
            }
            await new Promise(resolve => setTimeout(resolve, 1500));
        }
        if (this.active) {
            this.setBusy(false);
            this.message(this.t("结算未完成，重新进入后继续恢复", "Settlement pending. Reopen to recover.", "精算待ちです"));
        }
    }

    private acceptRound(round: RoyalSlotsRound): void {
        if (round.status === 0) {
            this.message(this.t("结算中…", "Settling…", "精算中…"));
            return;
        }
        if (round.status === 2) {
            this.clearPending();
            this.message(this.t("金币不足", "Insufficient coins", "コイン不足"));
            return;
        }
        if (round.status !== 1 || !round.matrix || round.matrix.length !== 5 || round.matrix.some(column => !column || column.length !== 3)) {
            cc.error("Royal Slots invalid settled round", round);
            return;
        }
        this.clearPending();
        for (let column = 0; column < 5; column++) {
            for (let row = 0; row < 3; row++) {
                this.label(`ReelsArea/ReelViewport/Reel0${column + 1}/Symbol0${row + 1}`, this.symbolText(round.matrix[column][row]));
                const symbolNode = this.find(`ReelsArea/ReelViewport/Reel0${column + 1}/Symbol0${row + 1}`);
                const colors = [new cc.Color(255, 65, 65), new cc.Color(255, 211, 50),
                    new cc.Color(70, 175, 255), new cc.Color(255, 177, 60),
                    new cc.Color(255, 222, 82), new cc.Color(93, 223, 255),
                    new cc.Color(255, 95, 155)];
                if (symbolNode) symbolNode.color = colors[(round.matrix[column][row] - 1) % colors.length] || cc.Color.WHITE;
            }
        }
        this.label("TopBar/BalanceArea/BalanceLabel", Number(round.balanceAfter || 0).toLocaleString());
        this.label("ResultArea/WinAmountLabel", Number(round.winCoins || 0).toLocaleString());
        this.message((round.winCoins || 0) > 0 ? this.t("恭喜中奖", "YOU WIN", "当たり") : this.t("再试一次", "TRY AGAIN", "もう一度"));
        this.setBusy(false);
    }

    private symbolText(id: number): string {
        const symbols = this.paytable && this.paytable.symbols;
        const symbol = symbols && symbols.find(item => item.id === id);
        if (!symbol) return String(id);
        return id === 4 ? "♛7" : id === 5 ? "●7" : id === 6 ? "◆7" : id === 7 ? "♦7" : "7";
    }

    private clearPending(): void {
        this.pendingId = "";
        cc.sys.localStorage.removeItem(this.pendingKey());
    }

    private setBusy(value: boolean): void {
        this.busy = value;
        this.refreshText();
    }

    private message(value: string): void {
        this.label("ResultArea/ResultLabel", value);
    }

    private async showHistory(page: number): Promise<void> {
        if (page < 1 || (this.historyPage > 0 && page > this.historyPages)) return;
        try {
            const response = await RoyalSlotsApi.history(page, 8);
            if (!this.active) return;
            if (response.code !== 0 || !response.data) throw new Error(response.msg || "History unavailable");
            this.closeOverlay();
            this.historyPage = page;
            this.historyPages = Math.max(1, response.data.pages || 1);
            this.find("OverlayLayer/HistoryPopup").active = true;
            this.renderHistory(response.data);
        } catch (error) {
            cc.error("Royal Slots history load failed", error);
            this.message(this.t("记录加载失败", "History unavailable", "履歴を読み込めません"));
        }
    }

    private renderHistory(page: RoyalSlotsPage): void {
        for (let i = 0; i < 8; i++) {
            const item = page.records && page.records[i];
            this.label(`OverlayLayer/HistoryPopup/Row0${i + 1}`,
                item ? `#${item.roundId}  -${item.betCoins} / +${item.winCoins}  ${this.t("金币", "Coins", "コイン")}` : "");
        }
        this.label("OverlayLayer/HistoryPopup/PageLabel", `${page.current} / ${Math.max(1, page.pages)}`);
    }

    private showPaytable(): void {
        if (!this.paytable) return;
        this.closeOverlay();
        this.find("OverlayLayer/PaytablePopup").active = true;
        for (let i = 0; i < 7; i++) {
            const item = this.paytable.symbols[i];
            this.label(`OverlayLayer/PaytablePopup/Row0${i + 1}`,
                item ? `${item.name}    3: ${item.pays["3"] || 0}    4: ${item.pays["4"] || 0}    5: ${item.pays["5"] || 0}` : "");
        }
    }

    private closeOverlay(): void {
        ["HistoryPopup", "PaytablePopup"].forEach(name => {
            const node = this.find(`OverlayLayer/${name}`);
            if (node) node.active = false;
        });
    }

    private async back(): Promise<void> {
        try {
            await SceneUtil.loadScene("hall");
        } catch (error) {
            cc.error("Return to hall failed", error);
        }
    }
}
