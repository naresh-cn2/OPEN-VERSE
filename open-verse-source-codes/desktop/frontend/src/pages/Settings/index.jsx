import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CheckCircle2, Clock, ArrowClockwise, ShieldCheck, Terminal } from "@phosphor-icons/react";
import { checkForOpenVerseUpdate } from "@/utils/openVerseUpdater";

export default function Settings() {
  const { t } = useTranslation();
  const [checking, setChecking] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [remoteVersion, setRemoteVersion] = useState(null);

  const APP_NAME = "OPEN-VERSE";
  const APP_VERSION = "1.0.0";

  useEffect(() => {
    fetchLatestVersion();
  }, []);

  async function fetchLatestVersion() {
    try {
      const res = await fetch("https://openvers.vercel.app/latest.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.version) {
        setRemoteVersion(data.version);
        const rv = data.version.replace(/^v/, "").split(".").map(Number);
        const lv = APP_VERSION.split(".").map(Number);
        let newer = false;
        for (let i = 0; i < Math.max(rv.length, lv.length); i++) {
          if ((rv[i] || 0) > (lv[i] || 0)) { newer = true; break; }
          if ((rv[i] || 0) < (lv[i] || 0)) break;
        }
        setUpdateAvailable(newer);
      }
    } catch {
      // Silent fail when offline
    }
  }

  async function handleCheckUpdate() {
    setChecking(true);
    try {
      await checkForOpenVerseUpdate();
      await fetchLatestVersion();
      toast.success(t("settings.about.update_checked", { defaultValue: "Checked for updates" }));
    } catch {
      toast.error(t("settings.about.update_failed", { defaultValue: "Could not check for updates" }));
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-zinc-950 light:bg-slate-50 flex flex-col">
      <header className="border-b border-white/10 bg-zinc-900/50 backdrop-blur px-6 py-4 flex items-center gap-3 z-10">
        <Terminal size={20} color="#FFF" weight="fill" />
        <h1 className="text-xl font-semibold text-white tracking-tight">{APP_NAME}</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* About Section */}
        <section className="max-w-2xl">
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 flex items-center justify-center shadow-lg">
              <ShieldCheck size={32} color="#0ea5e9" />
            </div>
            <h2 className="text-2xl font-bold text-white">{APP_NAME}</h2>
            <p className="text-zinc-400 text-sm">
              AI agent for desktop. Chat with documents, search the web, and run models locally.
            </p>
            <div className="flex items-center gap-3 text-zinc-500 text-xs font-mono">
              <span>v{APP_VERSION}</span>
              {remoteVersion && (
                <span className={`text-xs px-2 py-0.5 rounded-full border ${updateAvailable ? "border-amber-500 text-amber-400" : "border-zinc-700 text-zinc-500"}`}>
                  {updateAvailable ? `Update available: v{remoteVersion}` : `Up to date (v{remoteVersion})`}
                </span>
              )}
            </div>
          </div>

          <div className="bg-zinc-900/30 border border-white/5 rounded-xl p-6">
            <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-6">{t("settings.about.section_title", { defaultValue: "About" })}</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-zinc-800/50">
                <div className="flex items-center gap-3">
                  <Terminal size={16} color="#zinc-400" />
                  <span className="text-zinc-300 text-sm">{t("settings.about.app_name", { defaultValue: "Application name" })}</span>
                </div>
                <span className="text-sm font-mono text-zinc-100">{APP_NAME}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-zinc-800/50">
                <div className="flex items-center gap-3">
                  <ArrowClockwise size={16} color="#zinc-400" />
                  <span className="text-zinc-300 text-sm">{t("settings.about.version", { defaultValue: "Version" })}</span>
                </div>
                <span className="text-sm font-mono text-zinc-100">v{APP_VERSION}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-zinc-800/50">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={16} color="#zinc-400" />
                  <span className="text-zinc-300 text-sm">{t("settings.about.build", { defaultValue: "Build" })}</span>
                </div>
                <span className="text-sm font-mono text-zinc-100">1</span>
              </div>
            </div>
          </div>

          {/* Update Section */}
          <div className="bg-zinc-900/30 border border-white/5 rounded-xl p-6 mt-6">
            <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider mb-6">{t("settings.about.updates", { defaultValue: "Updates" })}</h3>
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <p className="text-zinc-300 text-sm">{t("settings.about.update_description", { defaultValue: "Automatically check for new versions and update the app." })}</p>
              </div>
              <button
                onClick={handleCheckUpdate}
                disabled={checking}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checking ? (
                  <Clock size={14} color="#zinc-400" spin />
                ) : (
                  <ArrowClockwise size={14} color="#zinc-400" />
                )}
                <span>{checking ? t("common.checking", { defaultValue: "Checking…" }) : t("settings.about.check_for_updates", { defaultValue: "Check for updates" })}</span>
              </button>
            </div>
            {updateAvailable && (
              <div className="mt-4 p-4 rounded-lg border border-amber-500/30 bg-amber-900/20">
                <CheckCircle2 size={16} color="#fbbf24" />
                <span className="ml-2 text-amber-400 text-sm font-medium">
                  {t("settings.about.update_available", { defaultValue: `Version {remoteVersion} is available.` }).replace("{remoteVersion}", remoteVersion || "")}
                </span>
                <button
                  onClick={() => window.open("https://openvers.vercel.app/download.html", "_blank")}
                  className="mt-3 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-sm font-medium"
                >
                  {t("settings.about.download_update", { defaultValue: "Download update" })}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
