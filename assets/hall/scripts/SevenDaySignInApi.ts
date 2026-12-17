import Config from "../../scripts/config/Config";
import UserData from "../../scripts/login/entity/UserData";
import Http from "../../scripts/util/Http";
import { ServerMsg } from "../../scripts/login/entity/ServerMsg";

export interface SignInReward {
    day: number;
    assetType: number;
    amount: number;
    claimed: boolean;
}

export interface SignInStatus {
    activityId: number;
    cycleStartAt: number;
    currentDay: number;
    canClaim: boolean;
    claimedDays: number[];
    rewards: SignInReward[];
}

export default class SevenDaySignInApi {
    private static headers(): { [key: string]: string } {
        const user = UserData.get();
        return { token: user ? user.token : "" };
    }

    public static status(activityId: number = 1001): Promise<ServerMsg<SignInStatus>> {
        return Http.postAsync<ServerMsg<SignInStatus>>(
            `${Config.API_URL}/activity/sign-in/status`,
            { activityId },
            this.headers()
        );
    }

    public static claim(activityId: number = 1001): Promise<ServerMsg<SignInStatus>> {
        return Http.postAsync<ServerMsg<SignInStatus>>(
            `${Config.API_URL}/activity/sign-in/claim`,
            { activityId },
            this.headers()
        );
    }
}
