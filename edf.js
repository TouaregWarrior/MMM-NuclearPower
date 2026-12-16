"use strict";

const capacity = { Hartlepool: 1185, "Heysham 1": 1155, "Heysham 2": 1230, "Sizewell B": 1198, Torness: 1190 };
const url = "https://www.edfenergy.com/energy/power-station/daily-statuses";

function parse(html) {
  const blocks = html.split(/<a\b[^>]*href=["'][^"']*\/power-stations\//i).slice(1);
  return Object.entries(capacity).map(([name, rated]) => {
    const block = blocks.find(b => b.split("</a>")[0].endsWith(">" + name) && b.includes("Generation (MW)"));
    if (!block) throw Error("Missing EDF station " + name);
    const time = Date.parse(block.match(/data as at[\s\S]*?<time[^>]*datetime="([^"]+)"/i)?.[1]);
    const plain = block.split("Nominal full load refers")[0].replace(/<[^>]+>/g," ")
      .replace(/&nbsp;|&#160;/g," ").replace(/\s+/g," ").trim();
    const reactors = plain.split(/ Reactor (\d+) /i);
    const units = [];
    for (let i=1; i<reactors.length; i+=2) {
      const parts = reactors[i+1].split(/Turbine Generator (\d+) /i);
      for (let j=1; j<parts.length; j+=2) {
        const s = parts[j+1];
        const mw = Number(s.match(/^(-?\d+)\s*MW\b/i)?.[1]);
        if (!Number.isFinite(mw)) throw Error("Invalid output for " + name);
        const category = s.match(/Shutdown category (.*?) (?=Expected|Status|Date of)/i)?.[1];
        const back = s.match(/Expected return to service date (.*?) (?=Status|Date of)/i)?.[1];
        const status = s.match(/\bStatus (.*?)(?: Date of next|$)/i)?.[1]?.trim();
        units.push({ reactor: reactors[i], generator: parts[j], mw, category, back, status });
      }
    }
    if (!Number.isFinite(time) || units.length !== 2 || new Set(units.map(u=>u.generator)).size !== 2)
      throw Error("Incomplete EDF data for " + name);
    const online = new Set(units.filter(u=>u.mw>0).map(u=>u.reactor)).size;
    const count = new Set(units.map(u=>u.reactor)).size;
    const active = units.filter(u=>u.mw>0).length;
    const state = !active ? "Offline" : active<2 ? "Partial" :
      units.some(u=>/reduced|derated/i.test(u.status)) ? "Reduced" : "Online";
    return { name, rated, time, units, online, count, state, mw: units[0].mw + units[1].mw };
  });
}
module.exports = { parse, url };
