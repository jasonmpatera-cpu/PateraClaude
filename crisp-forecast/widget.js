// Crisp Forecast: now plus the next days, also on the small size. Data: Open-Meteo (no key). A tap on the temperature opens MSN Weather.
const MSN = "https://www.msn.com/en-us/weather/forecast";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const P = (light, dark) => ({ light, dark });
const GROUND = P("#FFFFFF", "#0B0F14"), INK = P("#0A0F1A", "#F5F7FA"), GRAY = P("#5A6472", "#9BA6B4"), ACC = P("#0B5CAD", "#4C9BFF"), SUN = P("#B86E00", "#F5B33B"), RULE = P("#0A0F1A1F", "#F5F7FA24");
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const round = (icon, label, action) => Button({ action }, Icon(icon, { label, font: 17, color: GRAY, width: 32, height: 32, frameAlign: "topTrailing" }));
const vrule = h => Rectangle({ fill: RULE, width: 1, height: h });

const white = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
const word = c => (c === 0 ? "Clear" : c === 1 ? "Mostly clear" : c === 2 ? "Partly cloudy" : c === 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm");
const skyOf = (c, day, size = 17) => skyGlyph(c === 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : white(c) ? "snow" : c >= 95 ? "storm" : "rain", size, GRAY, SUN, ACC, !day);
const deg = v => Math.round(v) + "°";

const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };

// What holds now: between 2 loads the hour that has begun stands for "now".
const nowOf = ctx => { const w = ctx.state.w; if (!w) return null;
  const at = w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0], fresh = ctx.now - at.at < 3600000;
  const today = w.days.filter(d => d.at <= ctx.now).pop() ?? w.days[0];
  return { code: fresh ? at.code : w.code, temp: fresh ? at.temp : w.temp, today, day: ctx.now >= w.rise && ctx.now < w.set }; };

