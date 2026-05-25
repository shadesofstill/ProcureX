"use client";
import { useState, useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Vendor {
  name: string;
  price: string;
  score: number;
  badge: string;
  badgeColor: string;
  reasoning: string;
  bars: { label: string; value: number }[];
}

interface Agent {
  name: string;
  role: string;
  color: string;
  tasks: string[];
}

interface StreamEvent {
  vendor: string;
  msg: string;
  tag: string;
  tagColor: string;
}

interface WalletState {
  connected: boolean;
  address: string;
  type: string;
}

interface TxRecord {
  id: number;
  item: string;
  qty: string;
  budget: string;
  vendor: string;
  amount: string;
  txHash: string;
  block: number;
  timestamp: number;
  status: string;
}

interface ThemeColors {
  bg: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  input: string;
}

interface StyleSet {
  page: React.CSSProperties;
  surface: React.CSSProperties;
  input: React.CSSProperties;
  btn: (color?: string, textColor?: string) => React.CSSProperties;
  ghostBtn: React.CSSProperties;
  badge: (c: string) => React.CSSProperties;
  tag: React.CSSProperties;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const VENDORS: Vendor[] = [
  {
    name: "Lambda Labs", price: "$2.40/hr", score: 94,
    badge: "AI RECOMMENDED", badgeColor: "#22c55e",
    reasoning: "Lambda Labs offers the best price-performance ratio with 99.9% uptime SLA and 18% below market rate GPU pricing.",
    bars: [
      { label: "Price Efficiency", value: 96 }, { label: "Delivery Speed", value: 91 },
      { label: "Reliability", value: 98 }, { label: "SLA Compliance", value: 94 },
    ],
  },
  {
    name: "AWS", price: "$3.10/hr", score: 87,
    badge: "FASTEST", badgeColor: "#f59e0b",
    reasoning: "AWS provides enterprise-grade infrastructure with global availability. Higher cost offset by unmatched network speed.",
    bars: [
      { label: "Price Efficiency", value: 74 }, { label: "Delivery Speed", value: 99 },
      { label: "Reliability", value: 97 }, { label: "SLA Compliance", value: 96 },
    ],
  },
  {
    name: "CoreWeave", price: "$1.90/hr", score: 81,
    badge: "BUDGET PICK", badgeColor: "#3b82f6",
    reasoning: "CoreWeave delivers competitive GPU pricing but has slightly lower SLA guarantees. Best for non-critical workloads.",
    bars: [
      { label: "Price Efficiency", value: 99 }, { label: "Delivery Speed", value: 78 },
      { label: "Reliability", value: 84 }, { label: "SLA Compliance", value: 79 },
    ],
  },
];

const AGENT_STEPS: string[] = [
  "Initializing procurement agent...", "Scanning 47 enterprise vendors...",
  "Filtering by GPU availability...", "Requesting real-time pricing data...",
  "Negotiating volume discounts...", "Analyzing delivery speed vs cost...",
  "Cross-checking SLA agreements...", "Optimizing procurement route...",
  "Running risk assessment...", "Finalizing vendor selection...",
];

const MULTI_AGENTS: Agent[] = [
  { name: "Pricing Agent", role: "Negotiating discounts", color: "#f59e0b", tasks: ["Fetching live market rates", "Applying volume discount logic", "Benchmarking vs competitors"] },
  { name: "Treasury Agent", role: "Optimizing USDC usage", color: "#3b82f6", tasks: ["Calculating gas-optimized routes", "Checking USDC liquidity", "Preparing settlement payload"] },
  { name: "Settlement Agent", role: "Confirming blockchain settlement", color: "#22c55e", tasks: ["Broadcasting to Arc testnet", "Verifying block confirmation", "Updating ledger state"] },
  { name: "Risk Agent", role: "Verifying vendor reliability", color: "#a855f7", tasks: ["Scanning vendor SLA history", "Checking blacklist databases", "Generating risk score"] },
];

const STREAM_EVENTS: StreamEvent[] = [
  { vendor: "Lambda Labs", msg: "GPU A100 inventory restocked — 240 units available", tag: "INVENTORY", tagColor: "#22c55e" },
  { vendor: "AWS", msg: "Spot pricing dropped 12% on p4d.24xlarge instances", tag: "PRICING", tagColor: "#f59e0b" },
  { vendor: "Lambda Labs", msg: "Accepted AI negotiation — volume discount applied", tag: "DEAL", tagColor: "#22c55e" },
  { vendor: "CoreWeave", msg: "Inventory refreshed — H100 cluster online", tag: "INVENTORY", tagColor: "#3b82f6" },
  { vendor: "Treasury", msg: "USDC gas optimized — saved $2.18 on last settlement", tag: "TREASURY", tagColor: "#a855f7" },
  { vendor: "Risk Agent", msg: "Vendor SLA scan complete — Lambda Labs rated LOW risk", tag: "RISK", tagColor: "#22c55e" },
  { vendor: "CoreWeave", msg: "Price updated — $1.88/hr for 48hr+ commitments", tag: "PRICING", tagColor: "#f59e0b" },
  { vendor: "AI Oracle", msg: "Market analysis: GPU demand up 8% week-over-week", tag: "MARKET", tagColor: "#3b82f6" },
  { vendor: "AWS", msg: "Enterprise SLA extended — 99.99% uptime guaranteed", tag: "DEAL", tagColor: "#f59e0b" },
  { vendor: "Arc Network Testnet", msg: "Block #18,423,891 confirmed — avg gas 3.9 Gwei", tag: "CHAIN", tagColor: "#6366f1" },
  { vendor: "Vast.ai", msg: "New A100 cluster added — 80 GPUs at $2.10/hr", tag: "INVENTORY", tagColor: "#3b82f6" },
  { vendor: "Lambda Labs", msg: "API latency improved — p99 now 42ms", tag: "PERF", tagColor: "#22c55e" },
];

const ARC_TESTNET = {
  chainId: "0x" + (5042002).toString(16),
  chainName: "Arc Network Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: ["https://rpc.testnet.arc.network"],
  blockExplorerUrls: ["https://testnet.arcscan.app"],
};
const ARC_USDC = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

const TIMELINE_NODES = [
  { label: "Request", detail: "Procurement initiated" },
  { label: "Scan", detail: "47 vendors analyzed" },
  { label: "Negotiation", detail: "Discounts secured" },
  { label: "Selection", detail: "Lambda Labs chosen" },
  { label: "Settlement", detail: "USDC paid on-chain" },
];

const THEMES: Record<string, ThemeColors> = {
  dark: {
    bg: "#09090b", surface: "#18181b", card: "#18181b", border: "#27272a",
    text: "#ffffff", muted: "#71717a", accent: "#22c55e", input: "#09090b",
  },
  light: {
    bg: "#f4f4f5", surface: "#ffffff", card: "#ffffff", border: "#e4e4e7",
    text: "#09090b", muted: "#71717a", accent: "#16a34a", input: "#ffffff",
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function shortAddr(a: string): string { return a ? a.slice(0, 6) + "..." + a.slice(-4) : ""; }
function nowTime(): string { return new Date().toLocaleTimeString(); }
function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getSystemTheme(): string {
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "dark";
}

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useCountUp(target: number, duration: number, trigger: boolean): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!trigger) { setV(0); return; }
    let cur = 0;
    const step = target / (duration / 16);
    const t = setInterval(() => {
      cur += step;
      if (cur >= target) { setV(target); clearInterval(t); }
      else setV(Math.floor(cur));
    }, 16);
    return () => clearInterval(t);
  }, [target, duration, trigger]);
  return v;
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function TypewriterText({ text, speed = 24, onDone }: { text: string; speed?: number; onDone?: () => void }) {
  const [disp, setDisp] = useState("");
  const [cur, setCur] = useState(true);
  const idx = useRef(0);
  useEffect(() => {
    idx.current = 0; setDisp(""); setCur(true);
    const t = setInterval(() => {
      idx.current++;
      setDisp(text.slice(0, idx.current));
      if (idx.current >= text.length) { clearInterval(t); setCur(false); onDone?.(); }
    }, speed);
    return () => clearInterval(t);
  }, [text, speed, onDone]);
  return (
    <span>
      {disp}
      {cur && (
        <span style={{ display: "inline-block", width: 2, height: "0.8em", background: "#22c55e", marginLeft: 2, verticalAlign: "text-bottom", animation: "blink 0.7s step-end infinite" }} />
      )}
    </span>
  );
}

function TimelineComp({ step, times, T }: { step: number; times: string[]; T: ThemeColors }) {
  return (
    <div style={{ position: "relative" }}>
      <div style={{ position: "absolute", top: 20, left: "9%", right: "9%", height: 2, background: T.border, borderRadius: 2 }}>
        <div style={{ height: "100%", background: "#22c55e", borderRadius: 2, width: `${step <= 0 ? 0 : (step / (TIMELINE_NODES.length - 1)) * 100}%`, transition: "width 0.8s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", position: "relative" }}>
        {TIMELINE_NODES.map((node, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "18%", textAlign: "center" }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: done ? "#22c55e" : active ? "#3b82f6" : T.border, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.88rem", border: `2px solid ${done ? "#22c55e" : active ? "#3b82f6" : T.border}`, marginBottom: 6, position: "relative", zIndex: 1, fontWeight: 700, color: done || active ? "#000" : T.muted, transition: "all 0.5s" }}>
                {done ? "✓" : i + 1}
              </div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: done ? "#22c55e" : active ? T.text : T.muted }}>{node.label}</div>
              <div style={{ fontSize: "0.62rem", color: T.muted, marginTop: 2 }}>{node.detail}</div>
              {times[i] && <div style={{ fontSize: "0.58rem", color: "#22c55e", marginTop: 2 }}>{times[i]}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Modal({ children, onClose, T, width = 480 }: { children: React.ReactNode; onClose: () => void; T: ThemeColors; width?: number }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000000cc", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, animation: "fadeIn 0.2s ease" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 20, padding: "2rem", width, maxWidth: "92vw", maxHeight: "90vh", overflowY: "auto", animation: "modalPop 0.3s cubic-bezier(0.34,1.56,0.64,1)", position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 16, background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: "1.2rem", fontFamily: "inherit" }}>✕</button>
        {children}
      </div>
    </div>
  );
}

function AppHeader({
  T, S, wallet, page, setPage, disconnectWallet, connectInjected, walletError,
}: {
  T: ThemeColors; S: StyleSet; wallet: WalletState; page: string;
  setPage: (p: string) => void; disconnectWallet: () => void;
  connectInjected?: () => void; walletError?: string;
}) {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 2rem", borderBottom: `1px solid ${T.border}`, position: "sticky", top: 0, background: T.bg, zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={() => setPage("landing")}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#000", fontSize: "0.9rem" }}>P</div>
          <span style={{ fontWeight: 800, fontSize: "1rem", color: "#22c55e" }}>ProcureX</span>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {([["app", "Dashboard"], ["profile", "Profile"]] as [string, string][]).map(([p, l]) => (
            <button key={p} onClick={() => setPage(p)} style={{ background: page === p ? "#22c55e22" : "transparent", color: page === p ? "#22c55e" : T.muted, border: "none", borderRadius: 7, padding: "5px 12px", cursor: "pointer", fontSize: "0.8rem", fontWeight: page === p ? 700 : 400, fontFamily: "inherit" }}>{l}</button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {!wallet?.connected ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <button onClick={connectInjected} style={S.btn()}>Connect Wallet</button>
            {walletError && <span style={{ fontSize: "0.68rem", color: "#ef4444" }}>{walletError}</span>}
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#0f2a0f", border: "1px solid #22c55e", borderRadius: 20, padding: "6px 12px" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#22c55e" }}>Connected</span>
            </div>
            <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 12px", fontSize: "0.75rem", color: T.muted }}>{shortAddr(wallet.address)}</div>
            <div style={{ background: T.surface, border: "1px solid #6366f133", borderRadius: 8, padding: "4px 8px", fontSize: "0.65rem", color: "#818cf8" }}>Arc Network Testnet</div>
            <button onClick={disconnectWallet} style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "0.75rem", fontFamily: "inherit" }}>Disconnect</button>
          </div>
        )}
      </div>
    </header>
  );
}

