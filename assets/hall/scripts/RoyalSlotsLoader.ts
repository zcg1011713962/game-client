export default class RoyalSlotsLoader {
    private static pending: Promise<void> = null;

    public static open(onProgress?: (loaded: number, total: number) => void): Promise<void> {
        if (this.pending) return this.pending;
        this.pending = new Promise<void>((resolve, reject) => {
            cc.assetManager.loadBundle("royal_slots", (bundleError, bundle) => {
                if (bundleError || !bundle) {
                    reject(bundleError || new Error("Royal Slots bundle is unavailable"));
                    return;
                }
                bundle.loadScene("RoyalSlots", (finished, total) => {
                    if (onProgress) onProgress(finished, total);
                }, (sceneError, scene) => {
                    if (sceneError || !scene) {
                        reject(sceneError || new Error("Royal Slots scene is unavailable"));
                        return;
                    }
                    cc.director.runScene(scene, () => resolve());
                });
            });
        });
        this.pending.then(() => { this.pending = null; }, () => { this.pending = null; });
        return this.pending;
    }
}
