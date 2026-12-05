import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

// PyYAML is included with ESPHome. Run the exact scripts from the dashboard YAML.
const readYaml = path => JSON.parse(execFileSync(process.env.PYTHON || 'python3', [
  '-c', 'import json,sys,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1]))))', path
], { encoding: 'utf8' }));
const config = readYaml('dashboard/button-card-templates.yaml').button_card_templates.recliner_hold;
const controls = readYaml('dashboard/controls.yaml').cards[0].cards;
function delayed() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
function bench(respond = () => ({ accepted: true, session: 'one', grant: 'next' })) {
  const calls = [];
  const timers = new Map();
  let time = 0, id = 0;
  const card = Object.assign(new EventTarget(), {
    isConnected: true, setAttribute() {}, getAttribute() { return null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 80, bottom: 60 })
  });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const win = new EventTarget();
  const entity = { entity_id: config.entity, state: 'Bench idle' };
  const connection = Object.assign(new EventTarget(), {
    connected: true,
    async sendMessagePromise(msg) {
      assert.equal(msg.type, 'call_service');
      assert.equal(msg.domain, 'esphome');
      const action = msg.service.replace(/^smart_recliner_bench_/, '');
      assert.equal(msg.return_response, action === 'release' ? undefined : true);
      const data = structuredClone(msg.service_data);
      calls.push([action, data]);
      return { response: await respond(action, data) };
    }
  });
  const variables = { node: config.variables.node, direction: 'extend' };
  const context = vm.createContext({ variables, entity, states: { [config.entity]: entity },
    hass: { connection }, window: win, document: doc, AbortController,
    performance: { now: () => time }, card,
    setTimeout(fn, delay) { timers.set(++id, { fn, at: time + delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  });
  function run(template) {
    const code = template.trim().slice(3, -3);
    return vm.runInContext('(function () {' + code + '}).call(card)', context);
  }
  variables.begin = run(config.variables.begin);
  run(config.variables.keyboard.value);
  const event = (type, props = {}) => Object.assign(new Event(type), props);
  return { calls, card, doc, win, connection, entity, event,
    press: () => run(config.press_action.javascript),
    release: () => run(config.release_action.javascript),
    async tick(ms) {
      time += ms;
      for (const [id, timer] of [...timers]) {
        if (timers.has(id) && timer.at <= time) { timers.delete(id); timer.fn(); }
      }
      await flush();
    }
  };
}

test('two directions share a template and Stop calls the global firmware button', () => {
  assert.deepEqual(controls.slice(0, 2).map(c => [c.type, c.template, c.variables.direction]),
    ['extend', 'retract'].map(direction => ['custom:button-card', 'recliner_hold', direction]));
  assert.equal(controls[2].tap_action.perform_action, 'button.press');
  assert.equal(controls[2].tap_action.target.entity_id, 'button.smart_recliner_stop');
});

test('one reservation per hold, sequenced single-use grants, one release', async () => {
  const b = bench();
  b.press(); b.press(); await flush(); await b.tick(100);
  b.release(); b.release(); await b.tick(500);
  assert.deepEqual(b.calls, [
    ['reserve', { direction: 'extend' }],
    ['advance', { session: 'one', grant: 'one', sequence: 0 }],
    ['advance', { session: 'one', grant: 'next', sequence: 1 }],
    ['release', { session: 'one' }]
  ]);
});

test('late reservation after finger-up releases only the old session', async () => {
  const old = delayed(); let request = 0;
  const b = bench(action => action === 'reserve' && ++request === 1 ? old.promise :
    { accepted: true, session: 'new', grant: 'new-grant' });
  b.press(); b.release(); b.press(); await flush();
  old.resolve({ accepted: true, session: 'old' }); await flush();
  await b.tick(100); b.release();
  assert.deepEqual(b.calls.filter(([a]) => a === 'advance').map(([,d]) => d.session), ['new', 'new']);
  assert.deepEqual(b.calls.filter(([a]) => a === 'release').map(([,d]) => d.session), ['old', 'new']);
});

test('late or denied advances never schedule another renewal', async () => {
  for (const reason of ['released', 'stalled', 'denied', 'error']) {
    const reply = delayed();
    const b = bench(action => {
      if (action === 'advance' && reason === 'error') throw Error('offline');
      return action === 'advance' ? reply.promise : { accepted: true, session: 'one' };
    });
    b.press(); await flush();
    if (reason === 'released') b.release();
    if (reason === 'stalled') await b.tick(250);
    reply.resolve({ accepted: reason !== 'denied', grant: 'late' }); await flush(); await b.tick(500);
    assert.deepEqual(b.calls.map(([a]) => a), ['reserve', 'advance', 'release']);
  }
});

test('a late reservation at the watchdog boundary cannot start a preview', async () => {
  const reply = delayed(); const b = bench(() => reply.promise);
  b.press(); await b.tick(250); reply.resolve({ accepted: true, session: 'one' }); await flush();
  assert.deepEqual(b.calls.map(([a]) => a), ['reserve', 'release']);
});

test('focus loss, leaving the button, page hide and pointer cancellation stop renewals', async () => {
  for (const type of ['blur', 'pointermove', 'pointercancel', 'pointerup', 'touchend', 'visibilitychange', 'pagehide']) {
    const b = bench(); b.press(); await flush();
    if (type === 'visibilitychange') { b.doc.hidden = true; b.doc.dispatchEvent(b.event(type)); }
    else b.win.dispatchEvent(b.event(type, {clientX: 81, clientY: 20}));
    await b.tick(200);
    assert.deepEqual(b.calls.map(([a]) => a), ['reserve', 'advance', 'release'], type);
  }
});

test('hidden, detached or faulted controls never start or continue a hold', async () => {
  for (const block of [b => b.doc.hidden = true, b => b.card.isConnected = false,
                       b => b.entity.state = 'Fault latched', b => b.entity.state = 'unavailable']) {
    const b = bench(); b.press(); await flush(); block(b); await b.tick(100); b.press();
    assert.deepEqual(b.calls.map(([a]) => a), ['reserve', 'advance', 'release']);
  }
});

test('reconnect needs a new press', async () => {
  const b = bench(); b.press(); await flush(); b.connection.connected = false;
  b.connection.dispatchEvent(b.event('disconnected')); b.press();
  b.connection.connected = true; await b.tick(200);
  assert.deepEqual(b.calls.map(([a]) => a), ['reserve', 'advance']);
});

test('keyboard auto-repeat and unrelated key releases cannot start or cancel another hold', async () => {
  const b = bench();
  const key = (type, key, repeat = false) => (type === 'keydown' ? b.card : b.win)
    .dispatchEvent(b.event(type, { key, repeat }));
  key('keydown','Enter'); key('keydown','Enter',true); key('keyup','Shift'); await flush();
  await b.tick(100); key('keyup','Enter'); await b.tick(200);
  assert.deepEqual(b.calls.map(([a]) => a), ['reserve','advance','advance','release']);
});