widget = {
  layout: 2,
  initialState: { w: null, place: "", err: "" },
  refreshMinutes: 30,
  async load(ctx) {
    let here;
    try { here = await location.current({ maxAge: 600, place: true }); } catch (e) { if (!ctx.state.w) throw e; ctx.state.w = null; ctx.state.place = ""; ctx.state.err = "location"; return; }
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + here.latitude.toFixed(2) + "&longitude=" + here.longitude.toFixed(2)
      + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset"
      + "&forecast_days=7&timezone=auto&timeformat=unixtime&temperature_unit=" + ctx.units.temperature);
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json();
    ctx.state.w = { zone: d.timezone, temp: d.current.temperature_2m, code: d.current.weather_code, day: d.current.is_day === 1, rise: d.daily.sunrise[0] * 1000, set: d.daily.sunset[0] * 1000,
      hours: d.hourly.time.map((t, i) => ({ at: t * 1000, temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] === 1 })),
      days: d.daily.time.map((t, i) => ({ at: t * 1000, hi: d.daily.temperature_2m_max[i], lo: d.daily.temperature_2m_min[i], code: d.daily.weather_code[i] })) };
    ctx.state.place = here.place?.city ?? here.place?.name ?? ""; ctx.state.err = "";
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / 3600000) * 3600000; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * 3600000, state: {} })); },
  lockScreen: {
    circular: ctx => { const n = nowOf(ctx); return n ? Gauge({ value: Math.min(Math.max(n.temp, n.today.lo), n.today.hi), min: n.today.lo, max: n.today.hi, valueLabel: deg(n.temp), label: "Temp", style: "circular" }) : VStack({ spacing: 0 }, Icon("thermometer", { font: 20 }), Text("--", { font: 15 })); },
    rectangular: ctx => { const n = nowOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text(n ? (ctx.state.place || "Here") + " " + deg(n.temp) : "Weather", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(n ? word(n.code) : "Waiting for location", { font: 15, lineLimit: 1 }),
        n ? Text("H:" + deg(n.today.hi) + " L:" + deg(n.today.lo), { font: 15, lineLimit: 1, color: "secondary" }) : null); },
    inline: ctx => { const n = nowOf(ctx); return Text(n ? deg(n.temp) + " " + word(n.code) : "Weather", { lineLimit: 1 }); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.family, w = ctx.state.w, big = f === "extraLarge" || f === "extraWide", wide = f === "extraWide", LEFT = { maxWidth: "infinity", frameAlign: "leading" };
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACC, color: INK, lineGap: 3, padding: 4, ...FULL };
    const page = (...kids) => VStack({ ...root, spacing: 0, align: "leading" }, kids);
    if (!w) return VStack({ ...root, align: "leading", spacing: 4 }, Spacer({ minLength: 0 }), Icon("cloud-sun", { font: f === "small" || f === "medium" ? 34 : 48, style: "duotone", color: INK, fill: ACC, label: "Weather" }),
      t(ctx.loadError || ctx.state.err ? "No sky yet" : "Finding you", f === "small" ? 17 : 20, "semibold", LEFT), second("Weather", 15, LEFT));
    const n = nowOf(ctx), code = n.code, today = n.today, place = ctx.state.place || "Here", zone = w.zone ?? ctx.timeZone;
    const wd = d => new Intl.DateTimeFormat(ctx.locale, { weekday: "short", timeZone: zone }).format(new Date(d.at + 43200000));
    const days = w.days.filter(d => d.at >= today.at), ahead = days.slice(1);
    const temp = (font, link = true) => { const v = t(deg(n.temp), font, "bold", { contentTransition: "numericText", accentable: true }); return link ? Link(MSN, v) : v; };
    const again = round("arrow-clockwise", "Refresh", "refresh");
    // The motif: a forecast table, 1 column a day, hairlines between.
    const table = (list, colW, full) => HStack({ spacing: 0, align: "top", maxWidth: "infinity" }, list.map(d =>
      VStack({ spacing: full ? 4 : 2, width: colW }, full ? t(wd(d), 13, "semibold") : null, ZStack({ height: 21 }, skyOf(d.code, true)),
        full ? t(deg(d.hi), 13, "semibold", { monospacedDigit: true }) : Text(wd(d) + "\n" + deg(d.hi) + "\n" + deg(d.lo), { font: 13, weight: "semibold", color: INK, lineLimit: 3, lineGap: 0, textAlign: "center", fixedSize: true }),
        full ? second(deg(d.lo), 13, { monospacedDigit: true }) : null)));
    if (f === "small") return page(second(place, 13, LEFT), HStack({ spacing: 8, align: "center", ...LEFT, height: 34 }, temp(28, false), Spacer({ minLength: 0 }), skyOf(code, n.day)), Spacer({ minLength: 0 }),
      table(ahead.slice(0, 4), Math.floor((W - 40) / 4), false));
    if (f === "medium") return page(HStack({ spacing: 16, align: "top", ...FULL },
      VStack({ align: "leading", spacing: 0, width: 100, maxHeight: "infinity" }, second(place, 15, { minScale: 0.87 }), temp(34), Spacer({ minLength: 0 }), VStack({ align: "leading", spacing: 4 }, t(word(code), 13, "semibold", { minScale: 0.9 }), second("H:" + deg(today.hi) + " L:" + deg(today.lo), 13, { monospacedDigit: true }))),
      VStack({ spacing: 0, maxWidth: "infinity", maxHeight: "infinity" }, HStack({ ...LEFT }, Spacer({ minLength: 0 }), again), Spacer({ minLength: 0 }), table(ahead.slice(0, 5), Math.floor((W - 40 - 100 - 16) / 5), true))));
    // Large: now, the next hours, then the days, each low to high on the scale of the week.
    const is12 = ctx.units.hours === 12, hour = ms => new Intl.DateTimeFormat(is12 ? ctx.locale : "en-GB", { ...(is12 ? { hour: "numeric", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), timeZone: zone }).format(new Date(ms)).replace(" ", "");
    const next = w.hours.filter(h => h.at > ctx.now).slice(0, 6);
    const strip = HStack({ spacing: 0, maxWidth: "infinity" }, next.map((h, i) => [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 2, width: 40 },
      second(hour(h.at), 13, { fixedSize: true }), ZStack({ height: 21 }, skyOf(h.code, h.day)), t(deg(h.temp), 13, "semibold", { monospacedDigit: true, fixedSize: true }))]));
    const cw = wide ? (W - 40 - 32) / 2 : W - 40, gap = 12;
    const top = HStack({ align: "top", spacing: 12, ...LEFT }, Link(MSN, VStack({ align: "leading", spacing: 0, width: 132 }, second(place, 15, { minScale: 0.87 }), t(deg(n.temp), 48, "bold", { contentTransition: "numericText", accentable: true }))),
      VStack({ align: "leading", spacing: 6, maxWidth: "infinity", padding: { top: 20 } }, t(word(code), 15, "semibold", { minScale: 0.87 }), second("H:" + deg(today.hi) + " L:" + deg(today.lo), 15, { monospacedDigit: true })), wide ? null : again);
    const avail = wide ? H - 40 - 32 : H - 40 - 76 - gap - 57 - gap * 2 - 4, cnt = Math.min(days.length, Math.max(1, Math.floor(avail / 34))), rowH = Math.min(56, Math.floor(avail / cnt));
    const low = Math.min(...w.days.map(d => d.lo)), high = Math.max(...w.days.map(d => d.hi)), bar = cw - 48 - 26 - 36 - 36 - 32, x = v => bar * (v - low) / Math.max(1, high - low), right = { monospacedDigit: true, width: 36, frameAlign: "trailing" };
    const row = (d, i) => HStack({ spacing: 8, height: rowH, maxWidth: "infinity" }, t(i === 0 ? "Today" : wd(d), 15, "semibold", { width: 48, frameAlign: "leading" }),
      ZStack({ width: 26 }, skyOf(d.code, true)), second(deg(d.lo), 15, right),
      ZStack({ align: "leading", width: bar, height: 4 }, Rectangle({ fill: RULE, width: bar, height: 4 }), Rectangle({ fill: ACC, width: Math.max(4, x(d.hi) - x(d.lo)), height: 4, offset: { x: x(d.lo) } })), t(deg(d.hi), 15, "semibold", right));
    const hr = Rectangle({ fill: RULE, height: 1, margin: { vertical: gap } });
    if (wide) return page(HStack({ align: "top", spacing: 32, ...FULL },
      VStack({ spacing: 0, width: cw, maxHeight: "infinity", align: "leading" }, top, Spacer({ minLength: 0 }), table(ahead.slice(0, 5), Math.floor((cw - 4) / 5), true), hr, strip),
      VStack({ spacing: 0, width: cw, maxHeight: "infinity" }, List({ id: "days", spacing: 0 }, Header({ height: 32 }, t("Next 7 days", 17, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 }), again), days.slice(0, 7).map(row)))));
    return page(top, Spacer({ height: gap }), strip, hr, List({ id: "days", spacing: 0 }, days.slice(0, cnt).map(row)));
  },
};
