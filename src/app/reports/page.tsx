
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ShieldAlert,
  Send,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

type Report = {
  id: string;
  companyName: string | null;
  offerUrl: string | null;
  description: string;
  evidence: string | null;
  riskLevel: string;
  isVerified: boolean;
  createdAt: string;
};

export default function CommunityReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [companyName, setCompanyName] = useState("");
  const [offerUrl, setOfferUrl] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [riskLevel, setRiskLevel] = useState("UNKNOWN");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadReports() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/reports");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load reports.");
      }

      setReports(data.reports);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReports();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName,
          offerUrl,
          description,
          evidence,
          riskLevel,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to submit report.");
      }

      setMessage("Your community report was submitted successfully.");
      setCompanyName("");
      setOfferUrl("");
      setDescription("");
      setEvidence("");
      setRiskLevel("UNKNOWN");

      await loadReports();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit report."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="community-page">
      <header className="community-header">
        <div>
          <div className="section-kicker">COMMUNITY PROTECTION</div>
          <h1>Community Reports</h1>
          <p>
            Share suspicious job and internship opportunities to help
            other candidates stay informed.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => void loadReports()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      <section className="community-form-card">
        <div className="community-card-heading">
          <ShieldAlert size={21} />
          <div>
            <h2>Submit a suspicious offer</h2>
            <p>Share details that may help other job seekers.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="community-form">
          <label>
            Company name
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              maxLength={150}
              placeholder="Enter company name"
            />
          </label>

          <label>
            Offer URL
            <input
              type="url"
              value={offerUrl}
              onChange={(e) => setOfferUrl(e.target.value)}
              placeholder="https://example.com/job"
            />
          </label>

          <label>
            What happened? *
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={20}
              maxLength={5000}
              required
              rows={5}
              placeholder="Describe the job offer, recruitment process or suspicious activity..."
            />
          </label>

          <label>
            Supporting evidence (optional)
            <textarea
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              maxLength={3000}
              rows={3}
              placeholder="Add relevant message excerpts or other evidence. Do not share personal information."
            />
          </label>

          <label>
            Suspected risk level
            <select
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value)}
            >
              <option value="UNKNOWN">Not sure</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </label>

          {error && (
            <div className="community-message error-message">
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          {message && (
            <div className="community-message success-message">
              <CheckCircle2 size={16} />
              {message}
            </div>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={submitting || description.trim().length < 20}
          >
            <Send size={16} />
            {submitting ? "Submitting..." : "Submit community report"}
          </button>
        </form>

        <p className="community-disclaimer">
          Reports are community-submitted and unverified. A submitted
          report is not proof that a company or offer is fraudulent.
        </p>
      </section>

      <section className="community-list-section">
        <div className="community-list-heading">
          <div>
            <div className="section-kicker">SHARED BY THE COMMUNITY</div>
            <h2>Recent reports</h2>
          </div>
          <span>{reports.length} reports</span>
        </div>

        {loading ? (
          <div className="history-empty">Loading community reports...</div>
        ) : reports.length === 0 ? (
          <div className="history-empty">
            <ShieldAlert size={28} />
            <h3>No community reports yet</h3>
            <p>Submitted reports will appear here.</p>
          </div>
        ) : (
          <div className="community-report-grid">
            {reports.map((report) => (
              <article className="community-report-card" key={report.id}>
                <div className="community-report-top">
                  <h3>{report.companyName || "Company not specified"}</h3>
                  <span className={`severity-badge severity-${report.riskLevel.toLowerCase()}`}>
                    {report.riskLevel}
                  </span>
                </div>

                <p>{report.description}</p>

                {report.evidence && (
                  <div className="community-evidence">
                    <strong>Supporting evidence</strong>
                    <p>{report.evidence}</p>
                  </div>
                )}

                {report.offerUrl && (
                  <a
                    href={report.offerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View offer link <ExternalLink size={14} />
                  </a>
                )}

                <div className="community-report-footer">
                  <span>
                    {new Date(report.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  <span>
                    {report.isVerified ? "Verified" : "Unverified submission"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
