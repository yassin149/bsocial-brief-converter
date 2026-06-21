"use client";

import { useRef, useState, useEffect } from "react";
import styles from "./page.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────
type CreativeBrief = {
  creativeObjective: string;
  human: string;
  heroLine: string;
  tone: { words: string[]; neverSays: string };
  visualDirection: string;
  formatNotes: string;
  redLines: string;
};

type Script = {
  hookLine: string;
  beats: { visual: string; line: string }[];
  caption: string;
  hashtags: string[];
  cta: string;
};

type Output = { creativeBrief: CreativeBrief; script: Script };

// ─── Config ───────────────────────────────────────────────────────────────────
const BRIEF_SECTIONS: {
  key: keyof CreativeBrief;
  label: string;
  source: string;
}[] = [
  { key: "creativeObjective", label: "Creative Objective",  source: "from Campaign Objective" },
  { key: "human",             label: "The Human",           source: "from Target Audience" },
  { key: "heroLine",          label: "Hero Line",           source: "from Key Message" },
  { key: "tone",              label: "Tone",                source: "from Brand Voice" },
  { key: "visualDirection",   label: "Visual Direction",    source: "from Brand Guidelines" },
  { key: "formatNotes",       label: "Format Notes",        source: "from Deliverables" },
  { key: "redLines",          label: "Red Lines",           source: "from Constraints / Approvals" },
];

const LOADING_STEPS = [
  "Reading brief…",
  "Mapping audience to a real person…",
  "Writing creative brief sections…",
  "Writing influencer script…",
  "Finalising output…",
];

const LS_KEY = "bsocial_brief_v2";

