export type Locale = "zh-CN" | "en-US" | "ja-JP";
export type TextRole = "title" | "button" | "body" | "small" | "taskTitle" | "taskBody";

const DICT: { [key: string]: { [key in Locale]?: string } } = {
    "hall.deposit": { "zh-CN": "\u5145\u503c", "en-US": "Deposit", "ja-JP": "\u5165\u91d1" },
    "hall.quickPlay": { "zh-CN": "\u5feb\u901f\u5f00\u59cb", "en-US": "Quick Play", "ja-JP": "\u30af\u30a4\u30c3\u30af\u30d7\u30ec\u30a4" },
    "hall.withdraw": { "zh-CN": "\u63d0\u73b0", "en-US": "Withdraw", "ja-JP": "\u51fa\u91d1" },
    "hall.recommend": { "zh-CN": "推荐", "en-US": "Featured", "ja-JP": "おすすめ" },
    "hall.slots": { "zh-CN": "老虎机", "en-US": "Slots", "ja-JP": "スロット" },
    "hall.new": { "zh-CN": "新游", "en-US": "New", "ja-JP": "新作" },
    "hall.jackpot": { "zh-CN": "大奖池", "en-US": "Jackpot", "ja-JP": "ジャックポット" },
    "hall.all": { "zh-CN": "全部", "en-US": "All", "ja-JP": "すべて" },
    "hall.viewAll": { "zh-CN": "查看全部", "en-US": "View All", "ja-JP": "すべて見る" },
    "hall.comingSoon": { "zh-CN": "敬请期待", "en-US": "Coming soon", "ja-JP": "近日公開" },
    "hall.dailySign": { "zh-CN": "每日签到", "en-US": "Daily Sign-in", "ja-JP": "毎日サインイン" },
    "hall.dailyReward": { "zh-CN": "每日奖励", "en-US": "Daily Reward", "ja-JP": "毎日報酬" },
    "hall.online": { "zh-CN": "{0} 在线", "en-US": "{0} Online", "ja-JP": "{0}人オンライン" },
    "hall.weeklyRecommend": { "zh-CN": "本周推荐", "en-US": "Weekly Picks", "ja-JP": "今週のおすすめ" },
    "hall.startNow": { "zh-CN": "立即开始", "en-US": "Play Now", "ja-JP": "今すぐプレイ" },
    "hall.signReward": { "zh-CN": "签到领好礼", "en-US": "Sign-in Reward", "ja-JP": "ログイン報酬" },
    "hall.onlineReward": { "zh-CN": "在线领奖励", "en-US": "Online Reward", "ja-JP": "オンライン報酬" },
    "toast.moreGames": { "zh-CN": "更多游戏敬请期待", "en-US": "More games coming soon", "ja-JP": "新しいゲームをお楽しみに" },
    "toast.comingSoon": { "zh-CN": "敬请期待", "en-US": "Coming soon", "ja-JP": "近日公開" },
    "toast.signClosed": { "zh-CN": "每日签到暂未开放", "en-US": "Daily sign-in is not available yet", "ja-JP": "毎日サインインは近日公開" },
    "toast.rewardClosed": { "zh-CN": "每日奖励暂未开放", "en-US": "Daily rewards are not available yet", "ja-JP": "毎日報酬は近日公開" },
    "toast.network": { "zh-CN": "请检查网络", "en-US": "Please check your network", "ja-JP": "ネットワークを確認してください" },
    "toast.serverError": { "zh-CN": "服务器异常", "en-US": "Server error", "ja-JP": "サーバーエラー" },
    "toast.buySuccess": { "zh-CN": "购买成功", "en-US": "Purchase successful", "ja-JP": "購入しました" },
    "toast.buyFailed": { "zh-CN": "购买失败", "en-US": "Purchase failed", "ja-JP": "購入に失敗しました" },
    "mail.inbox": { "zh-CN": "收件箱", "en-US": "Inbox", "ja-JP": "受信箱" },
    "mail.system": { "zh-CN": "系统", "en-US": "System", "ja-JP": "システム" },
    "mail.claim": { "zh-CN": "领取", "en-US": "Claim", "ja-JP": "受け取る" },
    "mail.claimAll": { "zh-CN": "全部领取", "en-US": "Claim All", "ja-JP": "すべて受け取る" },
    "mail.deleteRead": { "zh-CN": "删除已读", "en-US": "Delete Read", "ja-JP": "既読を削除" },
    "mail.deleteAll": { "zh-CN": "删除全部", "en-US": "Delete All", "ja-JP": "すべて削除" },
    "mail.claimedStatus": { "zh-CN": "已领取", "en-US": "Claimed", "ja-JP": "受取済み" },
    "mail.claimed": { "zh-CN": "领取成功", "en-US": "Reward claimed", "ja-JP": "受け取りました" },
    "mail.loadFailed": { "zh-CN": "邮件加载失败", "en-US": "Failed to load mail", "ja-JP": "メールを読み込めません" },
    "mail.actionFailed": { "zh-CN": "邮件操作失败", "en-US": "Mail action failed", "ja-JP": "メール操作に失敗しました" },
};

export default class I18n {
    private static locale: Locale = "en-US";

    public static getLocale(): Locale { return this.locale; }

    public static setLocale(locale: Locale): void {
        this.locale = locale || "zh-CN";
        cc.sys.localStorage.setItem("locale", this.locale);
        cc.systemEvent.emit("LOCALE_CHANGED", this.locale);
    }

    public static t(key: string, ...args: any[]): string {
        const entry = DICT[key];
        let value = (entry && (entry[this.locale] || entry["zh-CN"])) || key;
        args.forEach((arg, index) => value = value.replace(`{${index}}`, String(arg)));
        return value;
    }

    public static translateText(text: string): string {
        const map: { [key: string]: string } = {
            "更多游戏敬请期待": "toast.moreGames",
            "敬请期待": "toast.comingSoon",
            "每日签到暂未开放": "toast.signClosed",
            "每日奖励暂未开放": "toast.rewardClosed",
            "请检查网络": "toast.network",
            "服务器异常": "toast.serverError",
            "购买成功": "toast.buySuccess",
            "购买失败": "toast.buyFailed",
        };
        const key = map[text];
        return key ? this.t(key) : text;
    }

    public static applyTypography(label: cc.Label, role: TextRole = "body"): void {
        if (!label) return;
        const baseSize: { [key in TextRole]: number } = {
            title: 36,
            button: 24,
            body: 20,
            small: 16,
            taskTitle: 18,
            taskBody: 16,
        };
        const ratio = this.locale === "zh-CN" ? 1 : this.locale === "ja-JP" ? 0.92 : 0.86;
        label.fontSize = Math.round(baseSize[role] * ratio);
        label.lineHeight = Math.round(label.fontSize * 1.25);
        label.overflow = cc.Label.Overflow.SHRINK;
        label.enableWrapText = true;
    }

    public static fitLabel(label: cc.Label, role: TextRole = "body"): void {
        this.applyTypography(label, role);
    }
}
