import test from "node:test";
import assert from "node:assert/strict";
import { HoldGesture } from "../dashboard/smart-recliner-card.js";

test("release before reservation response discards late Start", async () => {
  let reply;
  const calls = [];
  const gesture = new HoldGesture(async (name, data) => {
    calls.push(name);
    if (name === "reserve") return new Promise(resolve => { reply = resolve; });
  }, () => {});
  const press = gesture.begin("extend");
  gesture.end();
  reply({ accepted: true, session: "one" });
  await press;
  assert.deepEqual(calls, ["reserve", "release"]);
});

test("releasing an active hold sends one scoped release", async () => {
  const calls = [];
  const gesture = new HoldGesture(async (name, data) => {
    calls.push([name, data]);
    return { accepted: true, session: "one", grant: "next" };
  }, () => {});
  await gesture.begin("extend");
  await gesture.begin("retract");
  gesture.end();
  gesture.end();
  assert.deepEqual(calls, [
    ["reserve", { direction: "extend" }],
    ["advance", { session: "one", grant: "one", sequence: 0 }],
    ["release", { session: "one" }]
  ]);
});

test("a stale reservation response sends no advance", async () => {
  let clock = 0;
  const calls = [];
  const gesture = new HoldGesture(async name => {
    calls.push(name);
    clock += 300;
    return { accepted: true, session: "one", grant: "next" };
  }, () => {}, () => clock);
  await gesture.begin("extend");
  assert.deepEqual(calls, ["reserve", "release"]);
});

test("a rejected start cancels the gesture without retry", async () => {
  const calls = [];
  const gesture = new HoldGesture(async name => {
    calls.push(name);
    return { accepted: name === "reserve", session: "one" };
  }, () => {});
  await gesture.begin("retract");
  assert.deepEqual(calls, ["reserve", "advance", "release"]);
  assert.equal(gesture.active, null);
});

test("renewal echoes the grant returned by the board", async () => {
  const calls = [];
  let renewed;
  const second = new Promise(resolve => { renewed = resolve; });
  const gesture = new HoldGesture(async (name, data) => {
    if (name === "reserve") return { accepted: true, session: "id" };
    if (name === "advance") {
      calls.push(data);
      if (data.sequence === 1) renewed();
      return { accepted: true, grant: "board-grant-" + data.sequence };
    }
  }, () => {});
  await gesture.begin("extend");
  try {
    await second;
    assert.deepEqual(calls.map(x => x.grant), ["id", "board-grant-0"]);
  } finally { gesture.end(); }
});
