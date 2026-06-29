import { useState, useEffect, useRef } from "react";

const C = {
  bg: "#0a0e1a", surface: "#111827", card: "#1a2236", border: "#243047",
  green: "#22c55e", neonGreen: "#4ade80", amber: "#f59e0b", red: "#ef4444",
  blue: "#60a5fa", purple: "#a78bfa", muted: "#64748b", text: "#f1f5f9", textSub: "#94a3b8",
};

// ── Responsive hook ────────────────────────────────────────────
function useIsMobile() {
  const [mob, setMob] = useState(window.innerWidth < 640);
  useEffect(() => {
    const fn = () => setMob(window.innerWidth < 640);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mob;
}

// ── Source data ────────────────────────────────────────────────
const SOURCES = [
  { name: "Baseball Savant", url: "https://baseballsavant.mlb.com", cat: "Advanced Stats", desc: "xERA, xBA, xSLG, Statcast, pitch metrics, exit velo", time: "5 min", icon: "⚾" },
  { name: "FanGraphs", url: "https://www.fangraphs.com", cat: "Projections + Splits", desc: "ZiPS/Steamer, wOBA, FIP, wRC+, pitcher/batter splits", time: "5 min", icon: "📊" },
  { name: "Baseball Reference", url: "https://www.baseball-reference.com", cat: "Historical + H2H", desc: "Career vs pitcher, park factors, season logs, H2H records", time: "3 min", icon: "📚" },
  { name: "Rotowire", url: "https://www.rotowire.com/baseball", cat: "Lineups + Injuries", desc: "Confirmed lineups, injury reports, day-of roster moves", time: "3 min", icon: "📋" },
  { name: "MLB Weather", url: "https://www.mlbweather.com", cat: "Weather / Park", desc: "Wind speed/direction, temp, humidity — critical for totals", time: "2 min", icon: "🌤" },
  { name: "The Action Network", url: "https://www.actionnetwork.com/mlb", cat: "Line Movement", desc: "Sharp money indicators, % bets vs % money, reverse line movement", time: "3 min", icon: "📈" },
  { name: "OddsShark", url: "https://www.oddsshark.com/mlb", cat: "Historical Trends", desc: "ATS trends, situational trends (dog after loss, etc.)", time: "2 min", icon: "🦈" },
  { name: "Covering the Spread", url: "https://www.coveringthespread.com", cat: "Public %", desc: "Public betting %, line history, steam moves", time: "2 min", icon: "💰" },
  { name: "DraftKings Sportsbook", url: "https://sportsbook.draftkings.com", cat: "Prop Markets", desc: "K props, hits, TBs, RBI, HR — market-implied lines", time: "3 min", icon: "🎯" },
  { name: "Pitcher List", url: "https://www.pitcherlist.com", cat: "Pitcher Deep Dive", desc: "Stuff+ grades, pitch mix trends, matchup projections, platoon data", time: "5 min", icon: "🔮" },
  { name: "RotoGrinders / LineupHQ", url: "https://rotogrinders.com/lineups/mlb", cat: "Confirmed Lineups", desc: "Early lineups, batting order confirmation", time: "2 min", icon: "✅" },
];

const WORKFLOW = [
  { step: 1, time: "0–5 min", label: "Morning Setup", color: C.blue, tasks: ["Check Rotowire / LineupHQ for confirmed lineups", "Note any key injuries, scratches, or lineup surprises", "Pull weather for all games (mlbweather.com)", "Flag games with >10 mph wind out to CF or high temps (75°F+)"] },
  { step: 2, time: "5–15 min", label: "Pitching Analysis", color: C.purple, tasks: ["For each SP: pull xERA, FIP, K%, BB% from Baseball Savant", "Check Pitcher List for Stuff+ and recent trends (last 3 starts)", "Note handedness matchup vs opposing lineup (platoon data)", "Check SP career vs this opponent (Baseball Reference)"] },
  { step: 3, time: "15–25 min", label: "Offense + Total", color: C.amber, tasks: ["Pull wOBA, wRC+, OPS splits vs LHP/RHP (FanGraphs)", "Check park factor for run environment", "Look at team L5/L10 run scored avg for momentum", "Layer in weather: wind out = +0.5 to total, wind in = -0.5"] },
  { step: 4, time: "25–35 min", label: "Line Shopping + Angles", color: C.green, tasks: ["Record open line and current line on all target games", "Check Action Network for % bets vs % money discrepancy", "Note any reverse line movement (sharp indicator)", "Check OddsShark for relevant situational trends"] },
  { step: 5, time: "35–50 min", label: "Props", color: C.red, tasks: ["K props: use K% × opposing K rate, adjust for park/weather", "Hits/TBs: check batter vs pitcher handedness OPS from Savant", "HR props: ISO, pull rate vs pitch type batter struggles with", "Compare your model line to DK/FD — look for >5% edge"] },
  { step: 6, time: "50–60 min", label: "Final Review + Bets", color: C.neonGreen, tasks: ["Apply Kelly or flat-stake rule based on confidence tier", "Line shop across books for best number", "Log all bets in tracker before placing", "Cap total exposure per slate at your daily unit limit"] },
];

const EMPTY_GAME = () => ({
  id: Date.now() + Math.random(),
  date: new Date().toISOString().slice(0, 10),
  away: "", home: "",
  awayML: "", homeML: "", awayRL: "", homeRL: "",
  total: "", totalLine: "", f5total: "", f5Line: "",
  awaySP: "", homeSP: "",
  awayXERA: "", homeXERA: "", awayFIP: "", homeFIP: "",
  awayKpct: "", homeKpct: "", awayBBpct: "", homeBBpct: "",
  awayStuff: "", homeStuff: "",
  awayWOBA: "", homeWOBA: "", awayWRC: "", homeWRC: "",
  park: "", parkFactor: "", wind: "", windDir: "", temp: "",
  fairML: "", fairTotal: "",
  mlbet: "none", totalBet: "none", rlBet: "none", f5Bet: "none",
  confidence: "C", notes: "",
  props: [],
});

const EMPTY_PROP = () => ({
  id: Date.now() + Math.random(),
  player: "", market: "K", bookLine: "", modelLine: "", bet: "none", units: "",
});

const PROP_MARKETS = ["K", "Hits", "TB", "HR", "RBI", "Runs", "Walks", "Outs Recorded", "H+R+RBI", "First 5 Ks"];
const CONFIDENCE = ["S", "A", "B", "C"];
const CONF_COLOR = { S: C.neonGreen, A: C.green, B: C.amber, C: C.muted };
const CONF_LABEL = { S: "S-Tier · 3u", A: "A · 2u", B: "B · 1.5u", C: "C · 1u" };

// ── Math helpers ───────────────────────────────────────────────
function mlToProb(ml) {
  const n = parseFloat(ml);
  if (!n) return null;
  return n < 0 ? (-n) / (-n + 100) : 100 / (n + 100);
}
function impliedEdge(fairML, bookML) {
  const fp = mlToProb(fairML), bp = mlToProb(bookML);
  if (!fp || !bp) return null;
  return ((fp - bp) * 100).toFixed(1);
}
function edgeColor(e) {
  const n = parseFloat(e);
  if (isNaN(n)) return C.muted;
  if (n >= 5) return C.neonGreen;
  if (n >= 2) return C.amber;
  if (n < 0) return C.red;
  return C.muted;
}
function propEdgeCalc(modelLine, bookLine) {
  const m = parseFloat(modelLine), b = parseFloat(bookLine);
  if (!m || !b || b === 0) return null;
  return ((m - b) / b * 100).toFixed(1);
}

// ── Primitives ─────────────────────────────────────────────────
function Lbl({ children }) {
  return <div style={{ fontSize: 10, color: C.textSub, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 3 }}>{children}</div>;
}

function Inp({ value, onChange, placeholder, style = {}, mono = false, type = "text" }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{
        background: C.bg, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6,
        padding: "8px 10px", fontSize: mono ? 14 : 13, fontFamily: mono ? "monospace" : "inherit",
        outline: "none", WebkitAppearance: "none", width: "100%", boxSizing: "border-box", ...style,
      }} />
  );
}

