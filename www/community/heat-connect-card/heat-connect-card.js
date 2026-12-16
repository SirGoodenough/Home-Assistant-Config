// Indicator lamps for furnace connection.
// device_class connectivity: on is Connected, off is Disconnected.
class HeatConnectCard extends HTMLElement {
  static getStubConfig() {
    return {
      connected_when: "on",
      entities: [
        {
          entity: "binary_sensor.thermopi_furnace_pellet_stove_disable_2",
          name: "pellet",
        },
        {
          entity: "binary_sensor.thermopi_furnace_oil_heat_disable",
          name: "oil",
        },
      ],
    };
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.entities) || config.entities.length === 0) {
      throw new Error("heat-connect-card needs at least one entity");
    }
    for (const row of config.entities) {
      const entity = typeof row === "string" ? row : row && row.entity;
      if (!entity) {
        throw new Error("heat-connect-card entity entries need an entity id");
      }
    }
    this._config = config;
    this._connectedWhen = config.connected_when === "off" ? "off" : "on";
    if (!this._card) {
      this._card = document.createElement("ha-card");
      this._card.innerHTML = `
        <style>
          .wrap {
            display: flex;
            flex-wrap: wrap;
            gap: 16px 28px;
            padding: 16px;
          }
          .item {
            display: flex;
            align-items: center;
            gap: 10px;
            background: none;
            border: 0;
            padding: 0;
            color: var(--primary-text-color);
            font: inherit;
            cursor: pointer;
          }
          .lamp {
            width: 22px;
            height: 22px;
            border-radius: 50%;
            background: var(--lamp);
            box-shadow: 0 0 8px var(--lamp);
            flex: 0 0 auto;
          }
          .name {
            font-size: 1.05rem;
            line-height: 1;
          }
        </style>
        <div class="wrap"></div>
      `;
      this._rows = this._card.querySelector(".wrap");
      this.appendChild(this._card);
    }
    this._card.header = config.title || "";
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() {
    return 1;
  }

  _rowsConfig() {
    return this._config.entities.map((row) => {
      if (typeof row === "string") {
        return { entity: row, name: row };
      }
      return {
        entity: row.entity,
        name: row.name || row.entity,
      };
    });
  }

  _lamp(state) {
    if (state !== "on" && state !== "off") {
      return { color: "#9e9e9e", word: "unknown" };
    }
    const connected = state === this._connectedWhen;
    return connected
      ? { color: "#e53935", word: "connected" }
      : { color: "#43a047", word: "disconnected" };
  }

  _render() {
    if (!this._rows || !this._config) {
      return;
    }
    const hass = this._hass;
    this._rows.replaceChildren();
    for (const row of this._rowsConfig()) {
      const stateObj = hass && hass.states[row.entity];
      const state = stateObj ? stateObj.state : "unavailable";
      const lamp = this._lamp(state);
      const button = document.createElement("button");
      button.className = "item";
      button.type = "button";
      button.style.setProperty("--lamp", lamp.color);
      button.setAttribute("aria-label", `${row.name} ${lamp.word}`);
      button.title = stateObj
        ? `${row.name}: ${lamp.word}`
        : `${row.name}: entity not found`;
      button.addEventListener("click", () => {
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            bubbles: true,
            composed: true,
            detail: { entityId: row.entity },
          })
        );
      });

      const dot = document.createElement("span");
      dot.className = "lamp";
      dot.setAttribute("aria-hidden", "true");

      const name = document.createElement("span");
      name.className = "name";
      name.textContent = row.name;

      button.append(dot, name);
      this._rows.append(button);
    }
  }
}

customElements.define("heat-connect-card", HeatConnectCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "heat-connect-card",
  name: "Heat connect lights",
  description: "Red when a heat source is connected, green when it is not.",
});
