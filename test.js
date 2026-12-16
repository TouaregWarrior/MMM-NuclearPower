const test = require("node:test");
const assert = require("node:assert/strict");
const { parse } = require("./edf");
const fixture = ["Torness","Hartlepool","Heysham 1","Heysham 2","Sizewell B"].map(name =>
  '<a href="/energy/power-stations/test">'+name+'</a> Generation (MW) data as at <time datetime="2026-12-15T12:00:00Z">12:00</time> Reactor 1 Turbine Generator 1 500 MW Status Nominal full load '+
  (name==="Sizewell B" ? "" : "Reactor 2 ") +
  "Turbine Generator 2 -10 MW Shutdown category Planned Expected return to service date Jan 1 2027 Status Offline "
).join("");
test("net imports, outages and shared reactor",()=>{
  const rows = parse(fixture);
  assert.equal(rows[0].mw,490);
  assert.equal(rows[3].count,1);
  assert.equal(rows[3].state,"Partial");
  assert.equal(rows[0].units[1].back,"Jan 1 2027");
  assert.equal(parse(fixture.replace("500 MW","0 MW"))[4].state,"Offline");
});
test("reject incomplete readings",()=>{
  assert.throws(()=>parse(""));
  assert.throws(()=>parse(fixture.replace("500 MW","unknown")));
});
test("retain previous data on request failure",async t=>{
  let now = 1800000000000;
  const helper = require("node:vm").runInNewContext(
    require("node:fs").readFileSync(__dirname+"/node_helper.js","utf8")+"\nmodule.exports",
    {Date:{now:()=>now},module:{},require:n=>n==="node_helper"?{create:x=>x}:require(n),AbortSignal,
      fetch:async()=>({ok:true,text:async()=>fixture})});
  helper.sendSocketNotification=(_,data)=>{helper.result=data;};
  await helper.socketNotificationReceived("NP_FETCH");
  assert.equal(helper.result.checkedAt,now);
  now+=60000;
  await helper.socketNotificationReceived("NP_FETCH");
  assert.equal(helper.result.checkedAt,now-60000);
  now+=1800000;
  await helper.socketNotificationReceived("NP_FETCH");
  assert.equal(helper.result.checkedAt,now);
  const checkedAt=now;
  now+=1800000;
  const previous=helper.result.rows;
  assert.equal(previous.length,5);
  helper.last=0;
  t.mock.method(AbortSignal,"timeout",()=>{throw Error("timeout");});
  await helper.socketNotificationReceived("NP_FETCH");
  assert.equal(helper.result.failed,true);
  assert.equal(helper.result.checkedAt,checkedAt);
  assert.equal(helper.result.rows,previous);
});

test("header follows successful checks and UK summer time", () => {
  let mod;
  require("node:vm").runInNewContext(require("node:fs").readFileSync(__dirname+"/MMM-NuclearPower.js","utf8"),
    {Module:{register:(name, definition)=>{mod=definition;}}});
  mod.data={header:"Nuclear Power"};
  mod.config={stations:[]};
  assert.equal(mod.getHeader(),"Nuclear Power");
  mod.result={checkedAt:Date.parse("2026-06-15T15:47Z"),rows:[{name:"A",time:Date.parse("2026-06-15T11:00Z")},{name:"B",time:Date.parse("2026-06-15T12:05Z")}]};
  assert.equal(mod.getHeader(),"Nuclear Power (16:47)");
  mod.config.stations=["B"];
  assert.equal(mod.getHeader(),"Nuclear Power (16:47)");
});
