const NodeHelper = require("node_helper");
const { parse, url } = require("./edf");

module.exports = NodeHelper.create({
  async socketNotificationReceived(type) {
    if (type !== "NP_FETCH" || this.busy) return;
    if (!this.last || Date.now()-this.last >= 295000) {
      this.busy = true;
      try {
        const res = await fetch(url, {signal: AbortSignal.timeout(20000)});
        if (!res.ok) throw Error("EDF HTTP " + res.status);
        this.rows = parse(await res.text());
        this.checkedAt = Date.now();
        this.failed = false;
      } catch (error) {
        console.warn("[MMM-NuclearPower]", error.message);
        this.failed = true;
      } finally {
        this.last = Date.now();
        this.busy = false;
      }
    }
    this.sendSocketNotification("NP_RESULT", {rows:this.rows, failed:this.failed, checkedAt:this.checkedAt});
  }
});
