// Home Assistant module resource. One gesture owns one short board reservation.
export class HoldGesture {
  constructor(call, report, clock = () => performance.now()) {
    this.call = call;
    this.report = report;
    this.clock = clock;
    this.active = null;
  }

  async begin(direction) {
    if (this.active) return;
    const gesture = { session: "", sequence: 0, last: this.clock() };
    this.active = gesture;
    this.report("Requesting preview");
    try {
      const reply = await this.call("reserve", { direction }, true);
      if (!reply?.accepted || !reply.session) throw Error("Controller declined the preview");
      gesture.session = reply.session;
      gesture.grant = reply.session;
      if (this.active !== gesture) {
        await this.call("release", { session: gesture.session }, false);
        return;
      }
      const renew = async () => {
        if (this.active !== gesture) return;
        try {
          const now = this.clock();
          if (now - gesture.last >= 250) throw Error("Hold interrupted");
          gesture.last = now;
          const response = await this.call("advance", {
            session: gesture.session, grant: gesture.grant, sequence: gesture.sequence++
          }, true);
          if (this.active !== gesture) return;
          if (!response?.accepted || !response.grant) throw Error("Preview expired or canceled");
          gesture.grant = response.grant;
          this.report(direction === "extend" ? "Extend preview" : "Retract preview");
          gesture.timer = setTimeout(renew, 100);
        } catch (error) {
          if (this.active === gesture) this.end(error.message);
        }
      };
      await renew();
    } catch (error) {
      if (this.active === gesture) this.end(error.message);
    }
  }

  end(message = "Released") {
    const gesture = this.active;
    if (!gesture) return;
    this.active = null;
    clearTimeout(gesture.timer);
    this.report(message);
    if (gesture.session) {
      this.call("release", { session: gesture.session }, false).catch(() => {
        if (!this.active) this.report("Release unconfirmed");
      });
    }
  }
}

if (globalThis.customElements && !customElements.get("smart-recliner-card")) {
  class SmartReclinerCard extends HTMLElement {
    setConfig(config) {
      const node = config.node || "smart_recliner";
      if (!/^[a-z0-9_]+$/.test(node)) throw Error("Invalid ESPHome action prefix");
      this.gesture?.end();
      const stop = config.stop_entity || "button.smart_recliner_stop";
      this.status = config.status_entity || "sensor.smart_recliner_control_status";
      this.stopEntity = stop;
      this.innerHTML = `<ha-card header="Recliner bench"><div class="controls">
        <button data-dir="extend">Hold to extend</button><button data-dir="retract">Hold to retract</button>
        <button class="stop">Stop</button></div><p aria-live="polite"></p><small></small></ha-card>
        <style>smart-recliner-card .controls{display:flex;flex-wrap:wrap;gap:8px;padding:4px 16px}
        smart-recliner-card button{min-height:44px;padding:0 12px;border:1px solid var(--divider-color);
        border-radius:8px;background:var(--card-background-color);color:var(--primary-text-color);
        touch-action:none;user-select:none;font:inherit}smart-recliner-card p,smart-recliner-card small{
        display:block;margin:8px 16px;padding-bottom:8px}</style>`;
      const report = msg => { this.querySelector("small").textContent = msg; };
      this.gesture = new HoldGesture(async (action, data, response) => {
        const result = await this._hass.connection.sendMessagePromise({
          type: "call_service", domain: "esphome",
          service: node + "_bench_" + action, service_data: data,
          ...(response ? { return_response: true } : {})
        });
        return result?.response;
      }, report);
      this.cancel = () => { this.input = null; this.gesture.end(); };
      for (const button of this.querySelectorAll("[data-dir]")) {
        button.oncontextmenu = event => event.preventDefault();
        button.onpointerdown = event => {
          if (event.button !== 0 || !event.isPrimary || this.input !== null) return;
          event.preventDefault();
          button.setPointerCapture(event.pointerId);
          this.input = event.pointerId;
          this.gesture.begin(button.dataset.dir);
        };
        button.onpointermove = event => {
          const box = button.getBoundingClientRect();
          if (event.pointerId === this.input && (event.clientX < box.left ||
              event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom))
            this.cancel();
        };
        button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
          if (event.pointerId === this.input) this.cancel();
        };
        button.onkeydown = event => {
          if (![" ", "Enter"].includes(event.key)) return;
          event.preventDefault();
          if (event.repeat || this.input !== null) return;
          this.input = event.key;
          this.gesture.begin(button.dataset.dir);
        };
        button.onkeyup = event => { if (this.input === event.key) this.cancel(); };
        button.onblur = () => this.cancel();
      }
      this.input = null;
      this.querySelector(".stop").onclick = async () => {
        this.cancel();
        try {
          await this._hass.callService("button", "press", {}, { entity_id: stop });
          report("Stop sent");
        } catch { report("Stop unconfirmed"); }
      };
      this.renderState();
    }
    connectedCallback() {
      this.life?.abort();
      this.life = new AbortController();
      const options = { signal: this.life.signal };
      window.addEventListener("blur", () => this.cancel?.(), options);
      window.addEventListener("pagehide", () => this.cancel?.(), options);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) this.cancel?.();
      }, options);
    }
    disconnectedCallback() { this.life?.abort(); this.cancel?.(); }
    set hass(value) { this._hass = value; this.renderState(); }
    renderState() {
      if (!this.status || !this._hass) return;
      const state = this._hass.states[this.status]?.state;
      const online = !!state && state !== "unavailable" && state !== "unknown";
      this.querySelector("p").textContent = online ? state : "Controller unavailable";
      for (const button of this.querySelectorAll("[data-dir]"))
        button.disabled = !online || state === "Fault latched";
      if (!online || state === "Fault latched") this.cancel?.();
    }
    getCardSize() { return 2; }
  }
  customElements.define("smart-recliner-card", SmartReclinerCard);
}
