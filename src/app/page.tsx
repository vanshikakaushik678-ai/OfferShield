
"use client";

import {
  useState,
  useEffect,
  type FormEvent,
  type CSSProperties,
} from "react";

import { signOut } from "next-auth/react";
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  History,
  FileWarning,
  Settings,
  Bell,
  Search,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Zap,
  LockKeyhole,
  Globe2,
  FileText,
  LoaderCircle,
  Plus,
  Activity,
  Menu,
  X,
  ScanLine,
  LogOut,
  Upload,
  ClipboardList,
  Mail,
  Phone,
  ListChecks,
} from "lucide-react";
type LoggedInUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: string;
};
type Indicator = {
  id: string;
  title: string;
  explanation: string;
  severity: string;
  evidence?: string | null;
};

type ExtractedDetails = {
  emails: string[];
  phones: string[];
  salaryMentions: string[];
  channels: string[];
};

type Analysis = {
  id: string;
  companyName?: string | null;
  roleTitle?: string | null;
  sourceType?: string;
  fileName?: string | null;
  riskScore: number;
  riskLevel: string;
  confidence: number;
  verdict?: string | null;
  summary: string;
  actions?: string[];
  checksPassed?: string[];
  extracted?: ExtractedDetails | null;
  indicators: Indicator[];
  createdAt: string;
};
type HistoryRecord = {
  id: string;
  companyName: string | null;
  roleTitle: string | null;
  riskScore: number;
  riskLevel: string;
  summary: string | null;
  status: string;
  createdAt: string;
  sourceType?: string;
  fileName?: string | null;
  verdict?: string | null;
  _count: {
    indicators: number;
  };
};

const sampleOffer =
  "Congratulations! You are selected for a remote internship. Pay a registration fee of Rs 999 immediately to confirm your guaranteed selection. Contact only on WhatsApp.";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "New analysis", icon: ScanSearch },
];

