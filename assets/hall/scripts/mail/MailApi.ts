import Config from "../../../scripts/config/Config";
import UserData from "../../../scripts/login/entity/UserData";
import { ServerMsg } from "../../../scripts/login/entity/ServerMsg";
import Http from "../../../scripts/util/Http";

export interface MailRecord {
    mailId: string;
    category: number;
    title: string;
    content?: string;
    rewardCoins: number;
    publishAt: number;
    expireAt?: number;
    readAt?: number;
    claimedAt?: number;
    unread: boolean;
    claimable: boolean;
}

export interface MailPage {
    records: MailRecord[];
    total: number;
    current: number;
    size: number;
    pages: number;
}

export interface MailSummary {
    inboxCount: number;
    systemCount: number;
    unreadCount: number;
    unclaimedCount: number;
    redDot: boolean;
}

export interface MailClaimResult {
    claimedCount: number;
    rewardCoins: number;
    gold: number;
}

export default class MailApi {
    private static headers(): { [key: string]: string } {
        const user = UserData.get();
        return { token: user ? user.token : "" };
    }

    private static url(path: string): string {
        return `${Config.API_URL}/mail${path}`;
    }

    public static summary(): Promise<ServerMsg<MailSummary>> {
        return Http.getAsync<ServerMsg<MailSummary>>(this.url("/summary"), this.headers());
    }

    public static balance(): Promise<ServerMsg<{ gold: number }>> {
        return Http.postAsync<ServerMsg<{ gold: number }>>(
            `${Config.API_URL}/user/balance`, {}, this.headers());
    }

    public static list(category: number, page: number, size: number, language: string): Promise<ServerMsg<MailPage>> {
        const query = `?category=${category}&page=${page}&size=${size}&language=${encodeURIComponent(language)}`;
        return Http.getAsync<ServerMsg<MailPage>>(this.url(`/list${query}`), this.headers());
    }

    public static detail(mailId: string, language: string): Promise<ServerMsg<MailRecord>> {
        return Http.getAsync<ServerMsg<MailRecord>>(
            this.url(`/${mailId}?language=${encodeURIComponent(language)}`), this.headers());
    }

    public static claim(mailId: string): Promise<ServerMsg<MailClaimResult>> {
        return Http.postAsync<ServerMsg<MailClaimResult>>(this.url(`/${mailId}/claim`), {}, this.headers());
    }

    public static claimAll(): Promise<ServerMsg<MailClaimResult>> {
        return Http.postAsync<ServerMsg<MailClaimResult>>(this.url("/claim-all"), {}, this.headers());
    }

    public static deleteRead(category: number): Promise<ServerMsg<number>> {
        return Http.postAsync<ServerMsg<number>>(this.url(`/delete-read?category=${category}`), {}, this.headers());
    }

    public static deleteAll(category: number): Promise<ServerMsg<number>> {
        return Http.postAsync<ServerMsg<number>>(this.url(`/delete-all?category=${category}`), {}, this.headers());
    }
}
