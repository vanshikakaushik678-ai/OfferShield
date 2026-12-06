
"use client";

import { useState } from "react";
import {
  ShieldCheck,
  ArrowLeft,
  Bell,
  LockKeyhole,
  Eye,
  Database,
  Info,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";

export default function SettingsPage() {
  const [notifications, setNotifications] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(true);
  const [showTips, setShowTips] = useState(true);

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div>
          <div className="section-kicker">PREFERENCES</div>
          <h1>Settings</h1>
          <p>Manage your OfferShield workspace preferences.</p>
        </div>

        <Link href="/" className="settings-back">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
      </header>

      <section className="settings-card">
        <div className="settings-card-heading">
          <Bell size={19} />
          <div>
            <h2>Notifications</h2>
            <p>Control your workspace notification preferences.</p>
          </div>
        </div>

        <label className="settings-option">
          <div>
            <strong>Product notifications</strong>
            <p>Enable notification preferences for this workspace.</p>
          </div>
          <input
            type="checkbox"
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
          />
        </label>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <LockKeyhole size={19} />
          <div>
            <h2>Privacy and security</h2>
            <p>Review privacy-related preferences.</p>
          </div>
        </div>

        <label className="settings-option">
          <div>
            <strong>Privacy reminder</strong>
            <p>Show reminders to avoid sharing sensitive personal information.</p>
          </div>
          <input
            type="checkbox"
            checked={privacyMode}
            onChange={(e) => setPrivacyMode(e.target.checked)}
          />
        </label>

        <div className="settings-info">
          <ShieldCheck size={18} />
          OfferShield uses preliminary rule-based screening. Avoid entering
          passwords, OTPs, banking details, or other sensitive information.
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <Eye size={19} />
          <div>
            <h2>Display preferences</h2>
            <p>Customize helpful information in your workspace.</p>
          </div>
        </div>

        <label className="settings-option">
          <div>
            <strong>Safety tips</strong>
            <p>Show safety reminders while using the dashboard.</p>
          </div>
          <input
            type="checkbox"
            checked={showTips}
            onChange={(e) => setShowTips(e.target.checked)}
          />
        </label>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <Database size={19} />
          <div>
            <h2>Application information</h2>
            <p>Details about your current workspace.</p>
          </div>
        </div>

        <div className="settings-detail">
          <span>Application</span>
          <strong>OfferShield AI</strong>
        </div>
        <div className="settings-detail">
          <span>Workspace</span>
          <strong>Guest workspace</strong>
        </div>
        <div className="settings-detail">
          <span>Screening engine</span>
          <strong>Rule-based detection</strong>
        </div>
        <div className="settings-detail">
          <span>Database</span>
          <strong>SQLite</strong>
        </div>
      </section>

      <div className="settings-note">
        <Info size={16} />
        <span>Preferences currently apply to this page session only. Account synchronization is not configured.</span>
      </div>

      <footer className="settings-footer">
        © 2026 OfferShield AI · Built for safer career opportunities
      </footer>
    </main>
  );
}