function Footer({ T, S }: { T: ThemeColors; S: StyleSet }) {
  return (
    <footer style={{ borderTop: `1px solid ${T.border}`, padding: "2.5rem 3rem", marginTop: "2rem" }}>
      <div style={{ maxWidth: 960, margin: "0 auto", display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "2rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#000" }}>P</div>
            <span style={{ fontWeight: 800, color: "#22c55e", fontSize: "1rem" }}>ProcureX</span>
          </div>
          <p style={{ color: T.muted, fontSize: "0.82rem", lineHeight: 1.7, maxWidth: 300, margin: "0 0 14px" }}>Autonomous AI procurement engine on Arc Network Testnet. Scan, negotiate, and settle — all in under 60 seconds.</p>
          <div style={{ display: "flex", gap: 12 }}>
            <a href="mailto:hello@procurex.ai" style={{ color: T.muted, fontSize: "0.78rem", textDecoration: "none" }}>✉ hello@procurex.ai</a>
            <a href="https://twitter.com/procurex_ai" target="_blank" rel="noopener noreferrer" style={{ color: T.muted, fontSize: "0.78rem", textDecoration: "none" }}>𝕏 @procurex_ai</a>
          </div>
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: "0.82rem", marginBottom: 10 }}>Product</p>
          {["Features", "Docs", "Changelog", "Roadmap"].map((l) => (
            <div key={l} style={{ color: T.muted, fontSize: "0.78rem", marginBottom: 6, cursor: "pointer" }}>{l}</div>
          ))}
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: "0.82rem", marginBottom: 10 }}>Chain</p>
          <div style={{ color: T.muted, fontSize: "0.78rem", marginBottom: 6 }}>Arc Network Testnet</div>
          <div style={{ color: T.muted, fontSize: "0.78rem", marginBottom: 6 }}>USDC Payments</div>
          <div style={{ color: T.muted, fontSize: "0.78rem", marginBottom: 6 }}>Gas Optimized</div>
          <div style={{ ...S.badge("#22c55e"), display: "inline-block", marginTop: 6 }}>BETA</div>
        </div>
      </div>
      <div style={{ maxWidth: 960, margin: "1.5rem auto 0", borderTop: `1px solid ${T.border}`, paddingTop: "1.2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: T.muted, fontSize: "0.72rem" }}>© 2025 ProcureX. Built on Arc Network Testnet.</span>
        <span style={{ color: T.muted, fontSize: "0.72rem" }}>Powered by AI · USDC · Arc</span>
      </div>
    </footer>
  );
}

// ─── Global CSS ───────────────────────────────────────────────────────────────
const globalCss = `
  @keyframes spin        { to { transform: rotate(360deg); } }
  @keyframes pulse       { 0%,100% { opacity:1; } 50% { opacity:0.35; } }
  @keyframes blink       { 0%,100% { opacity:1; } 50% { opacity:0; } }
  @keyframes fadeIn      { from { opacity:0; } to { opacity:1; } }
  @keyframes fadeSlideIn { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
  @keyframes modalPop    { from { opacity:0; transform:scale(0.9) translateY(16px); } to { opacity:1; transform:scale(1) translateY(0); } }
  @keyframes drawRing    { from { stroke-dashoffset:226; } to { stroke-dashoffset:0; } }
  @keyframes checkPop    { from { opacity:0; transform:scale(0); } to { opacity:1; transform:scale(1); } }
  * { box-sizing: border-box; }
  input:focus { border-color: #22c55e !important; box-shadow: 0 0 0 2px #22c55e22; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #27272a; border-radius: 4px; }
`;

