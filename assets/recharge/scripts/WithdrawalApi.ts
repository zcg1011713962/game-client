import Config from "../../scripts/config/Config";
import Http from "../../scripts/util/Http";
import UserData from "../../scripts/login/entity/UserData";
import { ServerMsg } from "../../scripts/login/entity/ServerMsg";

export interface WithdrawalConfig {
    enabled: boolean;
    network: string;
    balanceCoins: number;
    coinsPerUsdt: number;
    minCoins: number;
    maxCoins: number;
    feeUsdt: string;
}

export interface WithdrawalQuote {
    coins: number;
    network: string;
    address: string;
    grossUsdt: string;
    feeUsdt: string;
    netUsdt: string;
}

export interface WithdrawalOrder extends WithdrawalQuote {
    id: number;
    status: number;
    reviewRemark: string | null;
    createdAt: string;
    updatedAt: string;
}

export default class WithdrawalApi {
    static config(): Promise<WithdrawalConfig> { return this.post("config", {}); }
    static quote(coins: number, address: string): Promise<WithdrawalQuote> { return this.post("quote", { coins, address }); }
    static create(requestId: string, coins: number, address: string): Promise<WithdrawalOrder> {
        return this.post("create", { requestId, coins, address });
    }
    static history(page: number): Promise<WithdrawalOrder[]> { return this.post("history", { page }); }

    private static async post<T>(path: string, data: any): Promise<T> {
        const user = UserData.get();
        if (!user || !user.token) throw new Error("Please sign in first");
        const response = await Http.postAsync<ServerMsg<T>>(
            Config.API_URL + "/withdrawal/" + path, data, { token: user.token });
        if (!response || response.code !== 0) {
            throw new Error(response && response.msg ? response.msg : "Withdrawal service is unavailable");
        }
        return response.data;
    }
}