function Sel({ value, onChange, options }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{
        background: C.card, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6,
        padding: "8px 10px", fontSize: 13, outline: "none", width: "100%", WebkitAppearance: "none",
        appearance: "none",
      }}>
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  );
}

function Badge({ children, color }) {
  return (
    <span style={{
      background: color + "22", color, border: `1px solid ${color}44`,
      borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

function SecTitle({ children, color = C.blue }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <div style={{ width: 3, height: 14, background: color, borderRadius: 2, flexShrink: 0 }} />
      <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: "0.1em" }}>{children}</span>
    </div>
  );
}

function Field({ label, children, style = {} }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, ...style }}>
      <Lbl>{label}</Lbl>
      {children}
    </div>
  );
}

function Btn({ onClick, color = C.blue, children, full = false, sm = false }) {
  return (
    <button onClick={onClick} style={{
      background: color + "18", border: `1px solid ${color}55`, color,
      borderRadius: 7, padding: sm ? "6px 12px" : "9px 16px",
      cursor: "pointer", fontWeight: 700, fontSize: sm ? 11 : 13,
      width: full ? "100%" : "auto", whiteSpace: "nowrap",
    }}>{children}</button>
  );
}

function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2200); return () => clearTimeout(t); }, []);
  return (
    <div style={{
      position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
      background: C.neonGreen, color: "#0a0e1a", borderRadius: 8, padding: "10px 20px",
      fontWeight: 700, fontSize: 14, zIndex: 9999, boxShadow: "0 4px 20px #0008",
    }}>{msg}</div>
  );
}

