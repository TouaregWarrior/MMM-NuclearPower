Module.register("MMM-NuclearPower", {
  defaults: {
    width: "450px", updateInterval: 1800000, useColour: true,
    showOutages: true, showSummary: true, stations: []
  },
  getStyles() { return ["MMM-NuclearPower.css"]; },
  selectedRows() {
    const { stations } = this.config;
    return (this.result?.rows || []).filter(r => !stations.length || stations.includes(r.name));
  },
  getHeader() {
    const title = this.data.header ?? "British nuclear power";
    const checkedAt = this.result?.checkedAt;
    if (!title || !Number.isFinite(checkedAt)) return title;
    const time = new Date(checkedAt).toLocaleTimeString("en-GB", {
      timeZone: "Europe/London", hour: "2-digit", minute: "2-digit"
    });
    return title + " (" + time + ")";
  },
  start() { this.data.header ??= "British nuclear power"; this.resume(); },
  suspend() { clearInterval(this.timer); },
  resume() {
    this.suspend();
    const request = () => this.sendSocketNotification("NP_FETCH", {});
    request();
    this.timer = setInterval(request, Math.max(300000, Number(this.config.updateInterval)||1800000));
  },
  socketNotificationReceived(type, data) {
    if (type !== "NP_RESULT") return;
    this.result = data;
    this.updateDom(0);
  },
  getDom() {
    const root = document.createElement("div");
    const cfg = this.config;
    root.className = "np-panel small" + (cfg.useColour ? " np-colour" : "");
    root.style.width = typeof cfg.width === "number" ? cfg.width + "px" : cfg.width;
    function add(parent, cls, value="") {
      const el = document.createElement("div");
      el.className = cls;
      el.textContent = value;
      parent.appendChild(el);
      return el;
    }
    if (!this.result?.rows) {
      add(root,"np-note",this.result?.failed ? "EDF data unavailable · retrying automatically" : "Loading EDF readings…");
      return root;
    }
    const rows = this.selectedRows();
    if (!rows.length) {
      add(root,"np-note","Check station names in config.js");
      return root;
    }
    const sum = key => rows.reduce((n,r)=>n+r[key],0);
    const fmt = n => n.toLocaleString("en-GB");
    if (cfg.showSummary) {
      const summary = add(root,"np-summary");
      add(summary,"bright",fmt(sum("mw"))+" MW");
      add(summary,"",sum("online")+" of "+sum("count")+" reactors generating");
    }
    const head = add(root,"np-row np-head");
    for (const label of ["Station","Net MW","Rated MW","Status"]) add(head,"",label);
    for (const r of rows) {
      const row = add(root,"np-row");
      add(row,"",r.name);
      add(row,"bright",fmt(r.mw));
      add(row,"np-muted",fmt(r.rated));
      add(row,"np-state np-"+r.state,r.state);
    }
    const outages = rows.flatMap(r=>r.units.filter(u=>u.mw<=0).map(u=>({r,u})));
    if (cfg.showOutages && outages.length) {
      add(root,"np-head np-outages","Outages · expected return");
      for (const {r,u} of outages) {
        const row = add(root,"np-detail");
        add(row,"",r.name + (r.count===1 ? " TG" + u.generator : " R" + u.reactor));
        add(row,"np-muted",/^non[ -]planned$/i.test(u.category) ? "Unplanned" : u.category || "No output");
        const date = u.back?.match(/^([A-Za-z]{3})[a-z]* (\d{1,2}),? (\d{4})$/);
        add(row,"",date ? date[2]+" "+date[1]+" "+date[3] : u.back || "Unknown");
      }
    }
    const times = rows.map(r=>r.time);
    const oldest = Math.min(...times);
    const stamp = new Date(oldest).toLocaleString("en-GB",{timeZone:"Europe/London",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
    const warning = this.result.failed ? "Refresh failed · " : Date.now()-oldest>86400000 ? "Over 24h old · " : "";
    if (warning) add(root,"np-note np-Partial",warning+"EDF · "+(Math.max(...times)!==oldest?"oldest reading ":"")+stamp);
    return root;
  }
});
