import Config from "../../../scripts/config/Config";
import UserData from "../../../scripts/login/entity/UserData";
import { ServerMsg } from "../../../scripts/login/entity/ServerMsg";
import Http from "../../../scripts/util/Http";

export interface RoyalSlotsState {
    gameId: number;
    configVersion: number;
    betCoins: number[];
    balance: number;
    lastRoundId: number | null;
    pendingRequestId: string | null;
}

export interface RoyalSlotsWinLine {
    lineIndex: number;
    symbolId: number;
    count: number;
    winCoins: number;
}

export interface RoyalSlotsRound {
    requestId: string;
    roundId: number;
    status: number;
    betCoins: number;
    configVersion: number;
    winCoins?: number;
    balanceAfter?: number;
    matrix?: number[][];
    winLines?: RoyalSlotsWinLine[];
    capped?: boolean;
}

export interface RoyalSlotsPage {
    records: RoyalSlotsRound[];
    total: number;
    current: number;
    size: number;
    pages: number;
}

export interface RoyalSlotsSymbol {
    id: number;
    name: string;
    pays: { [count: string]: number };
}

export interface RoyalSlotsPaytable {
    gameId: number;
    configVersion: number;
    enabled: boolean;
    columns: number;
    rows: number;
    betCoins: number[];
    paylines: number[][];
    symbols: RoyalSlotsSymbol[];
}

export default class RoyalSlotsApi {
    private static url(path: string): string {
        return `${Config.SLOTS_API_URL}/slots/royal${path}`;
    }

    private static headers(): { [key: string]: string } {
        const user = UserData.get();
        return { token: user ? user.token : "" };
    }

    private static get<T>(path: string): Promise<ServerMsg<T>> {
        const url = this.url(path);
        cc.log("[RoyalSlotsApi] GET", url);
        return Http.getAsync<ServerMsg<T>>(url, this.headers()).then(response => {
            cc.log("[RoyalSlotsApi] response", path, response && response.code, response && response.msg);
            return response;
        }, error => {
            cc.error("[RoyalSlotsApi] GET failed", url, error);
            throw error;
        });
    }

    public static state(): Promise<ServerMsg<RoyalSlotsState>> {
        return this.get<RoyalSlotsState>("/state");
    }

    public static spin(requestId: string, betCoins: number): Promise<ServerMsg<RoyalSlotsRound>> {
        const url = this.url("/spin");
        cc.log("[RoyalSlotsApi] POST", url, { requestId, betCoins });
        return Http.postAsync<ServerMsg<RoyalSlotsRound>>(url, { requestId, betCoins }, this.headers()).then(response => {
            cc.log("[RoyalSlotsApi] spin response", response && response.code, response && response.msg);
            return response;
        }, error => {
            cc.error("[RoyalSlotsApi] POST failed", url, error);
            throw error;
        });
    }

    public static round(requestId: string): Promise<ServerMsg<RoyalSlotsRound>> {
        return this.get<RoyalSlotsRound>(`/spin/${encodeURIComponent(requestId)}`);
    }

    public static history(current: number, size: number): Promise<ServerMsg<RoyalSlotsPage>> {
        return this.get<RoyalSlotsPage>(`/history?current=${current}&size=${size}`);
    }

    public static paytable(): Promise<ServerMsg<RoyalSlotsPaytable>> {
        return this.get<RoyalSlotsPaytable>("/paytable");
    }
}
