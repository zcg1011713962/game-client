export default class RechargeRes {
    private static _instance: RechargeRes = null;

    private rechargeBundle: cc.AssetManager.Bundle = null;
    public depositPrefab: cc.Prefab = null;
    public withdrawPrefab: cc.Prefab = null;
    public rechargeHistoryItemPrefab: cc.Prefab = null;

    public static get instance(): RechargeRes {
        if (!this._instance) {
            this._instance = new RechargeRes();
        }
        return this._instance;
    }

    private constructor() {}


    private loadRechargeBundle(): Promise<cc.AssetManager.Bundle> {
        return new Promise((resolve, reject) => {
            if (this.rechargeBundle) {
                resolve(this.rechargeBundle);
                return;
            }

            cc.assetManager.loadBundle("recharge", (err, bundle) => {
                if (err) {
                    cc.error("recharge bundle 加载失败:", err);
                    reject(err);
                    return;
                }

                this.rechargeBundle = bundle;
                resolve(bundle);
            });
        });
    }

    public async loadDepositPrefab(): Promise<cc.Prefab> {
        if (this.depositPrefab) return this.depositPrefab;
        const bundle = await this.loadRechargeBundle();
        return new Promise((resolve, reject) => {
            bundle.load("prefabs/DepositPopup", cc.Prefab, (err, prefab: cc.Prefab) => {
                if (err) { reject(err); return; }
                this.depositPrefab = prefab;
                resolve(prefab);
            });
        });
    }

    public async loadWithdrawPrefab(): Promise<cc.Prefab> {
        if (this.withdrawPrefab) return this.withdrawPrefab;
        const bundle = await this.loadRechargeBundle();
        return new Promise((resolve, reject) => {
            bundle.load("prefabs/WithdrawPopup", cc.Prefab, (err, prefab: cc.Prefab) => {
                if (err) { reject(err); return; }
                this.withdrawPrefab = prefab;
                resolve(prefab);
            });
        });
    }

    public async loadRechargeHistoryItemPrefab(): Promise<cc.Prefab> {
        if (this.rechargeHistoryItemPrefab) return this.rechargeHistoryItemPrefab;
        const bundle = await this.loadRechargeBundle();
        return new Promise((resolve, reject) => {
            bundle.load("prefabs/RechargeHistoryItem", cc.Prefab, (err, prefab: cc.Prefab) => {
                if (err) { reject(err); return; }
                this.rechargeHistoryItemPrefab = prefab;
                resolve(prefab);
            });
        });
    }

}