// ─── Main Page Component ──────────────────────────────────────────────────────
export default function Home() {
  // Theme
  const [themePref, setThemePref] = useState<string>("dark");
  const themeKey = themePref === "system" ? getSystemTheme() : themePref;
  const T: ThemeColors = THEMES[themeKey];

  // Nav
  const [page, setPage] = useState<string>("landing");

  // Wallet
  const [wallet, setWallet] = useState<WalletState>({ connected: false, address: "", type: "" });
  const [walletError, setWalletError] = useState<string>("");

  // Form
  const [item, setItem] = useState<string>("");
  const [qty, setQty] = useState<string>("");
  const [budget, setBudget] = useState<string>("");

  // Procurement
  const [procState, setProcState] = useState<string>("idle");
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [vendorScores, setVendorScores] = useState<Record<string, number>>({});
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [expandedVendor, setExpandedVendor] = useState<string | null>(null);
  const [agentLogs, setAgentLogs] = useState<{ msg: string }[]>([]);

  // Timeline
  const [timelineStep, setTimelineStep] = useState<number>(-1);
  const [timelineTimes, setTimelineTimes] = useState<string[]>([]);

  // Multi-agent
  const [agentPhase, setAgentPhase] = useState<string>("idle");
  const [agentStatuses, setAgentStatuses] = useState<Record<string, string>>({});
  const [agentTaskIdx, setAgentTaskIdx] = useState<Record<string, number>>({});
  const [agentDone, setAgentDone] = useState<Record<string, boolean>>({});

  // Payment
  const [payState, setPayState] = useState<string>("idle");
  const [payStep, setPayStep] = useState<number>(-1);
  const [txHash, setTxHash] = useState<string>("");
  const [blockNum, setBlockNum] = useState<number>(0);
  const [payError, setPayError] = useState<string>("");

  // Modals
  const [showVendorModal, setShowVendorModal] = useState<boolean>(false);
  const [showPayModal, setShowPayModal] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [showTxModal, setShowTxModal] = useState<boolean>(false);
  const [showRetryModal, setShowRetryModal] = useState<boolean>(false);

  // Analytics — always animate from 0 on every mount/refresh, no trigger needed
  const [analyticsOn, setAnalyticsOn] = useState<boolean>(false);
  useEffect(() => { setAnalyticsOn(true); }, []);
  const savingsCount = useCountUp(3240, 1500, analyticsOn);
  const spendCount = useCountUp(24500, 1500, analyticsOn);
  const vendorCount = useCountUp(12, 1000, analyticsOn);
  const confCount = useCountUp(94, 1200, analyticsOn);

  // Stream
  const [streamEvents, setStreamEvents] = useState<StreamEvent[]>(STREAM_EVENTS.slice(0, 4));
  const streamIdx = useRef<number>(4);

  // History
  const [history, setHistory] = useState<TxRecord[]>([]);

  // Profile
  const [profileTab, setProfileTab] = useState<string>("overview");

  const feedRef = useRef<HTMLDivElement>(null);

  // Fix 4: Disconnect wallet on tab close / refresh (no persistence)
  useEffect(() => {
    // Clear any stale session flag on mount = fresh load
    sessionStorage.removeItem("walletSession");
    const handleUnload = () => sessionStorage.removeItem("walletSession");
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      const next = STREAM_EVENTS[streamIdx.current % STREAM_EVENTS.length];
      streamIdx.current++;
      setStreamEvents((prev) => [next, ...prev].slice(0, 8));
    }, 2200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [agentLogs, completedSteps]);

  // ─── Wallet ────────────────────────────────────────────────────────────────
  async function connectInjected() {
    setWalletError("");
    const eth = (window as any).ethereum;
    if (!eth) { setWalletError("No wallet found. Install MetaMask, Rabby, or Coinbase Wallet."); return; }
    try {
      const accounts: string[] = await eth.request({ method: "eth_requestAccounts" });
      if (!accounts.length) { setWalletError("No accounts returned."); return; }
      setWallet({ connected: true, address: accounts[0], type: "injected" });
      try {
        await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: ARC_TESTNET.chainId }] });
      } catch (e: any) {
        if (e.code === 4902) await eth.request({ method: "wallet_addEthereumChain", params: [ARC_TESTNET] });
      }
      eth.on("accountsChanged", (accs: string[]) => {
        if (!accs.length) setWallet({ connected: false, address: "", type: "" });
        else setWallet((w) => ({ ...w, address: accs[0] }));
      });
    } catch (e: any) {
      if (e.code === 4001) setWalletError("Connection rejected.");
      else setWalletError(e.message?.slice(0, 80) || "Connection failed.");
    }
  }

  function disconnectWallet() {
    setWallet({ connected: false, address: "", type: "" });
    setWalletError("");
    setProcState("idle");
    setActiveStep(-1);
    setCompletedSteps([]);
    setVendorScores({});
    setSelectedVendor("");
    setPayState("idle");
    setPayStep(-1);
    setTxHash("");
    setBlockNum(0);
    setTimelineStep(-1);
    setTimelineTimes([]);
    setAgentPhase("idle");
    setAgentLogs([]);
    setShowVendorModal(false);
    setShowPayModal(false);
    setShowSuccessModal(false);
    setShowTxModal(false);
    setShowRetryModal(false);
  }

  // ─── Procurement ───────────────────────────────────────────────────────────
  async function runProcurement() {
    if (!item || !qty || !budget) return;
    if (procState === "running") return;
    setProcState("running");
    setCompletedSteps([]);
    setActiveStep(0);
    setVendorScores({});
    setSelectedVendor("");
    setTimelineStep(0);
    setTimelineTimes([nowTime()]);
    setAgentPhase("idle");
    setAgentStatuses({});
    setAgentTaskIdx({});
    setAgentDone({});
    setAgentLogs([{ msg: "Starting procurement process..." }]);
    setPayState("idle");
    setPayStep(-1);
    setTxHash("");
    setBlockNum(0);
    setShowVendorModal(false);
    setShowPayModal(false);

    for (let i = 0; i < AGENT_STEPS.length; i++) {
      await new Promise((r) => setTimeout(r, 600));
      setActiveStep(i);
      setAgentLogs((prev) => [...prev, { msg: AGENT_STEPS[i] }]);
      if (i === 1) { setTimelineStep(1); setTimelineTimes((t) => [...t, nowTime()]); }
      if (i === 4) { setTimelineStep(2); setTimelineTimes((t) => [...t, nowTime()]); }
      if (i === 9) { setTimelineStep(3); setTimelineTimes((t) => [...t, nowTime()]); }
      setCompletedSteps((prev) => [...prev, i - 1]);
    }
    setCompletedSteps((prev) => [...prev, AGENT_STEPS.length - 1]);
    setActiveStep(-1);

    const scores: Record<string, number> = {};
    VENDORS.forEach((v) => { scores[v.name] = v.score; });
    setVendorScores(scores);
    setSelectedVendor("Lambda Labs");
    setAgentLogs((prev) => [
      ...prev,
      { msg: "Vendor selected: Lambda Labs (Score: 94/100)" },
      { msg: "Procurement complete. Ready for USDC payment." },
    ]);
    setProcState("done");
    setAnalyticsOn(true);
    runMultiAgents();
    setTimeout(() => { setShowVendorModal(true); }, 800);
  }

  async function runMultiAgents() {
    setAgentPhase("running");
    for (let ai = 0; ai < MULTI_AGENTS.length; ai++) {
      const agent = MULTI_AGENTS[ai];
      await new Promise((r) => setTimeout(r, ai * 400));
      setAgentStatuses((s) => ({ ...s, [agent.name]: "running" }));
      for (let ti = 0; ti < agent.tasks.length; ti++) {
        await new Promise((r) => setTimeout(r, 600));
        setAgentTaskIdx((s) => ({ ...s, [agent.name]: ti }));
      }
      await new Promise((r) => setTimeout(r, 300));
      setAgentDone((s) => ({ ...s, [agent.name]: true }));
      setAgentStatuses((s) => ({ ...s, [agent.name]: "done" }));
    }
    setAgentPhase("done");
  }

  // ─── Payment ───────────────────────────────────────────────────────────────
  async function runPayment() {
    setPayError("");
    setPayState("running");
    setPayStep(0);
    const eth = (window as any).ethereum;
    if (!eth || !wallet.address) {
      setPayError("Please connect your wallet first.");
      setPayState("failed");
      setShowRetryModal(true);
      return;
    }
    try {
      setPayStep(0);
      const RECIPIENT = "0x000000000000000000000000000000000000dEaD";
      const sel = "0xa9059cbb";
      const paddedTo = "000000000000000000000000" + RECIPIENT.slice(2);
      // 1 = 0.000001 USDC (6 decimals) — negligible deduction for demo
      const paddedAmt = "0000000000000000000000000000000000000000000000000000000000000001";
      const data = sel + paddedTo + paddedAmt;
      await new Promise((r) => setTimeout(r, 500));
      setPayStep(1);
      const hash: string = await eth.request({
        method: "eth_sendTransaction",
        params: [{ from: wallet.address, to: ARC_USDC, data, chainId: ARC_TESTNET.chainId }],
      });
      setTxHash(hash);
      setPayStep(2);
      await new Promise((r) => setTimeout(r, 600));
      setPayStep(3);
      let receipt: any = null;
      for (let attempt = 0; attempt < 60; attempt++) {
        await new Promise((r) => setTimeout(r, 2000));
        receipt = await eth.request({ method: "eth_getTransactionReceipt", params: [hash] });
        if (receipt?.blockNumber) break;
      }
      if (!receipt) throw new Error("Transaction not confirmed within timeout.");
      const bn = parseInt(receipt.blockNumber, 16);
      setBlockNum(bn);
      setPayState("done");
      setTimelineStep(4);
      setTimelineTimes((t) => [...t, nowTime()]);
      setShowPayModal(false);
      setHistory((h) => [{
        id: Date.now(), item, qty, budget, vendor: "Lambda Labs",
        amount: "$42.50 USDC", txHash: hash, block: bn,
        timestamp: Date.now(), status: "Confirmed",
      }, ...h]);
      setTimeout(() => setShowSuccessModal(true), 400);
    } catch (e: any) {
      if (e.code === 4001 || e.message?.toLowerCase().includes("user rejected") || e.message?.toLowerCase().includes("user denied")) {
        setPayError("Transaction rejected. Please confirm in your wallet.");
      } else {
        setPayError(e.message?.slice(0, 100) || "Transaction failed.");
      }
      setPayState("failed");
      setShowPayModal(false);
      setShowRetryModal(true);
    }
  }

  // ─── Styles ────────────────────────────────────────────────────────────────
  const S: StyleSet = {
    page: { minHeight: "100vh", background: T.bg, color: T.text, fontFamily: "'Courier New', Courier, monospace", transition: "background 0.3s, color 0.3s" },
    surface: { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16 },
    input: { background: T.input, border: `1px solid ${T.border}`, color: T.text, borderRadius: 8, padding: "8px 12px", fontSize: "0.85rem", width: "100%", boxSizing: "border-box", outline: "none", fontFamily: "inherit" },
    btn: (color = T.accent, textColor = "#000") => ({ background: color, color: textColor, border: "none", borderRadius: 10, padding: "11px 18px", fontWeight: 700, cursor: "pointer", fontSize: "0.85rem", transition: "opacity 0.2s", fontFamily: "inherit" }),
    ghostBtn: { background: "transparent", color: T.muted, border: `1px solid ${T.border}`, borderRadius: 10, padding: "10px 16px", fontWeight: 600, cursor: "pointer", fontSize: "0.82rem", fontFamily: "inherit" },
    badge: (c: string) => ({ fontSize: "0.62rem", fontWeight: 700, padding: "2px 7px", borderRadius: 6, background: c + "22", color: c, border: `1px solid ${c}44` }),
    tag: { display: "inline-flex", alignItems: "center", gap: 6, background: "#0f2a0f", border: "1px solid #22c55e33", borderRadius: 20, padding: "4px 12px", fontSize: "0.72rem", color: "#22c55e" },
  };

  // ─── Landing Page ──────────────────────────────────────────────────────────
  if (page === "landing") {
    return (
      <div style={S.page}>
        <style>{globalCss}</style>
        <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1.2rem 3rem", borderBottom: `1px solid ${T.border}`, position: "sticky", top: 0, background: T.bg, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#000", fontSize: "1rem" }}>P</div>
            <span style={{ fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.5px", color: "#22c55e" }}>ProcureX</span>
            <span style={{ ...S.badge("#6366f1"), marginLeft: 4 }}>BETA</span>
          </div>
          <div style={{ display: "flex", gap: "2rem", fontSize: "0.85rem", color: T.muted }}>
            {["About", "Features", "Docs"].map((l) => (
              <a key={l} href={`#${l.toLowerCase()}`} style={{ color: T.muted, textDecoration: "none" }}>{l}</a>
            ))}
          </div>
          <button onClick={() => setPage("app")} style={S.btn()}>Launch App →</button>
        </nav>

        <section style={{ textAlign: "center", padding: "7rem 3rem 5rem" }}>
          <div style={{ ...S.tag, display: "inline-flex", marginBottom: "1.5rem" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e", animation: "pulse 1.2s infinite" }} />
            LIVE ON ARC TESTNET
          </div>
          <h1 style={{ fontSize: "clamp(2.5rem, 6vw, 5rem)", fontWeight: 900, margin: "0 0 1.5rem", lineHeight: 1.05, letterSpacing: "-2px" }}>
            AI-Powered<br /><span style={{ color: "#22c55e" }}>Procurement</span><br />On-Chain.
          </h1>
          <p style={{ color: T.muted, fontSize: "1.15rem", maxWidth: 560, margin: "0 auto 3rem", lineHeight: 1.7 }}>
            ProcureX automates vendor discovery, AI negotiation, and USDC settlement — all in under 60 seconds on the Arc testnet.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => setPage("app")} style={{ ...S.btn(), padding: "14px 32px", fontSize: "1rem" }}>Get Started →</button>
            <a href="#docs" style={{ ...S.ghostBtn, padding: "14px 28px", fontSize: "1rem", textDecoration: "none", display: "inline-block" }}>Read Docs</a>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: "3rem", marginTop: "5rem", flexWrap: "wrap" }}>
            {([["47+", "Vendors Indexed"], ["< 60s", "Avg Cycle Time"], ["$3,240", "Avg Savings/Month"], ["99.9%", "Uptime SLA"]] as [string, string][]).map(([v, l]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "2rem", fontWeight: 900, color: "#22c55e" }}>{v}</div>
                <div style={{ fontSize: "0.78rem", color: T.muted }}>{l}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="about" style={{ padding: "4rem 3rem", maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", alignItems: "center" }}>
            <div>
              <p style={{ ...S.badge("#22c55e"), display: "inline-block", marginBottom: "1rem" }}>WHAT IS PROCUREX</p>
              <h2 style={{ fontSize: "2rem", fontWeight: 900, letterSpacing: "-1px", margin: "0 0 1rem" }}>Procurement,<br />Re-invented.</h2>
              <p style={{ color: T.muted, lineHeight: 1.8 }}>ProcureX is an autonomous AI procurement engine. It replaces weeks of RFQ cycles with a single click — scanning vendors, negotiating prices, and settling payments on-chain via USDC on the Arc Network Testnet.</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {([
                ["🔍", "Problem", "Enterprise procurement is slow, opaque, and expensive — averaging 3+ weeks per cycle."],
                ["⚡", "Solution", "AI agents negotiate in real-time and settle instantly on-chain, cutting cycle time to under 60 seconds."],
                ["🔗", "Chain", "Built on Arc Network Testnet with USDC for fast, cheap, and auditable settlement."],
              ] as [string, string, string][]).map(([icon, title, desc]) => (
                <div key={title} style={{ ...S.surface, padding: "1rem 1.2rem", display: "flex", gap: 14 }}>
                  <span style={{ fontSize: "1.3rem" }}>{icon}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", marginBottom: 4 }}>{title}</div>
                    <div style={{ color: T.muted, fontSize: "0.78rem", lineHeight: 1.6 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" style={{ padding: "4rem 3rem", background: T.surface, borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          <div style={{ maxWidth: 960, margin: "0 auto" }}>
            <p style={{ ...S.badge("#22c55e"), display: "inline-block", marginBottom: "1rem" }}>FEATURES</p>
            <h2 style={{ fontSize: "1.8rem", fontWeight: 900, letterSpacing: "-1px", margin: "0 0 2.5rem" }}>Everything You Need</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
              {([
                ["🤖", "Multi-Agent AI", "Pricing, Treasury, Risk, and Settlement agents work in parallel to optimize every procurement."],
                ["💰", "USDC Settlement", "On-chain payments on Arc Network Testnet. Transparent, instant, and gas-optimized."],
                ["📊", "Live Analytics", "Real-time vendor scoring, spend tracking, and AI savings dashboard."],
                ["🛡️", "Risk Assessment", "Automated SLA verification, blacklist checks, and vendor reliability scoring."],
                ["⚡", "Real-time Negotiation", "AI negotiates volume discounts directly with vendors during procurement."],
                ["📋", "Transaction History", "Full audit trail of all procurements and payments stored locally."],
              ] as [string, string, string][]).map(([icon, title, desc]) => (
                <div key={title} style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: 12, padding: "1.2rem" }}>
                  <div style={{ fontSize: "1.4rem", marginBottom: 10 }}>{icon}</div>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", marginBottom: 6 }}>{title}</div>
                  <div style={{ color: T.muted, fontSize: "0.78rem", lineHeight: 1.6 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="docs" style={{ padding: "4rem 3rem", maxWidth: 800, margin: "0 auto" }}>
          <p style={{ ...S.badge("#6366f1"), display: "inline-block", marginBottom: "1rem" }}>DOCS</p>
          <h2 style={{ fontSize: "1.8rem", fontWeight: 900, letterSpacing: "-1px", margin: "0 0 2rem" }}>Quick Start</h2>
          {([
            ["1", "Connect Wallet", "Click 'Launch App' and connect your browser wallet (MetaMask, Rabby, or Coinbase). ProcureX will switch you to Arc Network Testnet automatically."],
            ["2", "Submit Request", "Enter the item, quantity, and budget for your procurement. Click 'Start AI Procurement'."],
            ["3", "AI Runs Agents", "Watch 4 specialized AI agents negotiate with 47+ vendors in real time, scoring each one."],
            ["4", "Review & Pay", "Accept the AI-recommended vendor and execute a USDC payment on Arc Network Testnet. Done."],
          ] as [string, string, string][]).map(([n, title, desc]) => (
            <div key={n} style={{ display: "flex", gap: 20, marginBottom: "1.5rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#22c55e", color: "#000", fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n}</div>
              <div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{title}</div>
                <div style={{ color: T.muted, fontSize: "0.85rem", lineHeight: 1.7 }}>{desc}</div>
              </div>
            </div>
          ))}
          <button onClick={() => setPage("app")} style={{ ...S.btn(), marginTop: "1rem" }}>Open App →</button>
        </section>

        <Footer T={T} S={S} />
      </div>
    );
  }

  // ─── Profile Page ──────────────────────────────────────────────────────────
  if (page === "profile") {
    return (
      <div style={S.page}>
        <style>{globalCss}</style>
        <AppHeader T={T} S={S} wallet={wallet} page={page} setPage={setPage} disconnectWallet={disconnectWallet} />
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "2rem" }}>
          <h2 style={{ fontWeight: 900, fontSize: "1.4rem", marginBottom: "1.5rem" }}>Profile</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: "1.5rem", borderBottom: `1px solid ${T.border}`, paddingBottom: 12 }}>
            {["overview", "history", "settings"].map((tab) => (
              <button key={tab} onClick={() => setProfileTab(tab)} style={{ background: profileTab === tab ? T.accent : "transparent", color: profileTab === tab ? "#000" : T.muted, border: profileTab === tab ? "none" : `1px solid ${T.border}`, borderRadius: 8, padding: "7px 16px", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem", textTransform: "capitalize", fontFamily: "inherit" }}>
                {tab}
              </button>
            ))}
          </div>

          {profileTab === "overview" && (
            <div>
              <div style={{ ...S.surface, padding: "1.5rem", marginBottom: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: "1.2rem" }}>
                  <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#22c55e22", border: "2px solid #22c55e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#22c55e", fontSize: "1.2rem" }}>
                    {wallet.connected ? wallet.address.slice(2, 4).toUpperCase() : "?"}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "1rem" }}>{wallet.connected ? shortAddr(wallet.address) : "Not connected"}</div>
                    <div style={{ color: T.muted, fontSize: "0.78rem" }}>Arc Network Testnet · USDC</div>
                  </div>
                  {wallet.connected && <span style={{ ...S.badge("#22c55e"), marginLeft: "auto" }}>CONNECTED</span>}
                </div>
                {wallet.connected && (
                  <div style={{ background: T.bg, borderRadius: 10, padding: "10px 14px", fontSize: "0.78rem" }}>
                    <div style={{ color: T.muted, marginBottom: 4 }}>Full Address</div>
                    <div style={{ fontFamily: "monospace", color: T.text, wordBreak: "break-all" }}>{wallet.address}</div>
                  </div>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {([["Total Procurements", history.length], ["USDC Spent", `$${(history.length * 42.5).toFixed(2)}`], ["Vendors Used", "3"], ["Avg Score", "94%"]] as [string, string | number][]).map(([l, v]) => (
                  <div key={l} style={{ ...S.surface, padding: "1rem" }}>
                    <div style={{ color: T.muted, fontSize: "0.75rem", marginBottom: 4 }}>{l}</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: 800, color: T.accent }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {profileTab === "history" && (
            <div>
              {history.length === 0 ? (
                <div style={{ ...S.surface, padding: "2rem", textAlign: "center", color: T.muted }}>
                  No transactions yet. Start a procurement to see history.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {history.map((tx) => (
                    <div key={tx.id} style={{ ...S.surface, padding: "1rem 1.2rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{tx.item} × {tx.qty}</div>
                          <div style={{ color: T.muted, fontSize: "0.75rem" }}>{tx.vendor} · {fmtDate(tx.timestamp)}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 700, color: T.accent }}>{tx.amount}</div>
                          <span style={S.badge("#22c55e")}>{tx.status}</span>
                        </div>
                      </div>
                      <div style={{ background: T.bg, borderRadius: 8, padding: "6px 10px", fontSize: "0.72rem", color: T.muted }}>
                        TX: {tx.txHash ? shortAddr(tx.txHash) : "N/A"} · Block #{tx.block?.toLocaleString() || "–"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {profileTab === "settings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ ...S.surface, padding: "1.2rem" }}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Theme</div>
                <div style={{ display: "flex", gap: 10 }}>
                  {["dark", "light", "system"].map((t) => (
                    <button key={t} onClick={() => setThemePref(t)} style={{ background: themePref === t ? T.accent : "transparent", color: themePref === t ? "#000" : T.muted, border: `1px solid ${T.border}`, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem", fontFamily: "inherit", textTransform: "capitalize" }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ ...S.surface, padding: "1.2rem" }}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Wallet</div>
                {wallet.connected ? (
                  <div>
                    <div style={{ fontSize: "0.82rem", color: T.muted, marginBottom: 12 }}>Connected: {shortAddr(wallet.address)}</div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={disconnectWallet} style={{ ...S.btn("#ef4444", "#fff"), fontSize: "0.82rem" }}>Disconnect Wallet</button>
                      <button onClick={() => { disconnectWallet(); connectInjected(); }} style={{ ...S.ghostBtn, fontSize: "0.82rem" }}>Change Wallet</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={connectInjected} style={S.btn()}>Connect Wallet</button>
                )}
              </div>
            </div>
          )}
        </div>
        <Footer T={T} S={S} />
      </div>
    );
  }

  // ─── Main Dashboard ────────────────────────────────────────────────────────
  return (
    <div style={S.page}>
      <style>{globalCss}</style>
      <AppHeader T={T} S={S} wallet={wallet} page={page} setPage={setPage} disconnectWallet={disconnectWallet} connectInjected={connectInjected} walletError={walletError} />

      <div style={{ padding: "1.5rem 2rem", maxWidth: 1400, margin: "0 auto" }}>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1.2rem", marginBottom: "1.5rem" }}>
          {([
            { label: "Monthly Procurement", value: `$${spendCount.toLocaleString()}`, color: T.accent },
            { label: "AI Savings", value: `$${savingsCount.toLocaleString()}`, color: T.accent },
            { label: "Active Vendors", value: vendorCount, color: "#3b82f6" },
            { label: "AI Confidence", value: `${confCount}%`, color: "#f59e0b" },
          ] as { label: string; value: string | number; color: string }[]).map((c) => (
            <div key={c.label} style={{ ...S.surface, padding: "1.2rem" }}>
              <p style={{ color: T.muted, fontSize: "0.75rem", margin: "0 0 6px" }}>{c.label}</p>
              <h2 style={{ fontSize: "1.8rem", fontWeight: 800, margin: 0, color: c.color }}>{c.value}</h2>
            </div>
          ))}
        </div>

        {/* Main Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1.2rem", marginBottom: "1.2rem", alignItems: "start", gridAutoRows: "1fr" }}>

          {/* New Request */}
          <div style={{ ...S.surface, padding: "1.5rem", height: 420, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            <h3 style={{ margin: "0 0 1.2rem", fontSize: "1rem", fontWeight: 700 }}>New Request</h3>
            {([
              { label: "Item", value: item, set: setItem, placeholder: "e.g. NVIDIA A100 GPU" },
              { label: "Quantity", value: qty, set: setQty, placeholder: "e.g. 10 units" },
              { label: "Budget", value: budget, set: setBudget, placeholder: "e.g. $50,000" },
            ] as { label: string; value: string; set: (v: string) => void; placeholder: string }[]).map((f) => (
              <div key={f.label} style={{ marginBottom: "1rem" }}>
                <label style={{ color: T.muted, fontSize: "0.75rem", display: "block", marginBottom: 4 }}>{f.label}</label>
                <input value={f.value} onChange={(e) => f.set(e.target.value)} placeholder={f.placeholder} style={S.input} />
              </div>
            ))}
            <button
              onClick={runProcurement}
              disabled={procState === "running" || !item || !qty || !budget}
              style={{ ...S.btn(procState === "running" || !item || !qty || !budget ? T.border : T.accent, procState === "running" ? T.muted : "#000"), width: "100%", cursor: procState === "running" || !item || !qty || !budget ? "not-allowed" : "pointer" }}
            >
              {procState === "running" ? "Agent Running..." : "Start AI Procurement"}
            </button>

            {procState === "done" && (
              <div style={{ marginTop: "1rem", borderTop: `1px solid ${T.border}`, paddingTop: "1rem" }}>
                <div style={{ background: "#0f2a0f", border: "1px solid #22c55e44", borderRadius: 10, padding: "10px 12px", marginBottom: 10 }}>
                  <p style={{ color: "#22c55e", fontWeight: 700, fontSize: "0.82rem", margin: "0 0 2px" }}>✓ Procurement Complete</p>
                  <p style={{ color: T.muted, fontSize: "0.74rem", margin: 0 }}>Lambda Labs · 10× A100 · $2.40/hr</p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setShowVendorModal(true)} style={{ ...S.ghostBtn, flex: 1, fontSize: "0.78rem" }}>View Vendor</button>
                  {payState === "idle" && <button onClick={() => setShowPayModal(true)} style={{ ...S.btn("#3b82f6", "#fff"), flex: 1, fontSize: "0.78rem" }}>Pay USDC</button>}
                  {payState === "done" && <span style={{ ...S.badge("#22c55e"), alignSelf: "center", fontSize: "0.72rem" }}>PAID ✓</span>}
                  {payState === "failed" && <button onClick={() => setShowRetryModal(true)} style={{ ...S.btn("#ef4444", "#fff"), flex: 1, fontSize: "0.78rem" }}>Retry</button>}
                </div>
              </div>
            )}
          </div>

          {/* Agent Feed */}
          <div style={{ ...S.surface, padding: "1.5rem", height: 420, overflowY: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>Agent Feed</h3>
              {procState === "running" && <span style={{ ...S.badge("#22c55e"), animation: "pulse 1s infinite" }}>LIVE</span>}
            </div>
            <div ref={feedRef} style={{ overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
              {agentLogs.length === 0 && <p style={{ color: T.muted, fontSize: "0.78rem" }}>Waiting for procurement request...</p>}
              {AGENT_STEPS.map((step, i) => {
                const isActive = activeStep === i;
                const isDone = completedSteps.includes(i);
                if (!isDone && !isActive) return null;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, background: isActive ? "#0f2a1f" : T.bg, border: `1px solid ${isActive ? "#22c55e33" : T.border}`, fontSize: "0.78rem" }}>
                    {isActive
                      ? <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", border: "2px solid #22c55e", borderTopColor: "transparent", animation: "spin 0.8s linear infinite", flexShrink: 0 }} />
                      : <span style={{ color: "#22c55e", flexShrink: 0 }}>✓</span>}
                    <span style={{ color: isActive ? T.text : T.muted }}>
                      {isActive ? <TypewriterText text={step} speed={22} /> : step}
                    </span>
                  </div>
                );
              })}
              {procState === "done" && (
                <div style={{ padding: "8px 10px", borderRadius: 10, background: "#0f2a0f", border: "1px solid #22c55e", fontSize: "0.8rem", color: "#22c55e", fontWeight: 700 }}>
                  <TypewriterText text="Vendor Selected: Lambda Labs · Score 94/100" speed={18} />
                </div>
              )}
            </div>
          </div>

          {/* Vendor Marketplace */}
          <div style={{ ...S.surface, padding: "1.5rem", height: 420, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            <h3 style={{ margin: "0 0 1rem", fontSize: "1rem", fontWeight: 700 }}>Vendor Marketplace</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, overflowY: "auto" }}>
              {[...VENDORS].sort((a, b) => (vendorScores[b.name] || 0) - (vendorScores[a.name] || 0)).map((v) => (
                <div key={v.name}>
                  <div
                    onClick={() => setExpandedVendor(expandedVendor === v.name ? null : v.name)}
                    style={{ background: selectedVendor === v.name ? "#0f2a0f" : T.bg, border: `1px solid ${selectedVendor === v.name ? "#22c55e" : T.border}`, borderRadius: 10, padding: "10px 12px", cursor: "pointer" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
                          <span style={{ fontSize: "0.88rem", fontWeight: 700 }}>{v.name}</span>
                          {vendorScores[v.name] && <span style={S.badge(v.badgeColor)}>{v.badge}</span>}
                        </div>
                        <span style={{ fontSize: "0.75rem", color: T.muted }}>{v.price}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        {vendorScores[v.name] ? <span style={{ fontSize: "1.2rem", fontWeight: 800, color: v.badgeColor }}>{v.score}</span> : <span style={{ fontSize: "0.7rem", color: "#3f3f46" }}>Pending</span>}
                        <div style={{ fontSize: "0.6rem", color: T.muted }}>AI Score</div>
                      </div>
                    </div>
                    {vendorScores[v.name] && <div style={{ marginTop: 4, fontSize: "0.65rem", color: "#3b82f6" }}>{expandedVendor === v.name ? "▲ hide" : "▼ details"}</div>}
                  </div>
                  {expandedVendor === v.name && vendorScores[v.name] && (
                    <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderTop: "none", borderRadius: "0 0 10px 10px", padding: "10px 12px" }}>
                      {v.bars.map((bar) => (
                        <div key={bar.label} style={{ marginBottom: 6 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: T.muted, marginBottom: 2 }}><span>{bar.label}</span><span>{bar.value}</span></div>
                          <div style={{ background: T.border, borderRadius: 3, height: 5 }}>
                            <div style={{ background: v.badgeColor, width: `${bar.value}%`, height: "100%", borderRadius: 3, transition: "width 0.8s ease" }} />
                          </div>
                        </div>
                      ))}
                      <p style={{ fontSize: "0.72rem", color: T.muted, lineHeight: 1.5, margin: "8px 0 0" }}><span style={{ color: v.badgeColor, fontWeight: 700 }}>AI: </span>{v.reasoning}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Timeline */}
        {timelineStep >= 0 && (
          <div style={{ ...S.surface, padding: "1.5rem", marginBottom: "1.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.2rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>Procurement Timeline</h3>
              {procState === "running" && <span style={S.tag}>RUNNING</span>}
              {procState === "done" && payState === "done" && <span style={S.badge("#22c55e")}>COMPLETE</span>}
            </div>
            <TimelineComp step={timelineStep} times={timelineTimes} T={T} />
          </div>
        )}

        {/* Stream + Multi-Agent */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "1.2rem", marginBottom: "1.2rem" }}>
          <div style={{ ...S.surface, padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>Live Vendor Stream</h3>
                <span style={S.tag}><span style={{ width: 6, height: 6, borderRadius: "50%", background: T.accent, animation: "pulse 1.2s infinite" }} />LIVE</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflowY: "auto" }}>
              {streamEvents.map((ev, i) => (
                <div key={`${ev.msg}-${i}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, background: i === 0 ? "#0f1a0f" : T.bg, border: `1px solid ${i === 0 ? "#22c55e22" : T.border}`, fontSize: "0.72rem", animation: i === 0 ? "fadeSlideIn 0.4s ease" : "none" }}>
                  <span style={{ color: T.muted, fontWeight: 700, flexShrink: 0, width: 80 }}>{ev.vendor}</span>
                  <span style={{ color: i === 0 ? T.text : T.muted, flex: 1 }}>{ev.msg}</span>
                  <span style={S.badge(ev.tagColor)}>{ev.tag}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...S.surface, padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ margin: "0 0 3px", fontSize: "1rem", fontWeight: 700 }}>Multi-Agent Collaboration</h3>
                <p style={{ margin: 0, color: T.muted, fontSize: "0.72rem" }}>Specialized agents working in parallel</p>
              </div>
              {agentPhase === "running" && <span style={S.badge("#3b82f6")}>ACTIVE</span>}
              {agentPhase === "done" && <span style={S.badge("#22c55e")}>COMPLETE</span>}
              {agentPhase === "idle" && <span style={S.badge(T.muted)}>IDLE</span>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {MULTI_AGENTS.map((agent) => {
                const status = agentStatuses[agent.name];
                const ti = agentTaskIdx[agent.name] ?? -1;
                const done = agentDone[agent.name];
                return (
                  <div key={agent.name} style={{ background: T.bg, border: `1px solid ${done ? agent.color + "55" : status === "running" ? agent.color + "33" : T.border}`, borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <div>
                        <div style={{ fontSize: "0.82rem", fontWeight: 700, color: done ? agent.color : T.text }}>{agent.name}</div>
                        <div style={{ fontSize: "0.68rem", color: T.muted }}>{agent.role}</div>
                      </div>
                      {done ? <span style={S.badge(agent.color)}>DONE</span> : status === "running" ? <span style={S.badge(agent.color)}>ACTIVE</span> : <span style={S.badge(T.muted)}>IDLE</span>}
                    </div>
                    {agent.tasks.map((task, tIdx) => {
                      const isActiveTsk = status === "running" && tIdx === ti;
                      const isComp = done || (status === "running" && tIdx < ti);
                      return (
                        <div key={tIdx} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.68rem", color: isComp ? T.muted : isActiveTsk ? T.text : "#3f3f46", marginBottom: 3 }}>
                          {isActiveTsk
                            ? <span style={{ display: "inline-block", width: 7, height: 7, border: `2px solid ${agent.color}`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite", flexShrink: 0 }} />
                            : isComp
                              ? <span style={{ color: agent.color, flexShrink: 0 }}>✓</span>
                              : <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", border: "1px solid #3f3f46", flexShrink: 0 }} />}
                          {task}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Analytics */}
        <div style={{ ...S.surface, padding: "1.5rem", marginBottom: "1.2rem" }}>
          <h3 style={{ margin: "0 0 1.2rem", fontSize: "1rem", fontWeight: 700 }}>AI Analytics Dashboard</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1.2rem" }}>
            <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: 12, padding: "1rem" }}>
              <p style={{ margin: "0 0 1rem", fontSize: "0.78rem", color: T.muted, fontWeight: 700 }}>Monthly Spend</p>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 80 }}>
                {[18, 22, 20, 25, 23, 28, 24.5].map((v, i) => (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                    <div style={{ width: "100%", background: i === 6 ? T.accent : "#3b82f6", borderRadius: "2px 2px 0 0", height: `${(v / 28) * 70}px` }} />
                    <span style={{ fontSize: "0.55rem", color: T.muted }}>{["N", "D", "J", "F", "M", "A", "M"][i]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: 12, padding: "1rem" }}>
              <p style={{ margin: "0 0 1rem", fontSize: "0.78rem", color: T.muted, fontWeight: 700 }}>Vendor AI Scores</p>
              {[{ name: "Lambda Labs", score: 94, color: "#22c55e" }, { name: "AWS", score: 87, color: "#f59e0b" }, { name: "CoreWeave", score: 81, color: "#3b82f6" }, { name: "Paperspace", score: 76, color: "#a855f7" }, { name: "Vast.ai", score: 71, color: "#ef4444" }].map((v) => (
                <div key={v.name} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 7 }}>
                  <span style={{ fontSize: "0.68rem", color: T.muted, width: 68, flexShrink: 0 }}>{v.name}</span>
                  <div style={{ flex: 1, background: T.border, borderRadius: 3, height: 5 }}>
                    <div style={{ background: v.color, width: analyticsOn ? `${v.score}%` : "0%", height: "100%", borderRadius: 3, transition: "width 1.2s ease" }} />
                  </div>
                  <span style={{ fontSize: "0.68rem", color: v.color, width: 22, textAlign: "right" }}>{v.score}</span>
                </div>
              ))}
            </div>
            <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: 12, padding: "1rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
              <p style={{ margin: "0 0 1rem", fontSize: "0.78rem", color: T.muted, fontWeight: 700, alignSelf: "flex-start" }}>AI Optimization</p>
              <svg viewBox="0 0 80 80" width={78} height={78}>
                <circle cx="40" cy="40" r="30" fill="none" stroke={T.border} strokeWidth="10" />
                <circle cx="40" cy="40" r="30" fill="none" stroke={T.accent} strokeWidth="10"
                  strokeDasharray={`${analyticsOn ? 2 * Math.PI * 30 * 0.94 : 0} ${2 * Math.PI * 30}`}
                  strokeLinecap="round" transform="rotate(-90 40 40)" style={{ transition: "stroke-dasharray 1.5s ease" }} />
                <text x="40" y="40" textAnchor="middle" dy="0.35em" fill={T.accent} fontSize="12" fontWeight="bold">94%</text>
              </svg>
              <div style={{ width: "100%", marginTop: 8 }}>
                {[{ label: "Cost Efficiency", val: "96%", color: T.accent }, { label: "Speed Score", val: "91%", color: "#3b82f6" }, { label: "Risk Index", val: "Low", color: "#f59e0b" }].map((m) => (
                  <div key={m.label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", marginBottom: 3 }}>
                    <span style={{ color: T.muted }}>{m.label}</span>
                    <span style={{ color: m.color }}>{m.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Modal */}
      {showVendorModal && (
        <Modal onClose={() => setShowVendorModal(false)} T={T} width={520}>
          <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <div style={{ display: "inline-block", background: "#22c55e22", border: "2px solid #22c55e", borderRadius: "50%", width: 56, height: 56, lineHeight: "56px", fontSize: "1.4rem", marginBottom: 12 }}>🏆</div>
            <h3 style={{ margin: "0 0 4px", fontSize: "1.1rem", fontWeight: 800 }}>Vendor Selected by AI</h3>
            <p style={{ color: T.muted, fontSize: "0.8rem", margin: 0 }}>Based on price, reliability, and delivery speed</p>
          </div>
          <div style={{ background: "#0f2a0f", border: "1px solid #22c55e44", borderRadius: 12, padding: "1.2rem", marginBottom: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: "1.1rem", fontWeight: 800 }}>Lambda Labs</div>
                <div style={{ color: T.muted, fontSize: "0.78rem" }}>$2.40/hr · 10× NVIDIA A100</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "#22c55e" }}>94</div>
                <div style={{ fontSize: "0.62rem", color: T.muted }}>AI Score</div>
              </div>
            </div>
            {VENDORS[0].bars.map((bar) => (
              <div key={bar.label} style={{ marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: T.muted, marginBottom: 2 }}><span>{bar.label}</span><span>{bar.value}</span></div>
                <div style={{ background: T.border, borderRadius: 3, height: 5 }}>
                  <div style={{ background: "#22c55e", width: `${bar.value}%`, height: "100%", borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setShowVendorModal(false)} style={{ ...S.ghostBtn, flex: 1 }}>Dismiss</button>
            <button onClick={() => { setShowVendorModal(false); setShowPayModal(true); }} style={{ ...S.btn("#3b82f6", "#fff"), flex: 2 }}>Proceed to Payment →</button>
          </div>
        </Modal>
      )}

      {/* Pay Modal */}
      {showPayModal && (
        <Modal onClose={() => { if (payState !== "running") setShowPayModal(false); }} T={T} width={480}>
          <h3 style={{ margin: "0 0 1.2rem", fontSize: "1.1rem", fontWeight: 800 }}>Execute USDC Payment</h3>
          <div style={{ background: "#0a1628", border: "1px solid #3b82f633", borderRadius: 12, padding: "1rem", marginBottom: "1.2rem" }}>
            {[["Vendor", "Lambda Labs"], ["Amount", "$42.50 USDC"], ["Network", "Arc Network Testnet"], ["From", wallet.connected ? shortAddr(wallet.address) : "Not connected"]].map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: 6 }}>
                <span style={{ color: T.muted }}>{l}</span>
                <span style={{ fontWeight: 700, color: l === "Amount" ? "#22c55e" : l === "Network" ? "#6366f1" : T.text }}>{v}</span>
              </div>
            ))}
          </div>
          {payState !== "running" ? (
            <div>
              {!wallet.connected && <p style={{ color: "#ef4444", fontSize: "0.78rem", marginBottom: 10 }}>Please connect your wallet first.</p>}
              <button onClick={runPayment} disabled={!wallet.connected} style={{ ...S.btn(wallet.connected ? "#3b82f6" : T.border, "#fff"), width: "100%", cursor: wallet.connected ? "pointer" : "not-allowed" }}>
                Confirm Payment
              </button>
            </div>
          ) : (
            <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: 10, padding: "1rem" }}>
              {["Building transaction calldata...", "Broadcasting to Arc Network Testnet...", "AI optimizing gas fees...", "Awaiting block confirmation..."].map((label, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, color: i < payStep ? "#22c55e" : i === payStep ? T.text : "#3f3f46", fontSize: "0.78rem" }}>
                  {i < payStep ? <span style={{ color: "#22c55e" }}>✓</span>
                    : i === payStep ? <span style={{ display: "inline-block", width: 8, height: 8, border: "2px solid #22c55e", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                    : <span style={{ color: "#3f3f46" }}>○</span>}
                  {label}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* Retry Modal */}
      {showRetryModal && (
        <Modal onClose={() => setShowRetryModal(false)} T={T} width={420}>
          <div style={{ textAlign: "center", marginBottom: "1.2rem" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 10 }}>⚠️</div>
            <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 800, color: "#ef4444" }}>Payment Failed</h3>
            <p style={{ color: T.muted, fontSize: "0.82rem", margin: 0 }}>{payError || "Transaction was not completed."}</p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setShowRetryModal(false)} style={{ ...S.ghostBtn, flex: 1 }}>Cancel</button>
            <button onClick={() => { setShowRetryModal(false); setPayState("idle"); setPayStep(-1); setShowPayModal(true); }} style={{ ...S.btn("#ef4444", "#fff"), flex: 1 }}>Retry Payment</button>
          </div>
        </Modal>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <Modal onClose={() => setShowSuccessModal(false)} T={T} width={480}>
          <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <div style={{ position: "relative", width: 80, height: 80, margin: "0 auto 1rem" }}>
              <svg viewBox="0 0 80 80" width="80" height="80" style={{ position: "absolute", inset: 0 }}>
                <circle cx="40" cy="40" r="36" fill="none" stroke="#22c55e33" strokeWidth="3" />
                <circle cx="40" cy="40" r="36" fill="none" stroke="#22c55e" strokeWidth="3" strokeDasharray="226" strokeDashoffset="0" strokeLinecap="round" transform="rotate(-90 40 40)" style={{ animation: "drawRing 0.7s ease forwards" }} />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", animation: "checkPop 0.4s 0.5s cubic-bezier(0.34,1.56,0.64,1) both" }}>✓</div>
            </div>
            <div style={{ fontSize: "0.72rem", letterSpacing: "0.12em", color: "#22c55e", fontWeight: 700, marginBottom: 6 }}>PROCUREMENT COMPLETED</div>
            <div style={{ fontSize: "2rem", fontWeight: 900, color: T.text }}>$42.50 USDC</div>
            <div style={{ color: T.muted, fontSize: "0.78rem" }}>Settled on Arc Network Testnet</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: "1.2rem" }}>
            {([["AI Savings", "$3,240", "#22c55e"], ["Network", "Arc Network Testnet", "#6366f1"], ["Vendor", "Lambda Labs", "#f59e0b"], ["Cycle Time", "38 seconds", "#3b82f6"]] as [string, string, string][]).map(([l, v, c]) => (
              <div key={l} style={{ background: T.bg, border: `1px solid ${c}33`, borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: "0.65rem", color: T.muted, marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: "0.88rem", fontWeight: 800, color: c }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => { setShowSuccessModal(false); setShowTxModal(true); }} style={{ ...S.ghostBtn, flex: 1 }}>View TX</button>
            <button onClick={() => setShowSuccessModal(false)} style={{ ...S.btn(), flex: 1 }}>Done</button>
          </div>
        </Modal>
      )}

      {/* TX Modal */}
      {showTxModal && (
        <Modal onClose={() => setShowTxModal(false)} T={T} width={500}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.2rem" }}>
            <div>
              <h3 style={{ margin: "0 0 4px", fontSize: "1.1rem" }}>Transaction Explorer</h3>
              <span style={S.badge("#22c55e")}>CONFIRMED</span>
            </div>
          </div>
          <div style={{ fontSize: "2rem", fontWeight: 800, color: "#22c55e", marginBottom: "1.2rem" }}>$42.50 USDC</div>
          {([["TX Hash", txHash ? shortAddr(txHash) : "N/A"], ["Block", blockNum ? `#${blockNum.toLocaleString()}` : "–"], ["Network", "Arc Network Testnet"], ["From", wallet.address ? shortAddr(wallet.address) : "–"], ["To", "Lambda Labs"], ["Status", "Confirmed"]] as [string, string][]).map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: `1px solid ${T.border}`, fontSize: "0.8rem" }}>
              <span style={{ color: T.muted }}>{l}</span>
              <span style={{ color: T.text }}>{v}</span>
            </div>
          ))}
          <div style={{ marginTop: "1rem", background: T.bg, border: "1px solid #3b82f633", borderRadius: 10, padding: "10px 12px" }}>
            <p style={{ margin: "0 0 4px", fontSize: "0.78rem", fontWeight: 700, color: "#3b82f6" }}>AI Gas Optimization</p>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.73rem" }}>
              <span style={{ color: T.muted }}>Gas: 0.000042 ARC (4.2 Gwei)</span>
              <span style={{ color: "#22c55e" }}>Saved $2.18</span>
            </div>
          </div>
          <button
            onClick={() => window.open(`https://testnet.arcscan.app/tx/${txHash}`, "_blank")}
            style={{ ...S.btn("#1d4ed8", "#fff"), width: "100%", marginTop: "1rem" }}
          >
            View on Arc Explorer ↗
          </button>
        </Modal>
      )}

      <Footer T={T} S={S} />
    </div>
  );
}