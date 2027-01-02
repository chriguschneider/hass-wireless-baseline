// Dead Parrot card. Shipped inside the integration and loaded on every
// dashboard by __init__.py (frontend.add_extra_js_url), so there is nothing
// to add under Settings -> Dashboards -> Resources.
//
// Plain ES module, no build step: what is committed is what the browser
// runs. Pure helpers are exported so vitest can test them in Node, where
// HTMLElement and customElements do not exist.
//
// The card decides nothing (ADR-0007): it groups what the incidents sensor
// says (ADR-0005) and calls dead_parrot.accept. It opens only when a
// group has a device: what nobody can act on is a number in the closed line.

export const CARD_VERSION = '0.1.0-beta.6';
export const CARD_TAG = 'dead-parrot-card';
export const DEFAULT_ENTITY = 'sensor.dead_parrot_incidents';

const DOMAIN = 'dead_parrot';
const CONFIRM_MS = 5000;
const DAY_MS = 86400000;
const GROUP_ORDER = ['gone', 'weaker', 'better', 'ongoing'];

const plural = (n, one, many) => (n === 1 ? one : many);

const RADIO = {
  en: { wifi: 'Wi-Fi', bluetooth: 'Bluetooth', zwave: 'Z-Wave' },
  de: { wifi: 'WLAN', bluetooth: 'Bluetooth', zwave: 'Z-Wave' },
};

export const TEXTS = {
  en: {
    asUsual: 'Wireless as usual',
    devices: (n) => plural(n, '1 device', `${n} devices`),
    deviceWeaker: (name) => `${name} weaker`,
    deviceGone: (name) => `${name} gone`,
    problems: (n) => plural(n, '1 device with problems', `${n} devices with problems`),
    countGone: (n) => `${n} gone`,
    countWeaker: (n) => `${n} weaker`,
    sharedTitle: (n, radio, kind) =>
      `${n} ${RADIO.en[radio] ?? radio} ${plural(n, 'device', 'devices')} ${kind === 'gone' ? 'gone' : 'weaker'} together`,
    oneCause: 'probably one cause',
    noData: 'No data',
    group: { gone: 'Gone', weaker: 'Weaker', better: 'Better', ongoing: 'For a long time' },
    noSignal: 'no signal',
    sinceTime: (time) => `since ${time}`,
    sinceToday: 'since today',
    sinceYesterday: 'since yesterday',
    forDays: (n) => `for ${n} days`,
    sharedEntry: (n, radio) => `${n} ${RADIO.en[radio] ?? radio} ${plural(n, 'device', 'devices')} together`,
    check: { wifi: 'check the access point', bluetooth: 'check the receiver' },
    acceptAll: 'All of these: normal now',
    accept: 'This is normal now',
    confirm: 'Sure? Learns again for 7 days',
    openDevice: 'Open device',
    usual: (v) => `usual ${v}`,
    now: (v) => `now ${v}`,
    asUsualCount: (n) => `${n} as usual`,
    learningCount: (n) => `${n} learning`,
    bars: ['none', 'weak', 'fair', 'good', 'strong'],
    barsAlt: (usual, now) => `usual ${usual}, now ${now}`,
  },
  de: {
    asUsual: 'Funk wie üblich',
    devices: (n) => plural(n, '1 Gerät', `${n} Geräte`),
    deviceWeaker: (name) => `${name} schlechter`,
    deviceGone: (name) => `${name} weg`,
    problems: (n) => plural(n, '1 Gerät mit Problemen', `${n} Geräte mit Problemen`),
    countGone: (n) => `${n} weg`,
    countWeaker: (n) => `${n} schlechter`,
    sharedTitle: (n, radio, kind) =>
      `${n} ${RADIO.de[radio] ?? radio}-${plural(n, 'Gerät', 'Geräte')} zugleich ${kind === 'gone' ? 'weg' : 'schlechter'}`,
    oneCause: 'vermutlich eine gemeinsame Ursache',
    noData: 'Keine Daten',
    group: { gone: 'Weg', weaker: 'Schlechter', better: 'Besser', ongoing: 'Seit langem' },
    noSignal: 'kein Empfang',
    sinceTime: (time) => `seit ${time}`,
    sinceToday: 'seit heute',
    sinceYesterday: 'seit gestern',
    forDays: (n) => `seit ${n} Tagen`,
    sharedEntry: (n, radio) => `${n} ${RADIO.de[radio] ?? radio}-${plural(n, 'Gerät', 'Geräte')} zugleich`,
    check: { wifi: 'Access Point prüfen', bluetooth: 'Empfänger prüfen' },
    acceptAll: 'Für alle: jetzt normal',
    accept: 'Das ist jetzt normal',
    confirm: 'Sicher? Lernt 7 Tage neu',
    openDevice: 'Gerät öffnen',
    usual: (v) => `sonst ${v}`,
    now: (v) => `jetzt ${v}`,
    asUsualCount: (n) => `${n} wie üblich`,
    learningCount: (n) => plural(n, '1 lernt noch', `${n} lernen noch`),
    bars: ['keiner', 'schwach', 'mässig', 'gut', 'stark'],
    barsAlt: (usual, now) => `sonst ${usual}, jetzt ${now}`,
  },
};