function RiskRing({ score, level }: { score: number; level: string }) {
  const color =
    level === "CRITICAL" || level === "HIGH"
      ? "#fb7185"
      : level === "MEDIUM"
        ? "#fbbf24"
        : "#34d399";

  return (
    <div
      className="risk-ring"
      style={
        {
          "--score": `${score}%`,
          "--ring-color": color,
        } as CSSProperties
      }
    >
      <div className="risk-ring-inner">
        <span className="risk-number">{score}</span>
        <span className="risk-out-of">/ 100</span>
        <span className="risk-caption">RISK SCORE</span>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const normalized = severity.toUpperCase();
  return (
    <span className={`severity-badge severity-${normalized.toLowerCase()}`}>
      {normalized}
    </span>
  );
}

export default function Home() {

  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
const [notificationsRead, setNotificationsRead] = useState(false);

const notifications = [
  {
    id: 1,
    title: "Protection engine active",
    message: "Your offer screening system is ready.",
    time: "System update",
  },
  {
    id: 2,
    title: "Stay alert",
    message: "Never pay registration fees for a job or internship.",
    time: "Safety reminder",
  },
  {
    id: 3,
    title: "Verify before you trust",
    message: "Always verify recruiters through official company channels.",
    time: "Safety reminder",
  },
];

const unreadCount = notificationsRead ? 0 : notifications.length;
  useEffect(() => {
  function handleOutsideClick(event: PointerEvent) {
    const target = event.target;

    if (
      target instanceof Element &&
      !target.closest(".profile-dropdown") &&
      !target.closest(".top-avatar")
    ) {
      setProfileOpen(false);
    }
    if (
  target instanceof Element &&
  !target.closest(".notification-wrapper")
) {
  setNotificationsOpen(false);
}
  }

  document.addEventListener("pointerdown", handleOutsideClick);

  return () => {
    document.removeEventListener("pointerdown", handleOutsideClick);
  };
}, []);
    const [user, setUser] = useState<LoggedInUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/session");
        const session = await response.json();

        if (session?.user?.id) {
          setUser({
            id: session.user.id,
            name: session.user.name ?? null,
            email: session.user.email ?? null,
            image: session.user.image ?? null,
            role: session.user.role ?? "USER",
          });
        }
      } catch (error) {
        console.error("Unable to load user session:", error);
      } finally {
        setUserLoading(false);
      }
    }

    loadUser();
  }, []);

  const displayName = user?.name || user?.email || "User";

  const userInitials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const [offerText, setOfferText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [inputMode, setInputMode] = useState<"paste" | "upload">("paste");
  const [offerFile, setOfferFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeNav, setActiveNav] = useState("Overview");
  const [totalScans, setTotalScans] = useState(0);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyRisk, setHistoryRisk] = useState("ALL");
  const [historyTotal, setHistoryTotal] = useState(0);

  useEffect(() => {
    fetchHistory("", "ALL");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setAnalysis(null);

    if (!offerFile && offerText.trim().length < 20) {
      setError("Paste the offer message or upload an offer letter to continue.");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("text", offerText);
      if (companyName.trim()) formData.append("companyName", companyName.trim());
      if (roleTitle.trim()) formData.append("roleTitle", roleTitle.trim());
      if (offerFile) formData.append("file", offerFile);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Analysis could not be completed.");
      }

      setAnalysis(data.analysis);
      setTotalScans((count) => count + 1);
      fetchHistory();
      document.getElementById("results")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    setOfferFile(file);
    setError("");
  }

  function loadSample() {
    setInputMode("paste");
    setOfferFile(null);
    setOfferText(sampleOffer);
    setCompanyName("Test Technologies");
    setRoleTitle("Software Developer Intern");
    setError("");
  }
  async function fetchHistory(
  search = historySearch,
  risk = historyRisk
) {
  setHistoryLoading(true);
  setHistoryError("");

  try {
    const params = new URLSearchParams();

    if (search.trim()) {
      params.set("q", search.trim());
    }

    if (risk !== "ALL") {
      params.set("riskLevel", risk);
    }

    const response = await fetch(`/api/history?${params.toString()}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load history.");
    }

    setHistory(data.analyses);
    setHistoryTotal(data.pagination.total);
  } catch (err) {
    setHistoryError(
      err instanceof Error ? err.message : "Something went wrong."
    );
  } finally {
    setHistoryLoading(false);
  }
}

async function handleOpenHistory(id: string) {
  try {
    setHistoryError("");

    const response = await fetch(
      `/api/history/${encodeURIComponent(id)}`
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "Unable to open this analysis."
      );
    }

    setAnalysis(data.analysis as Analysis);

    document.getElementById("results")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (err) {
    setHistoryError(
      err instanceof Error
        ? err.message
        : "Unable to open analysis."
    );
  }
}


  function scrollToAnalyzer() {
    document.getElementById("analyzer")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setActiveNav("New analysis");
    setMobileMenu(false);
  }

  const riskColor =
    analysis?.riskLevel === "CRITICAL" || analysis?.riskLevel === "HIGH"
      ? "rose"
      : analysis?.riskLevel === "MEDIUM"
        ? "amber"
        : "emerald";

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={23} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-name">
              Offer<span>Shield</span>
            </div>
            <div className="brand-subtitle">AI OPPORTUNITY PROTECTION</div>
          </div>
          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                className={`nav-link ${activeNav === item.label ? "nav-active" : ""}`}
                onClick={() => {
                  setActiveNav(item.label);
                  if (item.label === "New analysis") scrollToAnalyzer();
                  else window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.label === "New analysis" && (
                  <ArrowUpRight className="nav-arrow" size={15} />
                )}
              </button>
            );
          })}
        </nav>

        
<div className="workspace-label tools-label">PROTECTION TOOLS</div>

<div className="side-navigation">
  <button
    className={`nav-link ${
      activeNav === "Analysis history" ? "nav-active" : ""
    }`}
    onClick={() => {
      setActiveNav("Analysis history");
      fetchHistory("", "ALL");
      document.getElementById("history")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      setMobileMenu(false);
    }}
  >
    <History size={18} />
    <span>Analysis history</span>
  </button>

  <button
    className="nav-link"
    onClick={() => {
      window.location.href = "/reports";
    }}
  >
    <FileWarning size={18} />
    <span>Community reports</span>
    <ArrowUpRight className="nav-arrow" size={15} />
  </button>

  <button
    className="nav-link"
    onClick={() => {
      window.location.href = "/settings";
    }}
  >
    <Settings size={18} />
    <span>Settings</span>
    <ArrowUpRight className="nav-arrow" size={15} />
  </button>
</div>


        <div className="sidebar-bottom">
          <div className="protection-card">
            <div className="protection-icon">
              <LockKeyhole size={17} />
            </div>
            <div className="protection-title">Stay one step ahead.</div>
            <p>Verify opportunities before you trust them.</p>
            <div className="protection-status">
              <span className="status-dot" />
              Protection engine active
            </div>
          </div>
          <div className="sidebar-footer">
            <div className="footer-avatar">
  {userInitials || "U"}
</div>

<div>
  <div className="footer-name">
    {userLoading ? "Loading..." : displayName}
  </div>

  <div className="footer-plan">
    {user?.email || "Authenticated user"}
  </div>

  {user?.id && (
    <div className="footer-plan" title={user.id}>
      ID: {user.id.slice(0, 12)}
    </div>
  )}
</div>
            <button
  type="button"
  className="footer-settings"
  aria-label="Open settings"
  onClick={() => {
    window.location.href = "/settings";
  }}
>
  <Settings size={17} />

</button>
<button
  type="button"
  className="footer-settings"
  aria-label="Sign out"
  title="Sign out"
  onClick={() => signOut({ callbackUrl: "/login" })}
>
  <LogOut size={17} />
</button>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="mobile-backdrop"
          onClick={() => setMobileMenu(false)}
          aria-label="Close menu"
        />
      )}

      <section className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <div className="breadcrumb">
              Workspace <span>/</span> <strong>Overview</strong>
            </div>
          </div>
          <div className="topbar-right">
            <div className="system-status">
              <span className="status-dot" />
              System operational
            </div>
            <div className="notification-wrapper">
  <button
    type="button"
    className="icon-button"
    aria-label="Notifications"
    aria-expanded={notificationsOpen}
    onClick={() => {
      setNotificationsOpen((prev) => !prev);
      setProfileOpen(false);
    }}
  >
    <Bell size={19} />
    {unreadCount > 0 && (
      <span className="notification-dot" />
    )}
  </button>

  {notificationsOpen && (
    <div className="notification-dropdown">
      <div className="notification-header">
        <div>
          <strong>Notifications</strong>
          <span>{unreadCount} unread</span>
        </div>

        <button
          type="button"
          onClick={() => setNotificationsRead(true)}
          disabled={unreadCount === 0}
        >
          Mark all as read
        </button>
      </div>

      <div className="notification-list">
        {notifications.map((notification) => (
          <div className="notification-item" key={notification.id}>
            <span
              className={`notification-indicator ${
                notificationsRead ? "is-read" : ""
              }`}
            />

            <div>
              <strong>{notification.title}</strong>
              <p>{notification.message}</p>
              <small>{notification.time}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  )}
</div>
            <button
  type="button"
  className="top-avatar"
  title="View your account"
  aria-expanded={profileOpen}
  onClick={() => setProfileOpen((prev) => !prev)}
>
  {userInitials || "U"}
</button>
{profileOpen && (
  <div className="profile-dropdown">
    <div className="profile-dropdown-header">
      <div className="profile-dropdown-avatar">
        {userInitials || "U"}
      </div>
      <div>
        <strong>{user?.name || "User"}</strong>
        <p>{user?.email}</p>
      </div>
    </div>

    <div className="profile-dropdown-details">
      <span>ACCOUNT ID</span>
      <p>{user?.id || "Loading..."}</p>

      <span>ACCOUNT ROLE</span>
      <p>{user?.role || "USER"}</p>
    </div>

    <button
      type="button"
      className="profile-logout"
      onClick={() => signOut({ callbackUrl: "/login" })}
    >
      <LogOut size={16} />
      Sign Out
    </button>
  </div>
)}
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} /> YOUR DIGITAL SAFETY COMPANION
              </div>
              <h1>
                Opportunities, <span>without the risk.</span>
              </h1>
              <p className="welcome-description">
                Paste a recruiter message or upload an offer letter. OfferShield
                screens it for fees, urgency, fake HR patterns, and other scam
                signs before you reply.
              </p>
            </div>
            <button className="primary-button welcome-button" onClick={scrollToAnalyzer}>
              <Plus size={17} /> New analysis
            </button>
          </section>

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-icon purple-icon"><ScanLine size={19} /></span>
                <span className="stat-label">YOUR SCANS</span>
              </div>
              <div className="stat-value">{historyTotal || totalScans}</div>
              <div className="stat-foot">Saved analyses on your account</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-icon cyan-icon"><ShieldAlert size={19} /></span>
                <span className="stat-label">FLAGS DETECTED</span>
              </div>
              <div className="stat-value">{analysis?.indicators.length ?? "—"}</div>
              <div className="stat-foot">In your latest analysis</div>
            </div>
            <div className="stat-card">
              <div className="stat-top">
                <span className="stat-icon green-icon"><Activity size={19} /></span>
                <span className="stat-label">ENGINE STATUS</span>
              </div>
              <div className="stat-value stat-active">Active</div>
              <div className="stat-foot">Offer letter and message screening</div>
            </div>
          </section>

          <section className="analyzer-layout" id="analyzer">
            <div className="analyzer-card">
              <div className="section-heading">
                <div>
                  <div className="section-kicker">START A CHECK</div>
                  <h2>Analyze an opportunity</h2>
                  <p>
                    Send the WhatsApp/email message or the offer letter PDF. We
                    extract the text and flag risky patterns.
                  </p>
                </div>
                <div className="heading-icon"><ScanSearch size={21} /></div>
              </div>

              <form onSubmit={handleAnalyze}>
                <div className="form-grid">
                  <label className="field-label">
                    Company name <span>OPTIONAL</span>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Technologies"
                      maxLength={150}
                    />
                  </label>
                  <label className="field-label">
                    Role / position <span>OPTIONAL</span>
                    <input
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      placeholder="e.g. Frontend Developer Intern"
                      maxLength={150}
                    />
                  </label>
                </div>

                <div className="input-mode-tabs" role="tablist">
                  <button
                    type="button"
                    className={`mode-tab ${inputMode === "paste" ? "mode-tab-active" : ""}`}
                    onClick={() => setInputMode("paste")}
                  >
                    <ClipboardList size={15} /> Paste message
                  </button>
                  <button
                    type="button"
                    className={`mode-tab ${inputMode === "upload" ? "mode-tab-active" : ""}`}
                    onClick={() => setInputMode("upload")}
                  >
                    <Upload size={15} /> Upload offer letter
                  </button>
                </div>

                {inputMode === "paste" ? (
                  <>
                    <label className="field-label offer-label">
                      OFFER MESSAGE <span>WHATSAPP, EMAIL, SMS, OR JOB POST</span>
                    </label>
                    <div className="textarea-wrap">
                      <textarea
                        value={offerText}
                        onChange={(e) => setOfferText(e.target.value)}
                        placeholder="Paste the recruiter message, internship offer, or email here..."
                        maxLength={20000}
                      />
                      <div className="textarea-footer">
                        <span><LockKeyhole size={13} /> Saved only to your analysis history.</span>
                        <span>{offerText.length.toLocaleString("en-IN")} / 20,000</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="field-label offer-label">
                      OFFER LETTER FILE <span>PDF, DOCX, OR TXT · MAX 5 MB</span>
                    </label>
                    <label
                      className={`dropzone ${dragActive ? "dropzone-active" : ""}`}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(event) => {
                        event.preventDefault();
                        setDragActive(false);
                        handleFile(event.dataTransfer.files[0]);
                      }}
                    >
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        hidden
                        onChange={(event) => handleFile(event.target.files?.[0])}
                      />
                      <Upload size={22} />
                      <strong>
                        {offerFile
                          ? offerFile.name
                          : "Drop the offer letter here, or click to browse"}
                      </strong>
                      <p>
                        Scanned photos are not supported yet. Use a text-based PDF
                        or Word file, or paste the message instead.
                      </p>
                    </label>
                    {offerFile && (
                      <button
                        type="button"
                        className="sample-button"
                        onClick={() => setOfferFile(null)}
                      >
                        Remove file
                      </button>
                    )}
                    <label className="field-label offer-label" style={{ marginTop: 16 }}>
                      EXTRA NOTES <span>OPTIONAL</span>
                    </label>
                    <div className="textarea-wrap">
                      <textarea
                        value={offerText}
                        onChange={(e) => setOfferText(e.target.value)}
                        placeholder="Add the WhatsApp or email conversation if it is not in the file..."
                        maxLength={20000}
                      />
                    </div>
                  </>
                )}

                {error && (
                  <div className="error-message">
                    <AlertTriangle size={16} /> {error}
                  </div>
                )}

                <div className="form-actions">
                  <button type="button" className="sample-button" onClick={loadSample}>
                    <FileText size={15} /> Try sample offer
                  </button>
                  <button type="submit" className="primary-button analyze-button" disabled={loading}>
                    {loading ? (
                      <>
                        <LoaderCircle size={17} className="spin" /> Analyzing...
                      </>
                    ) : (
                      <>
                        Analyze offer <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </div>
              </form>
              <div className="privacy-note">
                <ShieldCheck size={15} />
                Preliminary screening only. Always independently verify an employer.
              </div>
            </div>

            <aside className="side-info">
              <div className="trust-card">
                <div className="trust-glow" />
                <div className="trust-icon"><ShieldCheck size={25} /></div>
                <div className="trust-kicker">YOUR SAFETY MATTERS</div>
                <h3>Think before you trust.</h3>
                <p>
                  Fraudulent recruitment can look convincing. Check the
                  warning signs before sharing money or personal information.
                </p>
                <div className="trust-divider" />
                <div className="trust-feature">
                  <CheckCircle2 size={16} /> Transparent warning indicators
                </div>
                <div className="trust-feature">
                  <CheckCircle2 size={16} /> Evidence-based screening rules
                </div>
                <div className="trust-feature">
                  <CheckCircle2 size={16} /> No paid API required for basic checks
                </div>
              </div>

              <div className="quick-tips-card">
                <div className="quick-title">
                  <Zap size={16} /> QUICK SAFETY CHECK
                </div>
                <div className="tip-row">
                  <span className="tip-number">01</span>
                  <span>Never pay to secure a job or internship.</span>
                </div>
                <div className="tip-row">
                  <span className="tip-number">02</span>
                  <span>Never share OTPs, PINs, or banking passwords.</span>
                </div>
                <div className="tip-row">
                  <span className="tip-number">03</span>
                  <span>Verify recruiters through official company channels.</span>
                </div>
              </div>
            </aside>
          </section>

          {analysis && (
            <section className="results-section" id="results">
              <div className="results-heading">
                <div>
                  <div className="section-kicker">SCREENING COMPLETE</div>
                  <h2>Analysis results</h2>
                  <p>
                    {analysis.companyName || "Unknown company"}
                    {analysis.roleTitle ? ` · ${analysis.roleTitle}` : ""}
                    {analysis.fileName ? ` · ${analysis.fileName}` : ""}
                  </p>
                </div>
                <span className="result-id">ID · {analysis.id.slice(0, 12)}</span>
              </div>

              <div className={`verdict-banner risk-${riskColor}`}>
                <ShieldAlert size={18} />
                <div>
                  <strong>{analysis.verdict || analysis.summary}</strong>
                  <p>
                    Confidence {analysis.confidence}% · {analysis.riskLevel} risk
                  </p>
                </div>
              </div>

              <div className="result-overview">
                <div className="score-panel">
                  <RiskRing score={analysis.riskScore} level={analysis.riskLevel} />
                  <div className={`risk-level risk-${riskColor}`}>
                    {analysis.riskLevel} RISK
                  </div>
                  <p className="score-explainer">
                    Automated preliminary risk score
                  </p>
                </div>
                <div className="result-summary">
                  <div className="summary-label">ASSESSMENT SUMMARY</div>
                  <h3>
                    {analysis.riskLevel === "CRITICAL" || analysis.riskLevel === "HIGH"
                      ? "Proceed with extreme caution."
                      : analysis.riskLevel === "MEDIUM"
                        ? "Verify before proceeding."
                        : "No major warning signals detected."}
                  </h3>
                  <p>{analysis.summary}</p>
                  <div className="summary-meta">
                    <span><Activity size={14} /> {analysis.indicators.length} indicators found</span>
                    <span><CheckCircle2 size={14} /> Analysis saved</span>
                  </div>
                </div>
              </div>

              {(analysis.extracted?.emails.length ||
                analysis.extracted?.phones.length ||
                analysis.extracted?.channels.length ||
                analysis.extracted?.salaryMentions.length) ? (
                <div className="extracted-grid">
                  {!!analysis.extracted?.emails.length && (
                    <div className="extracted-card">
                      <Mail size={15} />
                      <div>
                        <span>Emails found</span>
                        <p>{analysis.extracted.emails.join(", ")}</p>
                      </div>
                    </div>
                  )}
                  {!!analysis.extracted?.phones.length && (
                    <div className="extracted-card">
                      <Phone size={15} />
                      <div>
                        <span>Phone numbers</span>
                        <p>{analysis.extracted.phones.join(", ")}</p>
                      </div>
                    </div>
                  )}
                  {!!analysis.extracted?.channels.length && (
                    <div className="extracted-card">
                      <Globe2 size={15} />
                      <div>
                        <span>Contact channels</span>
                        <p>{analysis.extracted.channels.join(", ")}</p>
                      </div>
                    </div>
                  )}
                  {!!analysis.extracted?.salaryMentions.length && (
                    <div className="extracted-card">
                      <FileText size={15} />
                      <div>
                        <span>Pay mentions</span>
                        <p>{analysis.extracted.salaryMentions.join(" · ")}</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              {!!analysis.actions?.length && (
                <div className="actions-card">
                  <div className="indicators-heading">
                    <div>
                      <h3>What you should do next</h3>
                      <p>Practical steps based on this screening.</p>
                    </div>
                    <ListChecks size={18} />
                  </div>
                  <ol className="actions-list">
                    {analysis.actions.map((action) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ol>
                </div>
              )}

              {!!analysis.checksPassed?.length && (
                <div className="checks-row">
                  {analysis.checksPassed.map((check) => (
                    <span key={check}>
                      <CheckCircle2 size={14} /> {check}
                    </span>
                  ))}
                </div>
              )}

              <div className="indicators-card">
                <div className="indicators-heading">
                  <div>
                    <h3>Detected warning indicators</h3>
                    <p>Review each signal and the matching evidence.</p>
                  </div>
                  <span className="indicator-count">{analysis.indicators.length} FOUND</span>
                </div>

                {analysis.indicators.length === 0 ? (
                  <div className="empty-indicators">
                    <CheckCircle2 size={22} />
                    <div>
                      <strong>No matching warning rules found</strong>
                      <p>This does not prove that the offer is genuine. Verify it independently.</p>
                    </div>
                  </div>
                ) : (
                  <div className="indicator-list">
                    {analysis.indicators.map((item) => (
                      <div className="indicator-row" key={item.id}>
                        <div className="indicator-alert">
                          <AlertTriangle size={17} />
                        </div>
                        <div className="indicator-content">
                          <div className="indicator-title-row">
                            <strong>{item.title}</strong>
                            <SeverityBadge severity={item.severity} />
                          </div>
                          <p>{item.explanation}</p>
                          {item.evidence && (
                            <div className="evidence-text">
                              <span>Matched text</span> “{item.evidence}”
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="disclaimer">
                <ShieldAlert size={17} />
                <p>
                  <strong>Important:</strong> This automated screening is not
                  proof of fraud or authenticity. It only checks for known
                  warning patterns. Independently verify the employer and offer.
                </p>
              </div>
            </section>
          )}

<section className="history-section" id="history">
  <div className="results-heading">
    <div>
      <div className="section-kicker">YOUR ACTIVITY</div>
      <h2>Analysis history</h2>
      <p>Review previously screened opportunities.</p>
    </div>
    <span className="result-id">{historyTotal} RECORDS</span>
  </div>

  <div className="history-toolbar">
    <div className="history-search">
      <Search size={17} />
      <input
        type="text"
        placeholder="Search company or role..."
        value={historySearch}
        onChange={(e) => setHistorySearch(e.target.value)}
      />
    </div>

    <select
      value={historyRisk}
      onChange={(e) => {
        setHistoryRisk(e.target.value);
        fetchHistory(historySearch, e.target.value);
      }}
    >
      <option value="ALL">All risk levels</option>
      <option value="LOW">Low</option>
      <option value="MEDIUM">Medium</option>
      <option value="HIGH">High</option>
      <option value="CRITICAL">Critical</option>
    </select>

    <button
      className="primary-button"
      onClick={() => fetchHistory()}
      disabled={historyLoading}
    >
      <Search size={16} /> Search
    </button>
  </div>

  {historyError && (
    <div className="error-message">
      <AlertTriangle size={16} /> {historyError}
    </div>
  )}

  {historyLoading ? (
    <div className="history-empty">
      <LoaderCircle className="spin" size={24} />
      <p>Loading your analysis history...</p>
    </div>
  ) : history.length === 0 ? (
    <div className="history-empty">
      <History size={28} />
      <h3>No analyses found</h3>
      <p>Your saved opportunity checks will appear here.</p>
    </div>
  ) : (
    <div className="history-grid">
      {history.map((record) => (
        <article className="history-card" key={record.id}>
          <div className="history-card-top">
            <div>
              <h3>{record.companyName || "Unknown company"}</h3>
              <p>{record.roleTitle || "Role not specified"}</p>
            </div>
            <SeverityBadge severity={record.riskLevel} />
          </div>

          <div className="history-card-meta">
            <span>Risk score: <strong>{record.riskScore}/100</strong></span>
            <span>{record._count.indicators} indicators</span>
            <span>{record.sourceType === "FILE" ? "Offer letter" : "Message"}</span>
          </div>

          <p className="history-date">
            {new Date(record.createdAt).toLocaleString("en-IN")}
          </p>

          <p className="history-summary">
            {record.summary || "No summary available."}
          </p>

          <div className="history-record-id">
            ID: {record.id.slice(0, 12)}
          </div>

<button
  className="primary-button"
  onClick={() => handleOpenHistory(record.id)}
>
  <FileWarning size={16} />
  View Analysis
  <ArrowUpRight size={15} />
</button>

        </article>
      ))}
    </div>
  )}
</section>

          <section className="bottom-banner">
            <div className="bottom-banner-icon"><Globe2 size={20} /></div>
            <div>
              <strong>Safer opportunities start with smarter decisions.</strong>
              <p>Stay informed. Stay alert. Stay protected.</p>
            </div>
            <div className="banner-decoration"><ShieldCheck size={50} /></div>
          </section>

          <footer className="page-footer">
            <span>© 2026 OfferShield AI</span>
            <span>Built for safer career opportunities <ShieldCheck size={13} /></span>
            <span>Privacy-first screening</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