// ── Main App ───────────────────────────────────────────────────
export default function MLBEdge() {
  const mob = useIsMobile();
  const [tab, setTab] = useState("workflow");
  const [games, setGames] = useState([EMPTY_GAME()]);
  const [expanded, setExpanded] = useState(null);
  const [betLog, setBetLog] = useState([]);
  const [toast, setToast] = useState(null);
  const importRef = useRef();

  // ── Persistence: load once on mount ──────────────────────────
  useEffect(() => {
    try {
      const g = localStorage.getItem("mlb_v2_games");
      const b = localStorage.getItem("mlb_v2_bets");
      if (g) { const parsed = JSON.parse(g); if (Array.isArray(parsed) && parsed.length) setGames(parsed); }
      if (b) { const parsed = JSON.parse(b); if (Array.isArray(parsed)) setBetLog(parsed); }
    } catch {}
  }, []);

  // ── Persistence: save on every change ────────────────────────
  useEffect(() => {
    try { localStorage.setItem("mlb_v2_games", JSON.stringify(games)); } catch {}
  }, [games]);
  useEffect(() => {
    try { localStorage.setItem("mlb_v2_bets", JSON.stringify(betLog)); } catch {}
  }, [betLog]);

  // ── Game CRUD ─────────────────────────────────────────────────
  function upGame(id, field, val) {
    setGames(gs => gs.map(g => g.id === id ? { ...g, [field]: val } : g));
  }
  function addGame() {
    const g = EMPTY_GAME();
    setGames(gs => [...gs, g]);
    setExpanded(g.id);
    setTab("research");
  }
  function delGame(id) {
    if (!window.confirm("Remove this game?")) return;
    setGames(gs => gs.filter(g => g.id !== id));
    if (expanded === id) setExpanded(null);
  }
  function addProp(gid) {
    setGames(gs => gs.map(g => g.id === gid ? { ...g, props: [...g.props, EMPTY_PROP()] } : g));
  }
  function upProp(gid, pid, field, val) {
    setGames(gs => gs.map(g => g.id === gid
      ? { ...g, props: g.props.map(p => p.id === pid ? { ...p, [field]: val } : p) } : g));
  }
  function delProp(gid, pid) {
    setGames(gs => gs.map(g => g.id === gid
      ? { ...g, props: g.props.filter(p => p.id !== pid) } : g));
  }

  // ── Bet logging ───────────────────────────────────────────────
  function logBets() {
    const today = new Date().toISOString().slice(0, 10);
    const bets = [];
    games.forEach(g => {
      const gName = `${g.away || "Away"}@${g.home || "Home"}`;
      if (g.mlbet !== "none") bets.push({ date: today, game: gName, market: "ML", side: g.mlbet, line: g.mlbet === g.away ? g.awayML : g.homeML, conf: g.confidence, notes: g.notes });
      if (g.totalBet !== "none") bets.push({ date: today, game: gName, market: "Total", side: g.totalBet, line: g.total, conf: g.confidence, notes: "" });
      if (g.rlBet !== "none") bets.push({ date: today, game: gName, market: "RL", side: g.rlBet, line: g.rlBet === g.away ? g.awayRL : g.homeRL, conf: g.confidence, notes: "" });
      if (g.f5Bet !== "none") bets.push({ date: today, game: gName, market: "F5", side: g.f5Bet, line: g.f5total, conf: g.confidence, notes: "" });
      g.props.forEach(p => {
        if (p.bet !== "none") bets.push({ date: today, game: gName, market: `Prop·${p.market}`, side: `${p.player} ${p.bet} ${p.bookLine}`, line: p.bookLine, conf: "B", notes: "" });
      });
    });
    if (!bets.length) { setToast("No bets selected to log."); return; }
    setBetLog(bl => [...bets, ...bl]);
    setToast(`✓ ${bets.length} bet${bets.length > 1 ? "s" : ""} logged`);
  }

  // ── Export / Import JSON ──────────────────────────────────────
  function exportJSON() {
    const data = { games, betLog, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mlb-edge-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }
  function importJSON(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.games) setGames(data.games);
        if (data.betLog) setBetLog(data.betLog);
        setToast("✓ Data imported successfully");
      } catch { setToast("Import failed — invalid file"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  }
  function exportCSV() {
    const header = "Date,Game,Market,Side,Line,Conf,Notes\n";
    const rows = betLog.map(b =>
      `${b.date},"${b.game}","${b.market}","${b.side}","${b.line}",${b.conf},"${(b.notes || "").replace(/"/g, "'")}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "mlb-bets.csv"; a.click();
  }

  // ── Tab nav ───────────────────────────────────────────────────
  const TABS = [
    { id: "workflow", label: mob ? "⚡" : "⚡ Workflow" },
    { id: "sources",  label: mob ? "🔗" : "🔗 Sources" },
    { id: "research", label: mob ? "📋" : "📋 Research" },
    { id: "betlog",   label: mob ? "📒" : "📒 Bet Log" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'Inter',system-ui,sans-serif", fontSize: 13, overflowX: "hidden" }}>

      {/* ── Header ── */}
      <div style={{ background: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)", borderBottom: `1px solid ${C.border}`, padding: mob ? "12px 14px" : "14px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: mob ? 22 : 26 }}>⚾</span>
            <div>
              <div style={{ fontSize: mob ? 16 : 19, fontWeight: 800, letterSpacing: "-0.02em" }}>MLB Edge</div>
              {!mob && <div style={{ fontSize: 11, color: C.textSub, marginTop: 1 }}>Daily Value System · 45–60 min</div>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <Badge color={C.green}>{games.length}g</Badge>
            <Badge color={C.amber}>{betLog.length}b</Badge>
            {/* Sync controls */}
            <input ref={importRef} type="file" accept=".json" onChange={importJSON} style={{ display: "none" }} />
            <button onClick={exportJSON} title="Export data (for cross-device sync)"
              style={{ background: C.purple + "22", border: `1px solid ${C.purple}55`, color: C.purple, borderRadius: 6, padding: "6px 10px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
              {mob ? "↑" : "↑ Export"}
            </button>
            <button onClick={() => importRef.current.click()} title="Import data"
              style={{ background: C.blue + "22", border: `1px solid ${C.blue}55`, color: C.blue, borderRadius: 6, padding: "6px 10px", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
              {mob ? "↓" : "↓ Import"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Cross-device sync tip (shown once) ── */}
      <div style={{ background: C.purple + "14", borderBottom: `1px solid ${C.purple}33`, padding: "7px 16px", textAlign: "center", fontSize: 11, color: C.purple }}>
        <strong>Cross-device sync:</strong> Export JSON on one device → Import on the other. Data auto-saves locally per device.
      </div>

      {/* ── Tab nav ── */}
      <div style={{ borderBottom: `1px solid ${C.border}`, background: C.surface }}>
        <div style={{ display: "flex", maxWidth: 1100, margin: "0 auto", overflowX: "auto" }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              background: "none", border: "none",
              borderBottom: tab === t.id ? `2px solid ${C.neonGreen}` : "2px solid transparent",
              color: tab === t.id ? C.neonGreen : C.textSub,
              padding: mob ? "12px 18px" : "11px 20px",
              cursor: "pointer", fontWeight: tab === t.id ? 700 : 400,
              fontSize: mob ? 16 : 13, flexShrink: 0, transition: "color 0.15s",
            }}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: mob ? "14px 12px" : "20px 20px" }}>

        {/* ══ WORKFLOW ══ */}
        {tab === "workflow" && (
          <div>
            <p style={{ color: C.textSub, marginTop: 0, marginBottom: 14, fontSize: 13 }}>
              Follow this every morning. Total time: <span style={{ color: C.neonGreen, fontWeight: 700 }}>45–60 min.</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "repeat(2,1fr)", gap: 12 }}>
              {WORKFLOW.map(w => (
                <div key={w.step} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 14, borderLeft: `3px solid ${w.color}` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 24, height: 24, borderRadius: "50%", background: w.color + "22", border: `2px solid ${w.color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: w.color, flexShrink: 0 }}>{w.step}</div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{w.label}</span>
                    </div>
                    <span style={{ fontSize: 11, color: w.color, fontWeight: 600, background: w.color + "15", padding: "2px 8px", borderRadius: 4, flexShrink: 0 }}>{w.time}</span>
                  </div>
                  {w.tasks.map((t, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 5, alignItems: "flex-start" }}>
                      <span style={{ color: w.color, flexShrink: 0, marginTop: 1 }}>›</span>
                      <span style={{ color: C.textSub, fontSize: 12, lineHeight: 1.6 }}>{t}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Value thresholds */}
            <div style={{ marginTop: 16, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 14 }}>
              <SecTitle color={C.neonGreen}>When to Bet — Value Thresholds</SecTitle>
              <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(3,1fr)", gap: 8 }}>
                {[
                  { market: "Moneyline", threshold: "≥ 3% edge on fair line", tier: "A" },
                  { market: "Run Line", threshold: "≥ 4% edge + run diff", tier: "A" },
                  { market: "Game Total", threshold: "Fair total ±0.5 market", tier: "B" },
                  { market: "F5 Total", threshold: "xERA gap + park factor", tier: "B" },
                  { market: "Team Total", threshold: "≥ 0.3 run edge implied", tier: "B" },
                  { market: "Props", threshold: "Model line 5%+ from book", tier: "B" },
                ].map(v => (
                  <div key={v.market} style={{ background: C.bg, borderRadius: 7, padding: 10, border: `1px solid ${C.border}` }}>
                    <div style={{ fontWeight: 700, color: C.text, fontSize: 12, marginBottom: 3 }}>{v.market}</div>
                    <div style={{ color: C.textSub, fontSize: 11, marginBottom: 6 }}>{v.threshold}</div>
                    <Badge color={CONF_COLOR[v.tier]}>Min {v.tier}</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Stake sizing */}
            <div style={{ marginTop: 12, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 14 }}>
              <SecTitle color={C.amber}>Stake Sizing</SecTitle>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {CONFIDENCE.map(c => (
                  <div key={c} style={{ background: C.bg, border: `1px solid ${CONF_COLOR[c]}44`, borderRadius: 7, padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                    <Badge color={CONF_COLOR[c]}>{c}</Badge>
                    <span style={{ color: C.textSub, fontSize: 12 }}>{CONF_LABEL[c]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══ SOURCES ══ */}
        {tab === "sources" && (
          <div>
            <p style={{ color: C.textSub, margin: "0 0 14px", fontSize: 13 }}>Free/freemium sites. Open in this order each morning.</p>
            <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "repeat(2,1fr)", gap: 10 }}>
              {SOURCES.map((s, i) => (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{s.icon}</span>
                      <div>
                        <div style={{ fontWeight: 700, color: C.text, fontSize: 13 }}>{s.name}</div>
                        <div style={{ fontSize: 10, color: C.blue, marginTop: 1 }}>{s.cat}</div>
                      </div>
                    </div>
                    <Badge color={C.green}>{s.time}</Badge>
                  </div>
                  <div style={{ color: C.textSub, fontSize: 12, marginBottom: 8, lineHeight: 1.5 }}>{s.desc}</div>
                  <a href={s.url} target="_blank" rel="noreferrer"
                    style={{ display: "inline-block", background: C.blue + "18", border: `1px solid ${C.blue}44`, color: C.blue, borderRadius: 5, padding: "6px 12px", fontSize: 12, textDecoration: "none", fontWeight: 600 }}>
                    Open ↗
                  </a>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 14, background: C.card, border: `1px solid ${C.amber}33`, borderRadius: 10, padding: 14 }}>
              <SecTitle color={C.amber}>📱 iPhone Tip</SecTitle>
              <div style={{ color: C.textSub, fontSize: 12, lineHeight: 1.8 }}>
                <strong style={{ color: C.text }}>Safari bookmark folder:</strong> Save all 11 sites as a "MLB Morning" folder. Tap-hold the folder → "Open All Tabs" each session.<br />
                <strong style={{ color: C.text }}>Tab order:</strong> Rotowire → MLB Weather → Savant → FanGraphs → Pitcher List → BBRef → Action Network → OddsShark → DK
              </div>
            </div>
          </div>
        )}

        {/* ══ RESEARCH SHEET ══ */}
        {tab === "research" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8, flexWrap: "wrap" }}>
              <div style={{ color: C.textSub, fontSize: 12 }}>One card per game. Edge auto-calculates.</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Btn onClick={logBets} color={C.neonGreen} sm>📒 Log Bets</Btn>
                <Btn onClick={addGame} color={C.blue} sm>+ Game</Btn>
              </div>
            </div>

            {games.map(g => {
              const edgeML = impliedEdge(g.fairML, g.awayML);
              const isOpen = expanded === g.id;
              const gName = `${g.away || "Away"} @ ${g.home || "Home"}`;
              return (
                <div key={g.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 10, overflow: "hidden" }}>
                  {/* Card header — always visible, tap to expand */}
                  <div onClick={() => setExpanded(isOpen ? null : g.id)}
                    style={{ padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", borderBottom: isOpen ? `1px solid ${C.border}` : "none", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                      <span style={{ fontWeight: 800, fontSize: 14, whiteSpace: "nowrap" }}>{gName}</span>
                      <span style={{ color: C.textSub, fontSize: 11 }}>{g.date}</span>
                      {g.confidence !== "C" && <Badge color={CONF_COLOR[g.confidence]}>{g.confidence}</Badge>}
                      {g.mlbet !== "none" && <Badge color={C.neonGreen}>{mob ? "ML" : `ML: ${g.mlbet}`}</Badge>}
                      {g.totalBet !== "none" && <Badge color={C.amber}>{g.totalBet.split(" ")[0]}</Badge>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      {edgeML && <span style={{ fontSize: 12, color: edgeColor(edgeML), fontWeight: 700 }}>{edgeML > 0 ? "+" : ""}{edgeML}%</span>}
                      <span style={{ color: C.muted }}>{isOpen ? "▲" : "▼"}</span>
                      <button onClick={e => { e.stopPropagation(); delGame(g.id); }}
                        style={{ background: C.red + "18", border: `1px solid ${C.red}33`, color: C.red, borderRadius: 5, padding: "4px 8px", cursor: "pointer", fontSize: 12, lineHeight: 1 }}>✕</button>
                    </div>
                  </div>

                  {isOpen && (
                    <div style={{ padding: mob ? 12 : 16 }}>

                      {/* ── Meta ── */}
                      <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(4,1fr)", gap: 8, marginBottom: 14 }}>
                        <Field label="Date"><Inp value={g.date} onChange={v => upGame(g.id,"date",v)} type="date" /></Field>
                        <Field label="Away Team"><Inp value={g.away} onChange={v => upGame(g.id,"away",v)} placeholder="NYY" /></Field>
                        <Field label="Home Team"><Inp value={g.home} onChange={v => upGame(g.id,"home",v)} placeholder="BOS" /></Field>
                        <Field label="Park"><Inp value={g.park} onChange={v => upGame(g.id,"park",v)} placeholder="Fenway" /></Field>
                        <Field label="Park Factor"><Inp value={g.parkFactor} onChange={v => upGame(g.id,"parkFactor",v)} placeholder="1.05" mono /></Field>
                        <Field label="Temp °F"><Inp value={g.temp} onChange={v => upGame(g.id,"temp",v)} placeholder="74" mono /></Field>
                        <Field label="Wind mph"><Inp value={g.wind} onChange={v => upGame(g.id,"wind",v)} placeholder="12" mono /></Field>
                        <Field label="Wind Dir"><Inp value={g.windDir} onChange={v => upGame(g.id,"windDir",v)} placeholder="Out CF" /></Field>
                      </div>

                      {/* ── Lines ── */}
                      <div style={{ background: C.bg, borderRadius: 8, padding: 12, marginBottom: 12 }}>
                        <SecTitle color={C.blue}>Market Lines</SecTitle>
                        <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(4,1fr)", gap: 8 }}>
                          <Field label="Away ML"><Inp value={g.awayML} onChange={v => upGame(g.id,"awayML",v)} placeholder="+130" mono /></Field>
                          <Field label="Home ML"><Inp value={g.homeML} onChange={v => upGame(g.id,"homeML",v)} placeholder="-150" mono /></Field>
                          <Field label="Away RL"><Inp value={g.awayRL} onChange={v => upGame(g.id,"awayRL",v)} placeholder="-105" mono /></Field>
                          <Field label="Home RL"><Inp value={g.homeRL} onChange={v => upGame(g.id,"homeRL",v)} placeholder="-115" mono /></Field>
                          <Field label="Total"><Inp value={g.total} onChange={v => upGame(g.id,"total",v)} placeholder="8.5" mono /></Field>
                          <Field label="O/U Juice"><Inp value={g.totalLine} onChange={v => upGame(g.id,"totalLine",v)} placeholder="-110" mono /></Field>
                          <Field label="F5 Total"><Inp value={g.f5total} onChange={v => upGame(g.id,"f5total",v)} placeholder="4.5" mono /></Field>
                          <Field label="F5 Juice"><Inp value={g.f5Line} onChange={v => upGame(g.id,"f5Line",v)} placeholder="-115" mono /></Field>
                        </div>
                      </div>

                      {/* ── Pitching ── */}
                      <div style={{ background: C.bg, borderRadius: 8, padding: 12, marginBottom: 12 }}>
                        <SecTitle color={C.purple}>Starting Pitchers</SecTitle>
                        <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: 10 }}>
                          {[{ label: "Away SP", pre: "away", col: C.blue }, { label: "Home SP", pre: "home", col: C.amber }].map(({ label, pre, col }) => (
                            <div key={pre} style={{ background: C.card, borderRadius: 8, padding: 10 }}>
                              <div style={{ fontWeight: 700, color: col, fontSize: 12, marginBottom: 8 }}>{label}</div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                                <Field label="Name" style={{ gridColumn: "span 2" }}><Inp value={g[`${pre}SP`]} onChange={v => upGame(g.id,`${pre}SP`,v)} placeholder="Cole" /></Field>
                                <Field label="xERA"><Inp value={g[`${pre}XERA`]} onChange={v => upGame(g.id,`${pre}XERA`,v)} placeholder="3.41" mono /></Field>
                                <Field label="FIP"><Inp value={g[`${pre}FIP`]} onChange={v => upGame(g.id,`${pre}FIP`,v)} placeholder="3.55" mono /></Field>
                                <Field label="K%"><Inp value={g[`${pre}Kpct`]} onChange={v => upGame(g.id,`${pre}Kpct`,v)} placeholder="28.5" mono /></Field>
                                <Field label="BB%"><Inp value={g[`${pre}BBpct`]} onChange={v => upGame(g.id,`${pre}BBpct`,v)} placeholder="7.2" mono /></Field>
                                <Field label="Stuff+" style={{ gridColumn: "span 2" }}><Inp value={g[`${pre}Stuff`]} onChange={v => upGame(g.id,`${pre}Stuff`,v)} placeholder="112" mono /></Field>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* ── Offense ── */}
                      <div style={{ background: C.bg, borderRadius: 8, padding: 12, marginBottom: 12 }}>
                        <SecTitle color={C.amber}>Offense</SecTitle>
                        <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr" : "1fr 1fr", gap: 10 }}>
                          {[{ label: "Away Lineup", pre: "away", col: C.blue }, { label: "Home Lineup", pre: "home", col: C.amber }].map(({ label, pre, col }) => (
                            <div key={pre} style={{ background: C.card, borderRadius: 8, padding: 10 }}>
                              <div style={{ fontWeight: 700, color: col, fontSize: 12, marginBottom: 8 }}>{label}</div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                                <Field label="wOBA"><Inp value={g[`${pre}WOBA`]} onChange={v => upGame(g.id,`${pre}WOBA`,v)} placeholder=".330" mono /></Field>
                                <Field label="wRC+"><Inp value={g[`${pre}WRC`]} onChange={v => upGame(g.id,`${pre}WRC`,v)} placeholder="105" mono /></Field>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* ── Model vs Market ── */}
                      <div style={{ background: C.bg, borderRadius: 8, padding: 12, marginBottom: 12 }}>
                        <SecTitle color={C.neonGreen}>Model vs Market</SecTitle>
                        <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(4,1fr)", gap: 8, marginBottom: 12 }}>
                          <Field label="Fair ML (Away)"><Inp value={g.fairML} onChange={v => upGame(g.id,"fairML",v)} placeholder="+115" mono /></Field>
                          <Field label="Fair Total"><Inp value={g.fairTotal} onChange={v => upGame(g.id,"fairTotal",v)} placeholder="8.2" mono /></Field>
                          <div style={{ background: C.card, borderRadius: 7, padding: 10, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                            <Lbl>ML Edge (Away)</Lbl>
                            <div style={{ fontSize: 20, fontWeight: 800, color: edgeColor(edgeML) }}>
                              {edgeML !== null ? `${edgeML > 0 ? "+" : ""}${edgeML}%` : "—"}
                            </div>
                          </div>
                          <Field label="Confidence">
                            <Sel value={g.confidence} onChange={v => upGame(g.id,"confidence",v)}
                              options={CONFIDENCE.map(c => ({ value: c, label: CONF_LABEL[c] }))} />
                          </Field>
                        </div>

                        {/* Bet selects */}
                        <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(4,1fr)", gap: 8, marginBottom: 10 }}>
                          <Field label="ML Bet">
                            <Sel value={g.mlbet} onChange={v => upGame(g.id,"mlbet",v)}
                              options={[{value:"none",label:"No Bet"},{value:g.away||"Away",label:g.away||"Away"},{value:g.home||"Home",label:g.home||"Home"}]} />
                          </Field>
                          <Field label="Total Bet">
                            <Sel value={g.totalBet} onChange={v => upGame(g.id,"totalBet",v)}
                              options={[{value:"none",label:"No Bet"},{value:`Over ${g.total}`,label:`Over ${g.total||"?"}`},{value:`Under ${g.total}`,label:`Under ${g.total||"?"}`}]} />
                          </Field>
                          <Field label="RL Bet">
                            <Sel value={g.rlBet} onChange={v => upGame(g.id,"rlBet",v)}
                              options={[{value:"none",label:"No Bet"},{value:g.away||"Away",label:`${g.away||"Away"} -1.5`},{value:g.home||"Home",label:`${g.home||"Home"} -1.5`}]} />
                          </Field>
                          <Field label="F5 Bet">
                            <Sel value={g.f5Bet} onChange={v => upGame(g.id,"f5Bet",v)}
                              options={[{value:"none",label:"No Bet"},{value:`F5 Over ${g.f5total}`,label:`F5 Over ${g.f5total||"?"}`},{value:`F5 Under ${g.f5total}`,label:`F5 Under ${g.f5total||"?"}`}]} />
                          </Field>
                        </div>

                        <Field label="Notes / Angles">
                          <textarea value={g.notes} onChange={e => upGame(g.id,"notes",e.target.value)}
                            placeholder="RLM on away dog, wind 14mph out CF (+0.5 total), public 65% home..."
                            style={{ width: "100%", minHeight: 56, background: C.bg, border: `1px solid ${C.border}`, color: C.text, borderRadius: 6, padding: "8px 10px", fontSize: 12, resize: "vertical", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
                        </Field>
                      </div>

                      {/* ── Props ── */}
                      <div style={{ background: C.bg, borderRadius: 8, padding: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                          <SecTitle color={C.red}>Props</SecTitle>
                          <Btn onClick={() => addProp(g.id)} color={C.red} sm>+ Prop</Btn>
                        </div>
                        {g.props.length === 0 && <div style={{ color: C.muted, fontSize: 12 }}>No props — tap "+ Prop" to add.</div>}
                        {g.props.map(p => {
                          const pe = propEdgeCalc(p.modelLine, p.bookLine);
                          return (
                            <div key={p.id} style={{ background: C.card, borderRadius: 8, padding: 10, marginBottom: 8 }}>
                              <div style={{ display: "grid", gridTemplateColumns: mob ? "1fr 1fr" : "repeat(3,1fr)", gap: 7, marginBottom: 7 }}>
                                <Field label="Player" style={{ gridColumn: mob ? "span 2" : "auto" }}><Inp value={p.player} onChange={v => upProp(g.id,p.id,"player",v)} placeholder="Gerrit Cole" /></Field>
                                <Field label="Market">
                                  <Sel value={p.market} onChange={v => upProp(g.id,p.id,"market",v)} options={PROP_MARKETS} />
                                </Field>
                                <Field label="Book Line"><Inp value={p.bookLine} onChange={v => upProp(g.id,p.id,"bookLine",v)} placeholder="6.5" mono /></Field>
                                <Field label="Model Line"><Inp value={p.modelLine} onChange={v => upProp(g.id,p.id,"modelLine",v)} placeholder="7.3" mono /></Field>
                                {pe && (
                                  <div style={{ background: C.bg, borderRadius: 6, padding: "8px 10px" }}>
                                    <Lbl>Edge</Lbl>
                                    <div style={{ fontWeight: 800, fontSize: 16, color: edgeColor(pe) }}>{pe > 0 ? "+" : ""}{pe}%</div>
                                  </div>
                                )}
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 7, alignItems: "flex-end" }}>
                                <Field label="Bet">
                                  <Sel value={p.bet} onChange={v => upProp(g.id,p.id,"bet",v)}
                                    options={[{value:"none",label:"No Bet"},{value:"Over",label:"Over"},{value:"Under",label:"Under"}]} />
                                </Field>
                                <Field label="Units"><Inp value={p.units} onChange={v => upProp(g.id,p.id,"units",v)} placeholder="1u" mono /></Field>
                                <button onClick={() => delProp(g.id, p.id)}
                                  style={{ background: "none", border: `1px solid ${C.border}`, color: C.muted, borderRadius: 6, padding: "8px 12px", cursor: "pointer", fontSize: 14 }}>✕</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                    </div>
                  )}
                </div>
              );
            })}

            <button onClick={addGame}
              style={{ width: "100%", background: C.card, border: `2px dashed ${C.border}`, color: C.muted, borderRadius: 10, padding: 16, cursor: "pointer", fontSize: 13, marginTop: 6 }}>
              + Add Another Game
            </button>
          </div>
        )}

        {/* ══ BET LOG ══ */}
        {tab === "betlog" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <div style={{ color: C.textSub, fontSize: 12 }}>{betLog.length} total bets logged</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Btn onClick={exportCSV} color={C.green} sm>↓ CSV</Btn>
                <Btn onClick={exportJSON} color={C.purple} sm>↓ JSON Backup</Btn>
                <Btn onClick={() => { if (window.confirm("Clear all bet logs?")) setBetLog([]); }} color={C.red} sm>Clear</Btn>
              </div>
            </div>

            {betLog.length === 0 && (
              <div style={{ textAlign: "center", padding: 60, color: C.muted }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>📒</div>
                <div>No bets yet. Fill Research Sheet → tap "Log Bets".</div>
              </div>
            )}

            {/* Mobile: card list */}
            {betLog.length > 0 && mob && (
              <div>
                {betLog.map((b, i) => (
                  <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 9, padding: 12, marginBottom: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{b.game}</div>
                      <Badge color={CONF_COLOR[b.conf] || C.muted}>{b.conf}</Badge>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 5 }}>
                      <Badge color={C.blue}>{b.market}</Badge>
                      <span style={{ color: C.text, fontSize: 12 }}>{b.side}</span>
                      <span style={{ fontFamily: "monospace", color: C.neonGreen, fontSize: 13 }}>{b.line}</span>
                    </div>
                    <div style={{ color: C.textSub, fontSize: 11 }}>{b.date}{b.notes ? ` · ${b.notes}` : ""}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Desktop: table */}
            {betLog.length > 0 && !mob && (
              <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border}`, background: C.surface }}>
                      {["Date","Game","Market","Side","Line","Conf","Notes"].map(h => (
                        <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 10, color: C.textSub, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {betLog.map((b, i) => (
                      <tr key={i} style={{ borderBottom: `1px solid ${C.border}22`, background: i % 2 ? C.bg + "44" : "transparent" }}>
                        <td style={{ padding: "9px 12px", color: C.textSub, fontSize: 12, whiteSpace: "nowrap" }}>{b.date}</td>
                        <td style={{ padding: "9px 12px", fontWeight: 600, fontSize: 12 }}>{b.game}</td>
                        <td style={{ padding: "9px 12px" }}><Badge color={C.blue}>{b.market}</Badge></td>
                        <td style={{ padding: "9px 12px", fontSize: 12 }}>{b.side}</td>
                        <td style={{ padding: "9px 12px", fontFamily: "monospace", color: C.neonGreen, fontSize: 13 }}>{b.line}</td>
                        <td style={{ padding: "9px 12px" }}><Badge color={CONF_COLOR[b.conf] || C.muted}>{b.conf}</Badge></td>
                        <td style={{ padding: "9px 12px", color: C.textSub, fontSize: 11 }}>{b.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