// ─── Root page ────────────────────────────────────────────────────────────────
export default function Page() {
  const [brief, setBrief] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [output, setOutput] = useState<Output | null>(null);
  const [activeTab, setActiveTab] = useState<"brief" | "script">("brief");

  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [downloading, setDownloading] = useState<"brief" | "script" | "all" | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stepTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Restore brief from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) setBrief(saved);
    } catch { /* ignore */ }
  }, []);

  // Persist brief to localStorage
  useEffect(() => {
    try {
      brief ? localStorage.setItem(LS_KEY, brief) : localStorage.removeItem(LS_KEY);
    } catch { /* ignore */ }
  }, [brief]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  function clearStepTimers() {
    stepTimers.current.forEach(clearTimeout);
    stepTimers.current = [];
  }

  function startStepAnimation() {
    clearStepTimers();
    setLoadingStep(0);
    [0, 1600, 3400, 5800, 8500].forEach((delay, i) => {
      const t = setTimeout(() => setLoadingStep(i), delay);
      stepTimers.current.push(t);
    });
  }

  // ── File upload ─────────────────────────────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setExtracting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Couldn't read that file.");
      } else {
        setBrief(data.text);
        setFileName(data.fileName);
      }
    } catch {
      setError("Couldn't read that file. Try pasting the text instead.");
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // ── Generate ────────────────────────────────────────────────────────────────
  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setOutput(null);
    startStepAnimation();
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        setOutput({ creativeBrief: data.creativeBrief, script: data.script });
        setActiveTab("brief");
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
      clearStepTimers();
    }
  }

  // ── Copy helpers ─────────────────────────────────────────────────────────────
  function copyBrief() {
    if (!output?.creativeBrief) return;
    const cb = output.creativeBrief;
    const text = [
      "CREATIVE BRIEF",
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      "",
      "01  CREATIVE OBJECTIVE",
      cb.creativeObjective,
      "",
      "02  THE HUMAN",
      cb.human,
      "",
      "03  HERO LINE",
      `"${cb.heroLine}"`,
      "",
      "04  TONE",
      cb.tone.words.join("  ·  "),
      `Never says: ${cb.tone.neverSays}`,
      "",
      "05  VISUAL DIRECTION",
      cb.visualDirection,
      "",
      "06  FORMAT NOTES",
      cb.formatNotes,
      "",
      "07  RED LINES",
      cb.redLines,
    ].join("\n");
    navigator.clipboard.writeText(text);
    setToast("Creative brief copied to clipboard");
  }

  function copyScript() {
    if (!output?.script) return;
    const s = output.script;
    const beats = s.beats
      .map((b, i) => `${i + 1}. [${b.visual}]${b.line ? `\n   "${b.line}"` : ""}`)
      .join("\n\n");
    const text = [
      "INFLUENCER SCRIPT",
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      "",
      `HOOK — first 2–3 seconds`,
      `"${s.hookLine}"`,
      "",
      "BEATS",
      beats,
      "",
      "CAPTION",
      s.caption,
      "",
      "HASHTAGS",
      s.hashtags.map((h) => `#${h}`).join("  "),
      "",
      "CTA",
      s.cta,
    ].join("\n");
    navigator.clipboard.writeText(text);
    setToast("Script copied to clipboard");
  }

  // ── Download ─────────────────────────────────────────────────────────────────
  async function handleDownload(kind: "brief" | "script" | "all") {
    if (!output) return;
    setDownloading(kind);
    try {
      const body =
        kind === "brief"   ? { type: "brief",  creativeBrief: output.creativeBrief } :
        kind === "script"  ? { type: "script", script: output.script } :
                             { type: "all",    creativeBrief: output.creativeBrief, script: output.script };

      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        setError("Couldn't generate the download. Try again.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        kind === "brief"  ? "creative-brief.docx" :
        kind === "script" ? "influencer-script.docx" :
                            "bsocial-creative-pack.docx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Couldn't generate the download. Try again.");
    } finally {
      setDownloading(null);
    }
  }

  const wordCount = brief.trim() ? brief.trim().split(/\s+/).length : 0;
  const isReady = !loading && !extracting && brief.trim().length >= 20;

  return (
    <div className={styles.shell}>
      {toast && <div className={styles.toast}>{toast}</div>}

      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.wordmark}>BSocial<sup>®</sup></span>
          <span className={styles.headerSep}>/</span>
          <span className={styles.toolName}>Brief Converter</span>
        </div>
        <div className={styles.headerRight}>
          <span className={styles.headerMeta}>Brief → Creative Brief + Influencer Script</span>
        </div>
      </header>

      <main className={styles.main}>
        {/* ══════════ INPUT PANE ══════════ */}
        <section className={`${styles.pane} ${styles.inputPane}`}>
          <div className={styles.paneHeader}>
            <div>
              <div className={styles.paneLabel}>Input</div>
              <h1 className={styles.paneTitle}>Client Brief</h1>
            </div>
            {brief && (
              <button
                className={styles.clearBtn}
                onClick={() => { setBrief(""); setFileName(null); setOutput(null); setError(null); }}
              >
                Clear
              </button>
            )}
          </div>

          <textarea
            className={styles.textarea}
            placeholder={
              "Paste the client marketing brief here — or upload a file below.\n\n" +
              "Include: campaign objective, target audience, key message,\n" +
              "tone of voice, deliverables, brand guidelines, and any\n" +
              "constraints. The more specific you are, the better the output."
            }
            value={brief}
            onChange={(e) => {
              setBrief(e.target.value);
              if (fileName) setFileName(null);
            }}
            spellCheck={false}
          />

          {/* Upload */}
          <div className={styles.uploadRow}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={handleFileChange}
              className={styles.fileInputHidden}
              id="brief-file"
            />
            <label htmlFor="brief-file" className={styles.uploadBtn}>
              {extracting
                ? <span className={styles.uploadSpinner} />
                : <span className={styles.uploadIcon}>↑</span>}
              {extracting ? "Reading file…" : "Upload .pdf / .docx / .txt"}
            </label>
            {fileName && !extracting && (
              <span className={styles.fileBadge}>
                {fileName}
                <button
                  className={styles.fileBadgeClear}
                  onClick={() => { setFileName(null); setBrief(""); }}
                  aria-label="Remove file"
                >×</button>
              </span>
            )}
          </div>

          {/* Generate + word count */}
          <div className={styles.actionRow}>
            <button
              className={styles.generateBtn}
              onClick={handleGenerate}
              disabled={!isReady}
            >
              {loading ? "Converting…" : "Generate brief + script"}
              {!loading && <span className={styles.generateArrow}>→</span>}
            </button>
            {wordCount > 0 && (
              <span className={styles.wordCountBadge}>{wordCount} words</span>
            )}
          </div>

          {error && (
            <div className={styles.errorBox}>
              <span className={styles.errorIcon}>!</span>
              {error}
            </div>
          )}

          {/* Tips — shown only when brief is empty */}
          {!brief && (
            <div className={styles.tips}>
              <div className={styles.tipsLabel}>What to include in your brief</div>
              {[
                "Campaign objective — the business goal, not just the output",
                "Target audience — demographics, behaviours, and mindset",
                "Key message or brand promise",
                "Tone of voice guidelines or examples",
                "List of deliverables (Reels, statics, Stories, etc.)",
                "Brand guidelines — colours, fonts, visual do's and don'ts",
                "Client constraints or approvals process",
              ].map((tip) => (
                <div key={tip} className={styles.tipItem}>
                  <span className={styles.tipDot}>—</span>
                  {tip}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ══════════ OUTPUT PANE ══════════ */}
        <section className={`${styles.pane} ${styles.outputPane}`}>
          <div className={styles.paneHeader}>
            <div>
              <div className={styles.paneLabel}>Output</div>
              <h1 className={styles.paneTitle}>Creative Output</h1>
            </div>
            {output && (
              <button
                className={styles.downloadAllBtn}
                onClick={() => handleDownload("all")}
                disabled={downloading === "all"}
              >
                {downloading === "all" ? "Preparing…" : "↓ Download full pack"}
              </button>
            )}
          </div>

          {/* Empty */}
          {!output && !loading && (
            <div className={styles.emptyState}>
              <div className={styles.emptyGrid}>
                <div className={styles.emptyCard}>
                  <div className={styles.emptyCardNum}>01</div>
                  <div className={styles.emptyCardTitle}>Creative Brief</div>
                  <div className={styles.emptyCardBody}>
                    7 sections — objective, human, hero line, tone, visual
                    direction, format notes, red lines. Copyable or downloadable as .docx.
                  </div>
                </div>
                <div className={styles.emptyCard}>
                  <div className={styles.emptyCardNum}>02</div>
                  <div className={styles.emptyCardTitle}>Influencer Script</div>
                  <div className={styles.emptyCardBody}>
                    Hook line, 4–7 scene beats with visual direction and spoken
                    lines, caption, hashtags, and CTA. Ready to shoot.
                  </div>
                </div>
              </div>
              <p className={styles.emptyHint}>
                Paste a brief on the left and click Generate. Output opens in
                two tabs — download either separately or as one .docx pack.
              </p>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className={styles.loadingState}>
              <div className={styles.loadingSteps}>
                {LOADING_STEPS.map((step, i) => (
                  <div
                    key={step}
                    className={[
                      styles.loadingStep,
                      i < loadingStep  ? styles.stepDone   : "",
                      i === loadingStep ? styles.stepActive : "",
                    ].join(" ")}
                  >
                    <span className={styles.stepIcon}>
                      {i < loadingStep ? "✓" : i === loadingStep ? "→" : "○"}
                    </span>
                    {step}
                  </div>
                ))}
              </div>
              <div className={styles.skeleton}>
                {[72, 88, 64, 80, 56].map((w, i) => (
                  <div key={i} className={styles.skeletonLine} style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          )}

          {/* Result */}
          {output && (
            <div className={styles.result}>
              <div className={styles.tabs}>
                <button
                  className={`${styles.tab} ${activeTab === "brief" ? styles.active : ""}`}
                  onClick={() => setActiveTab("brief")}
                >
                  Creative Brief
                </button>
                <button
                  className={`${styles.tab} ${activeTab === "script" ? styles.active : ""}`}
                  onClick={() => setActiveTab("script")}
                >
                  Influencer Script
                </button>
              </div>

              {activeTab === "brief" && (
                <BriefView
                  cb={output.creativeBrief}
                  onCopy={copyBrief}
                  onDownload={() => handleDownload("brief")}
                  downloading={downloading === "brief"}
                />
              )}
              {activeTab === "script" && (
                <ScriptView
                  script={output.script}
                  onCopy={copyScript}
                  onDownload={() => handleDownload("script")}
                  downloading={downloading === "script"}
                />
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// ─── Brief view ───────────────────────────────────────────────────────────────
function BriefView({
  cb,
  onCopy,
  onDownload,
  downloading,
}: {
  cb: CreativeBrief;
  onCopy: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  return (
    <>
      <div className={styles.sections}>
        {BRIEF_SECTIONS.map(({ key, label, source }, i) => (
          <div className={styles.section} key={key}>
            <div className={styles.sectionNum}>{String(i + 1).padStart(2, "0")}</div>
            <div className={styles.sectionBody}>
              <span className={styles.sourceTag}>{source}</span>
              <h3 className={styles.sectionTitle}>{label}</h3>

              {key === "tone" ? (
                <>
                  <div className={styles.toneWords}>
                    {cb.tone.words.map((w) => (
                      <span className={styles.toneWord} key={w}>{w}</span>
                    ))}
                  </div>
                  <p className={styles.neverSays}>
                    <span className={styles.neverSaysLabel}>Never says</span>
                    {cb.tone.neverSays}
                  </p>
                </>
              ) : key === "redLines" ? (
                <p className={`${styles.sectionText} ${styles.redLines}`}>{cb.redLines}</p>
              ) : (
                <p className={styles.sectionText}>{cb[key] as string}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.outputActions}>
        <button className={styles.copyBtn} onClick={onCopy}>Copy plain text</button>
        <button className={styles.downloadBtn} onClick={onDownload} disabled={downloading}>
          {downloading ? "Preparing…" : "↓ Download .docx"}
        </button>
      </div>
    </>
  );
}

// ─── Script view ──────────────────────────────────────────────────────────────
function ScriptView({
  script,
  onCopy,
  onDownload,
  downloading,
}: {
  script: Script;
  onCopy: () => void;
  onDownload: () => void;
  downloading: boolean;
}) {
  return (
    <>
      <div className={styles.scriptHook}>
        <span className={styles.scriptHookLabel}>Hook — first 2–3 seconds</span>
        <p className={styles.scriptHookLine}>{`"${script.hookLine}"`}</p>
      </div>

      <div className={styles.sections}>
        {script.beats.map((beat, i) => (
          <div className={styles.beat} key={i}>
            <div className={styles.beatNum}>{i + 1}</div>
            <div className={styles.beatContent}>
              <p className={styles.beatVisual}>
                <span className={styles.beatVisualLabel}>Visual</span>
                {beat.visual}
              </p>
              {beat.line && <p className={styles.beatLine}>{`"${beat.line}"`}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.scriptFooter}>
        <div className={styles.scriptFooterSection}>
          <span className={styles.scriptFooterLabel}>Caption</span>
          <p className={styles.captionText}>{script.caption}</p>
          <div className={styles.hashtags}>
            {script.hashtags.map((h) => (
              <span className={styles.hashtag} key={h}>#{h}</span>
            ))}
          </div>
        </div>
        <div className={styles.ctaBox}>
          <span className={styles.ctaLabel}>CTA</span>
          <span className={styles.ctaText}>{script.cta}</span>
        </div>
      </div>

      <div className={styles.outputActions}>
        <button className={styles.copyBtn} onClick={onCopy}>Copy script</button>
        <button className={styles.downloadBtn} onClick={onDownload} disabled={downloading}>
          {downloading ? "Preparing…" : "↓ Download .docx"}
        </button>
      </div>
    </>
  );
}