export function languageOf(hass) {
  const language = String(hass?.locale?.language ?? hass?.language ?? 'en');
  const base = language.toLowerCase().split('-')[0];
  return base in TEXTS ? base : 'en';
}

/** Language, time zone and clock of the user, as the HA frontend sets them. */
export function localeContext(hass, now = new Date()) {
  const locale = hass?.locale ?? {};
  return {
    language: languageOf(hass),
    locale: locale.language ?? hass?.language ?? 'en',
    timeZone: locale.time_zone === 'server' ? hass?.config?.time_zone : undefined,
    hour12: locale.time_format === '12' ? true : locale.time_format === '24' ? false : undefined,
    now,
  };
}

/** Filled bars of a level: four from -55 dBm, three from -65, two from -75 (ADR-0007). */
export function signalBars(dbm) {
  if (typeof dbm !== 'number' || Number.isNaN(dbm)) return 0;
  if (dbm >= -55) return 4;
  if (dbm >= -65) return 3;
  if (dbm >= -75) return 2;
  return 1;
}

const isNumber = (v) => typeof v === 'number' && !Number.isNaN(v);

/** Difference of current against usual in dB, or null without both numbers. */
export function difference(device) {
  return isNumber(device?.usual) && isNumber(device?.current) ? device.current - device.usual : null;
}

function dayNumber(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return Date.UTC(get('year'), get('month') - 1, get('day')) / DAY_MS;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "since 11:49", "since yesterday", "for 3 days"; a date without time is "since today". */
export function formatSince(since, ctx) {
  if (!since) return '';
  const t = TEXTS[ctx.language] ?? TEXTS.en;
  const today = dayNumber(ctx.now, ctx.timeZone);
  const dateOnly = DATE_ONLY.exec(since);
  let date;
  let day;
  if (dateOnly) {
    day = Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) / DAY_MS;
  } else {
    date = new Date(since);
    if (Number.isNaN(date.getTime())) return '';
    day = dayNumber(date, ctx.timeZone);
  }
  const days = Math.max(0, today - day);
  if (days === 1) return t.sinceYesterday;
  if (days > 1) return t.forDays(days);
  if (!date) return t.sinceToday;
  const time = new Intl.DateTimeFormat(ctx.locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: ctx.timeZone,
    hour12: ctx.hour12,
  }).format(date);
  return t.sinceTime(time);
}

const problemKind = (kind) => (kind === 'gone' ? 'gone' : 'weaker');
const deviceKey = (d) => `d:${d.device_id ?? d.entity ?? d.name}`;
const deviceName = (d) => d.name ?? d.entity ?? '?';
const sinceTime = (since) => {
  if (!since) return null;
  const time = new Date(DATE_ONLY.test(since) ? `${since}T00:00:00Z` : since).getTime();
  return Number.isNaN(time) ? null : time;
};

function deviceEntry(device, kind, incident) {
  return {
    type: 'device',
    key: deviceKey(device),
    kind,
    device,
    incidentId: incident?.id,
    since: device.since ?? incident?.since,
  };
}

