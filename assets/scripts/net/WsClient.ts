import ToastManager from "../common/ToastManager";
import { Cmd } from "./Cmd";
export default class WsClient {
    private static _instance: WsClient = null;
    public static get instance(): WsClient { if (!this._instance) this._instance = new WsClient(); return this._instance; }
    private ws: WebSocket = null; private seq = 1; private url = ""; private forceClosed = false; private heartbeatTimer: any = null;
    private constructor() {}
    public connectAsync(baseUrl: string, token: string, _autoSyncRoomInfo = false): Promise<void> { return new Promise((resolve, reject) => { if (this.ws && this.ws.readyState === WebSocket.OPEN) { resolve(); return; } this.url = baseUrl + "?token=" + encodeURIComponent(token); this.ws = new WebSocket(this.url); this.ws.onopen = () => { this.startHeartbeat(); resolve(); }; this.ws.onerror = reject; this.ws.onmessage = e => this.handleMessage(e.data); this.ws.onclose = () => { this.stopHeartbeat(); if (!this.forceClosed) setTimeout(() => this.reconnect(), 3000); }; }); }
    public send(cmd: string, data: any = {}) { if (!this.ws || this.ws.readyState !== WebSocket.OPEN) { ToastManager.show("Network unavailable"); return; } this.ws.send(JSON.stringify({cmd, seq:this.seq++, data})); }
    public request(cmd: string, data: any = {}, _timeoutMs = 5000): Promise<any> { this.send(cmd, data); return Promise.resolve(null); }
    private reconnect() { if (this.forceClosed || !this.url) return; this.ws = new WebSocket(this.url); this.ws.onopen = () => this.startHeartbeat(); this.ws.onmessage = e => this.handleMessage(e.data); this.ws.onclose = () => { this.stopHeartbeat(); if (!this.forceClosed) setTimeout(() => this.reconnect(), 3000); }; }
    private handleMessage(text: string) { let msg: any; try { msg=JSON.parse(text); } catch (_) { return; } if (msg.cmd===Cmd.PONG) return; if (msg.cmd===Cmd.FORCE_LOGOUT) { ToastManager.showPersistent(msg.msg || "Logged out"); return; } if (typeof msg.cmd === "string") cc.systemEvent.emit("game:"+msg.cmd,msg.data); }
    private startHeartbeat() { this.stopHeartbeat(); this.heartbeatTimer=setInterval(()=>this.send(Cmd.PING),15000); }
    private stopHeartbeat() { if (this.heartbeatTimer) clearInterval(this.heartbeatTimer); this.heartbeatTimer=null; }
}