/** Largest difference first; without numbers by since, newest first. */
export function compareEntries(a, b) {
  const da = a.type === 'device' ? difference(a.device) : null;
  const db = b.type === 'device' ? difference(b.device) : null;
  if (da !== null && db !== null && Math.abs(da) !== Math.abs(db)) return Math.abs(db) - Math.abs(da);
  if (da !== null && db === null) return -1;
  if (da === null && db !== null) return 1;
  const sa = sinceTime(a.since);
  const sb = sinceTime(b.since);
  if (sa !== sb) return (sb ?? -Infinity) - (sa ?? -Infinity);
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

export const entryCount = (entry) => (entry.type === 'shared' ? entry.devices.length : 1);
const groupCount = (entries) => entries.reduce((sum, e) => sum + entryCount(e), 0);

/**
 * The sensor attributes as groups of entries. A recovered device and an
 * incident without devices left are not listed; an ongoing incident goes to
 * its own group; a shared incident is one entry in the group of its kind.
 */
export function summarize(attributes) {
  const attrs = attributes ?? {};
  const groups = { gone: [], weaker: [], better: [], ongoing: [] };
  for (const incident of Array.isArray(attrs.incidents) ? attrs.incidents : []) {
    const devices = (incident.devices ?? []).filter((d) => !d.recovered);
    if (!devices.length) continue;
    if (incident.shared) {
      const kind = problemKind(incident.kind);
      groups[incident.ongoing ? 'ongoing' : kind].push({
        type: 'shared',
        key: `i:${incident.id}`,
        kind,
        incident,
        since: incident.since,
        devices: devices.map((d) => deviceEntry(d, problemKind(d.kind ?? incident.kind), incident)).sort(compareEntries),
      });
      continue;
    }
    for (const d of devices) {
      const kind = problemKind(d.kind ?? incident.kind);
      groups[incident.ongoing ? 'ongoing' : kind].push(deviceEntry(d, kind, incident));
    }
  }
  for (const d of Array.isArray(attrs.better) ? attrs.better : []) {
    groups.better.push(deviceEntry(d, 'better', null));
  }
  for (const entries of Object.values(groups)) entries.sort(compareEntries);
  return {
    groups,
    normal: isNumber(attrs.normal) ? attrs.normal : null,
    learning: isNumber(attrs.learning) ? attrs.learning : 0,
    watched: isNumber(attrs.watched) ? attrs.watched : 0,
  };
}

/** The closed line: badge, tone, title and second line. `summary` null means no data. */
export function headline(summary, ctx) {
  const t = TEXTS[ctx.language] ?? TEXTS.en;
  if (!summary) return { tone: 'none', badge: '?', title: t.noData, secondary: '' };
  const { gone, weaker } = summary.groups;
  const goneCount = groupCount(gone);
  const weakerCount = groupCount(weaker);
  const count = goneCount + weakerCount;
  if (count === 0) {
    // "135 as usual · 43 learning"; a sensor without `normal` counts all it watches.
    const secondary =
      summary.learning && summary.normal !== null
        ? `${t.asUsualCount(summary.normal)} · ${t.learningCount(summary.learning)}`
        : t.devices(summary.watched);
    return { tone: 'ok', badge: 'check', title: t.asUsual, secondary };
  }
  const entries = [...gone, ...weaker];
  const tone = goneCount ? 'gone' : 'weaker';
  if (entries.length === 1 && entries[0].type === 'shared') {
    const { incident, kind } = entries[0];
    return { tone, badge: String(count), title: t.sharedTitle(count, incident.radio, kind), secondary: t.oneCause };
  }
  if (count === 1) {
    const entry = entries[0];
    const name = deviceName(entry.device);
    const parts = [entry.device.area, formatSince(entry.since, ctx)].filter(Boolean);
    return {
      tone,
      badge: '1',
      title: entry.kind === 'gone' ? t.deviceGone(name) : t.deviceWeaker(name),
      secondary: parts.join(' · '),
    };
  }
  const parts = [];
  if (goneCount) parts.push(t.countGone(goneCount));
  if (weakerCount) parts.push(t.countWeaker(weakerCount));
  return { tone, badge: String(count), title: t.problems(count), secondary: parts.join(' · ') };
}

/** The card opens only when a group has a device; no data opens nothing. */
export function canOpen(summary) {
  return Boolean(summary) && GROUP_ORDER.some((g) => summary.groups[g].length > 0);
}

/** "usual -52 · now -74 dBm"; a value that is missing is left out. */
export function levelsText(device, ctx) {
  const t = TEXTS[ctx.language] ?? TEXTS.en;
  const parts = [];
  if (isNumber(device.usual)) parts.push(t.usual(Math.round(device.usual)));
  parts.push(isNumber(device.current) ? `${t.now(Math.round(device.current))} dBm` : t.noSignal);
  return parts.join(' · ');
}

/** The two signal-bar pictures of a device, with the dB difference when both look the same. */
export function barsInfo(device, ctx) {
  const t = TEXTS[ctx.language] ?? TEXTS.en;
  const usual = signalBars(device.usual);
  const current = signalBars(device.current);
  const diff = difference(device);
  const rounded = diff === null ? null : Math.round(diff);
  return {
    usual,
    current,
    diff: usual === current && rounded !== null ? `${rounded > 0 ? '+' : ''}${rounded} dB` : null,
    label: t.barsAlt(t.bars[usual], t.bars[current]),
  };
}

export function validateConfig(config) {
  const cfg = config ?? {};
  if (cfg.entity !== undefined && typeof cfg.entity !== 'string') {
    throw new Error('dead-parrot-card: "entity" must be an entity id');
  }
  return { ...cfg, entity: cfg.entity || null, expanded: cfg.expanded === true };
}

// The configured entity wins; otherwise the incidents sensor as the registry
// knows it, so a renamed one is found too (#62).
// `hass` is set on every state change; the registry object only changes with
// the registry, so the search runs once per registry.
const FOUND = new WeakMap();

export function entityOf(config, hass) {
  if (config?.entity) return config.entity;
  const entities = hass?.entities;
  if (!entities) return DEFAULT_ENTITY;
  if (!FOUND.has(entities)) {
    const found = Object.values(entities).find(
      (e) => e.platform === DOMAIN && e.translation_key === 'incidents',
    );
    FOUND.set(entities, found?.entity_id ?? DEFAULT_ENTITY);
  }
  return FOUND.get(entities);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
// Material Design Icons (Apache 2.0): check, chevron-down, chevron-up, chevron-right.
const ICONS = {
  check: 'M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z',
  down: 'M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z',
  up: 'M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z',
  right: 'M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z',
};

const STYLE = `
:host { display: block; }
ha-card { overflow: hidden; }
button { font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  text-align: start; cursor: pointer; box-sizing: border-box; }
button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
.tone-gone { --wb-tone: var(--error-color); }
.tone-weaker { --wb-tone: var(--warning-color); }
.tone-ok, .tone-better { --wb-tone: var(--success-color); }
.tone-none, .tone-ongoing { --wb-tone: var(--disabled-text-color); }
.row { display: flex; align-items: center; gap: 12px; width: 100%; }
.head { padding: 12px 16px; }
.badge { flex: none; width: 36px; height: 36px; border-radius: 50%; display: flex;
  align-items: center; justify-content: center; font-weight: bold;
  background: var(--wb-tone); color: var(--text-primary-color); }
.text { flex: 1 1 auto; min-width: 0; }
.title { font-weight: bold; overflow-wrap: anywhere; }
.name { overflow-wrap: anywhere; }
.secondary { color: var(--secondary-text-color); font-size: 0.875em; overflow-wrap: anywhere; }
svg { flex: none; width: 24px; height: 24px; fill: currentColor; }
.badge svg { width: 22px; height: 22px; }
.chevron { color: var(--secondary-text-color); }
.body { padding: 0 16px 8px; }
.group-head { padding: 8px 0 4px; font-weight: 500; gap: 8px; }
.dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--wb-tone);
  box-sizing: border-box; }
.collapsed .dot { background: none; border: 2px solid var(--wb-tone); }
.count { color: var(--secondary-text-color); }
.entry { padding: 6px 0 6px 18px; }
.inner .entry { padding-left: 12px; }
.inner { padding-left: 18px; }
.detail { padding: 0 0 8px 18px; }
.inner .detail { padding-left: 12px; }
.change { flex: none; display: flex; align-items: center; gap: 4px; white-space: nowrap;
  color: var(--secondary-text-color); font-size: 0.875em; }
.bars { flex: none; display: inline-flex; align-items: flex-end; gap: 2px; height: 14px; }
.bars span { flex: none; width: 4px; border-radius: 1px; background: var(--divider-color); }
.bars span.on { background: currentColor; }
.bars.now { color: var(--wb-tone); }
.bars.muted { color: var(--secondary-text-color); }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.action { padding: 6px 12px; border: 1px solid var(--divider-color);
  border-radius: var(--ha-card-border-radius, 12px); color: var(--primary-color); }
.action.confirm { color: var(--error-color); border-color: var(--error-color); }
.error { color: var(--error-color); font-size: 0.875em; margin-top: 4px; }
`;

const Base = globalThis.HTMLElement ?? class {};

export class DeadParrotCard extends Base {
  static getStubConfig() {
    return {};
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'entity', selector: { entity: { domain: 'sensor' } } },
        { name: 'expanded', selector: { boolean: {} } },
      ],
      computeLabel: (schema) => ({ entity: 'Entity', expanded: 'Start open' })[schema.name],
    };
  }

  constructor() {
    super();
    this._openKey = null;
    this._openInner = null;
    this._ongoingOpen = false;
    this._confirmKey = null;
    this._confirmTimer = null;
    this._errors = new Map();
  }

  setConfig(config) {
    const cfg = validateConfig(config);
    if (!this._config || this._config.expanded !== cfg.expanded) this._expanded = cfg.expanded;
    this._config = cfg;
    this._stateObj = this._hass?.states?.[entityOf(cfg, this._hass)];
    this._language = languageOf(this._hass);
    this._render();
  }

  // HA sets `hass` on every state change anywhere; render only when the
  // incidents sensor or the language changed.
  set hass(hass) {
    this._hass = hass;
    const stateObj = hass?.states?.[entityOf(this._config, hass)];
    const language = languageOf(hass);
    if (stateObj === this._stateObj && language === this._language && this._built) return;
    this._stateObj = stateObj;
    this._language = language;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    if (!this._expanded || !canOpen(this._summary)) return 1;
    const { groups } = this._summary;
    return 1 + GROUP_ORDER.reduce((n, g) => n + (groups[g].length ? 1 + groups[g].length : 0), 0);
  }

  getGridOptions() {
    return { columns: 'full', rows: 'auto' };
  }

  disconnectedCallback() {
    this._clearConfirm();
  }

  _ctx() {
    return localeContext(this._hass);
  }

  _t() {
    return TEXTS[languageOf(this._hass)];
  }

  _summaryOf(stateObj) {
    if (!stateObj || stateObj.state === 'unavailable' || stateObj.state === 'unknown') return null;
    return summarize(stateObj.attributes);
  }

  // What is open stays open across new data; what is no longer listed closes.
  _pruneOpen(summary) {
    const top = new Set();
    const inner = new Set();
    for (const g of GROUP_ORDER) {
      for (const e of summary?.groups[g] ?? []) {
        top.add(e.key);
        if (e.type === 'shared') for (const d of e.devices) inner.add(`${e.key}/${d.key}`);
      }
    }
    if (!top.has(this._openKey)) this._openKey = null;
    if (!inner.has(`${this._openKey}/${this._openInner}`)) this._openInner = null;
    if (this._confirmKey && ![this._openKey, this._openInner].includes(this._confirmKey)) this._clearConfirm();
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const root = this.shadowRoot;
    const focused = root.activeElement?.dataset?.focus;

    const summary = this._summaryOf(this._stateObj);
    this._summary = summary;
    this._pruneOpen(summary);
    const ctx = this._ctx();
    const head = headline(summary, ctx);

    const style = document.createElement('style');
    style.textContent = STYLE;
    const card = document.createElement('ha-card');

    // Nothing to open: a plain line. `_expanded` is kept for when a group fills again.
    const openable = canOpen(summary);
    const className = `row head tone-${head.tone}`;
    let headLine;
    if (openable) {
      headLine = this._button(className, 'head', () => {
        this._expanded = !this._expanded;
        this._render();
      });
      headLine.setAttribute('aria-expanded', String(this._expanded));
    } else {
      headLine = el('div', className);
    }
    const badge = el('span', 'badge');
    if (head.badge === 'check') badge.append(icon('check'));
    else badge.textContent = head.badge;
    const text = el('span', 'text');
    text.append(el('div', 'title', head.title));
    if (head.secondary) text.append(el('div', 'secondary', head.secondary));
    headLine.append(badge, text);
    if (openable) {
      const chevron = icon(this._expanded ? 'up' : 'down');
      chevron.classList.add('chevron');
      headLine.append(chevron);
    }
    card.append(headLine);

    if (this._expanded && openable) card.append(this._body(summary, ctx));

    root.replaceChildren(style, card);
    this._built = true;
    if (focused) root.querySelector(`[data-focus="${CSS_escape(focused)}"]`)?.focus();
  }

  _body(summary, ctx) {
    const t = this._t();
    const body = el('div', 'body');
    for (const name of GROUP_ORDER) {
      const entries = summary.groups[name];
      if (!entries.length) continue;
      const group = el('div', `group tone-${name}`);
      const collapsible = name === 'ongoing';
      const open = !collapsible || this._ongoingOpen;
      let groupHead;
      if (collapsible) {
        groupHead = this._button(`row group-head${open ? '' : ' collapsed'}`, 'group:ongoing', () => {
          this._ongoingOpen = !this._ongoingOpen;
          this._render();
        });
        groupHead.setAttribute('aria-expanded', String(open));
      } else {
        groupHead = el('div', 'row group-head');
      }
      const label = el('span', 'text');
      label.append(el('span', 'name', `${t.group[name]} · `), el('span', 'count', String(groupCount(entries))));
      groupHead.append(el('span', 'dot'), label);
      if (collapsible) {
        const more = icon(open ? 'up' : 'right');
        more.classList.add('chevron');
        groupHead.append(more);
      }
      group.append(groupHead);
      if (open) {
        for (const entry of entries) {
          group.append(entry.type === 'shared' ? this._shared(entry, ctx) : this._device(entry, ctx, false));
        }
      }
      body.append(group);
    }
    return body;
  }

  _device(entry, ctx, inner) {
    const t = this._t();
    const { device } = entry;
    const open = inner ? this._openInner === entry.key : this._openKey === entry.key;
    const wrap = el('div', `item tone-${entry.kind}`);
    const button = this._button('row entry', `${inner ? 'inner' : 'entry'}:${entry.key}`, () => {
      if (inner) this._openInner = open ? null : entry.key;
      else {
        this._openKey = open ? null : entry.key;
        this._openInner = null;
      }
      this._render();
    });
    button.setAttribute('aria-expanded', String(open));
    const text = el('span', 'text');
    text.append(el('div', 'name', deviceName(device)));
    const since = formatSince(entry.since, ctx);
    const meta = [device.area, since].filter(Boolean).join(' · ');
    if (meta) text.append(el('div', 'secondary', meta));
    button.append(text, this._change(device, entry.kind, ctx));
    wrap.append(button);

    if (open) {
      const detail = el('div', 'detail');
      detail.append(el('div', 'secondary', levelsText(device, ctx)));
      const actions = el('div', 'actions');
      // `accept` is for administrators: Home Assistant refuses it for others.
      if (entry.kind !== 'better' && device.device_id && this._hass.user?.is_admin) {
        actions.append(this._acceptButton(entry.key, t.accept, { device_id: device.device_id }));
      }
      if (device.device_id || device.entity) {
        actions.append(this._button('action', `open:${entry.key}`, () => this._openDevice(device), t.openDevice));
      }
      detail.append(actions);
      this._appendError(detail, entry.key);
      wrap.append(detail);
    }
    return wrap;
  }

  _shared(entry, ctx) {
    const t = this._t();
    const { incident } = entry;
    const open = this._openKey === entry.key;
    const wrap = el('div', `item tone-${entry.kind}`);
    const button = this._button('row entry', `entry:${entry.key}`, () => {
      this._openKey = open ? null : entry.key;
      this._openInner = null;
      this._render();
    });
    button.setAttribute('aria-expanded', String(open));
    const text = el('span', 'text');
    text.append(el('div', 'name', t.sharedEntry(entry.devices.length, incident.radio)));
    const meta = [formatSince(incident.since, ctx), t.check[incident.radio]].filter(Boolean).join(' · ');
    if (meta) text.append(el('div', 'secondary', meta));
    const more = icon(open ? 'up' : 'right');
    more.classList.add('chevron');
    button.append(text, more);
    wrap.append(button);

    if (open) {
      const inner = el('div', 'inner');
      for (const d of entry.devices) inner.append(this._device(d, ctx, true));
      if (this._hass.user?.is_admin) {
        const actions = el('div', 'actions');
        actions.append(this._acceptButton(entry.key, t.acceptAll, { incident_id: String(incident.id) }));
        inner.append(actions);
      }
      this._appendError(inner, entry.key);
      wrap.append(inner);
    }
    return wrap;
  }

  _change(device, kind, ctx) {
    const t = this._t();
    const change = el('span', 'change');
    if (kind === 'gone' || !isNumber(device.current)) {
      change.textContent = t.noSignal;
      return change;
    }
    const info = barsInfo(device, ctx);
    const pictures = el('span', 'change pictures');
    pictures.setAttribute('role', 'img');
    pictures.setAttribute('aria-label', info.label);
    const arrow = el('span', null, '→');
    arrow.setAttribute('aria-hidden', 'true');
    pictures.append(bars(info.usual, 'muted'), arrow, bars(info.current, 'now'));
    change.append(pictures);
    if (info.diff) change.append(el('span', 'diff', info.diff));
    return change;
  }

  _acceptButton(key, label, data) {
    const t = this._t();
    const confirmKey = key;
    const confirming = this._confirmKey === confirmKey;
    return this._button(
      `action${confirming ? ' confirm' : ''}`,
      `accept:${key}`,
      () => {
        if (this._confirmKey !== confirmKey) {
          this._clearConfirm();
          this._confirmKey = confirmKey;
          this._confirmTimer = setTimeout(() => {
            this._confirmTimer = null;
            this._confirmKey = null;
            this._render();
          }, CONFIRM_MS);
          this._render();
          return;
        }
        this._clearConfirm();
        this._errors.delete(key);
        this._render();
        this._accept(key, data);
      },
      confirming ? t.confirm : label,
    );
  }

  async _accept(key, data) {
    try {
      await this._hass.callService(DOMAIN, 'accept', data);
    } catch (err) {
      this._errors.set(key, err?.message ?? String(err));
      this._render();
    }
  }

  _clearConfirm() {
    if (this._confirmTimer) clearTimeout(this._confirmTimer);
    this._confirmTimer = null;
    this._confirmKey = null;
  }

  _appendError(parent, key) {
    const message = this._errors.get(key);
    if (message) parent.append(el('div', 'error', message));
  }

  _openDevice(device) {
    if (this._hass.user?.is_admin && device.device_id) {
      globalThis.history.pushState(null, '', `/config/devices/device/${encodeURIComponent(device.device_id)}`);
      globalThis.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
      return;
    }
    this.dispatchEvent(
      new CustomEvent('hass-more-info', { detail: { entityId: device.entity }, bubbles: true, composed: true }),
    );
  }

  _button(className, focusId, onClick, label) {
    const button = el('button', className, label);
    button.type = 'button';
    button.dataset.focus = focusId;
    button.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onClick();
    });
    return button;
  }
}

// Untrusted text (names, areas, error messages) only ever goes in through
// textContent, never innerHTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

function bars(filled, className) {
  const node = el('span', `bars ${className}`);
  node.dataset.bars = String(filled);
  for (let i = 1; i <= 4; i += 1) {
    const bar = el('span', i <= filled ? 'on' : null);
    bar.style.height = `${i * 25}%`;
    node.append(bar);
  }
  return node;
}

function CSS_escape(value) {
  return globalThis.CSS?.escape ? globalThis.CSS.escape(value) : value.replace(/["\\]/g, '\\$&');
}

// Guarded: the module can be loaded twice (an old Lovelace resource next to
// the bundled URL), and defining a custom element twice throws.
if (globalThis.customElements && !globalThis.customElements.get(CARD_TAG)) {
  globalThis.customElements.define(CARD_TAG, DeadParrotCard);
  globalThis.customCards = globalThis.customCards || [];
  globalThis.customCards.push({
    type: CARD_TAG,
    name: 'Dead Parrot',
    description: 'Learns what is normal for each wireless device in Home Assistant and reports only real changes.',
    preview: true,
  });
  console.info(`%c${CARD_TAG} ${CARD_VERSION}`, 'font-weight: bold');
}
