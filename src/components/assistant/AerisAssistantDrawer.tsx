"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Compass,
  Home,
  Wind,
  Activity,
  HeartPulse,
  Leaf,
  Layers,
  Sparkles,
  Search,
  KeyRound,
  Send,
  Square,
  X,
  ChevronRight,
  ArrowLeft,
  Copy,
  CheckCheck,
  Check,
  HelpCircle,
  MessageSquarePlus,
  RefreshCw,
} from "lucide-react";
import type {
  EnvironmentalDataset,
  HouseholdProfile,
} from "@/types/aeris";
import { QA_CATEGORIES, type QACategory, type QAItem } from "@/lib/services/questions-catalog";

interface AerisAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  env: EnvironmentalDataset | null;
  profile: HouseholdProfile;
  apiKey: string;
  apiProvider: "gemini" | "openai";
  onSaveApiConfig: (key: string, provider: "gemini" | "openai") => void;
}

interface AnswerEntry {
  id: string;
  question: string;
  categoryName: string;
  answer: string;
  source: string;
  timestamp: string;
  isCustom?: boolean;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Outdoor: Compass,
  Home: Home,
  Travel: Wind,
  Purifier: Activity,
  Status: HeartPulse,
  Health: HeartPulse,
  Eco: Leaf,
};

export function AerisAssistantDrawer({
  open,
  onClose,
  env,
  profile,
  apiKey,
  apiProvider,
  onSaveApiConfig,
}: AerisAssistantDrawerProps) {
  // Navigation tabs within the drawer
  const [selectedCategory, setSelectedCategory] = useState<QACategory | null>(null);
  const [activeEntry, setActiveEntry] = useState<AnswerEntry | null>(null);
  const [historyEntries, setHistoryEntries] = useState<AnswerEntry[]>([]);
  const [searchFilter, setSearchFilter] = useState("");

  // Custom AI Question Tab state
  const [customTabActive, setCustomTabActive] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [sendingAi, setSendingAi] = useState(false);
  const [aiStreamingText, setAiStreamingText] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // API Key management
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftProvider, setDraftProvider] = useState<"gemini" | "openai">(apiProvider);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll when viewing answers
  useEffect(() => {
    if (activeEntry || aiStreamingText) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeEntry, aiStreamingText]);

  // Handle selecting a predefined question
  const handleSelectQuestion = (item: QAItem, cat: QACategory) => {
    const ans = item.getAnswer(env, profile);
    const entry: AnswerEntry = {
      id: `ans-${Date.now()}`,
      question: item.question,
      categoryName: cat.name,
      answer: ans,
      source: "Instant Clean Air Intelligence (Offline)",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setActiveEntry(entry);
    setHistoryEntries((prev) => [entry, ...prev.filter((e) => e.question !== item.question)]);
  };

  // Handle Custom AI Question Submission
  const handleSendCustomQuestion = useCallback(async () => {
    const trimmed = customInput.trim();
    if (!trimmed || sendingAi) return;

    setSendingAi(true);
    setAiStreamingText("");
    setStatusNote("");

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const loc = env?.locationName ?? profile.locationName;
    const aqi = env?.current.aqi ?? "unavailable";

    const systemText = `You are IRIS AI, an intelligent clean-air companion.
Location: ${loc}, Current AQI: ${aqi} (${env?.current.category ?? "unknown"}), PM2.5: ${env?.current.pm25 ?? "N/A"} µg/m³.
Provide a concise, direct, and actionable answer under 180 words using markdown.`;

    if (apiKey && apiProvider === "gemini") {
      const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"];

      for (const model of models) {
        if (ctrl.signal.aborted) break;
        try {
          setStatusNote(`Connecting to ${model}…`);
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: ctrl.signal,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemText }] },
              contents: [{ role: "user", parts: [{ text: trimmed }] }],
              generationConfig: { temperature: 0.5, maxOutputTokens: 600, thinkingConfig: { thinkingBudget: 0 } },
            }),
          });

          if (res.ok && res.body) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let accumulated = "";
            let buffer = "";

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";

              for (const line of lines) {
                const trimmedLine = line.trim();
                if (!trimmedLine.startsWith("data:")) continue;
                const jsonStr = trimmedLine.replace(/^data:\s*/, "").trim();
                if (!jsonStr || jsonStr === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(jsonStr);
                  const chunk = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                  if (chunk) {
                    accumulated += chunk;
                    setAiStreamingText(accumulated);
                  }
                } catch {
                  // ignore
                }
              }
            }

            if (accumulated.trim()) {
              const entry: AnswerEntry = {
                id: `ai-${Date.now()}`,
                question: trimmed,
                categoryName: "Custom AI Inquiry",
                answer: accumulated.trim(),
                source: `${model} • ${loc} (Live)`,
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                isCustom: true,
              };
              setActiveEntry(entry);
              setHistoryEntries((prev) => [entry, ...prev]);
              setCustomInput("");
              setAiStreamingText("");
              setSendingAi(false);
              setStatusNote("");
              return;
            }
          }
        } catch (err: unknown) {
          if ((err as { name?: string }).name === "AbortError") {
            setSendingAi(false);
            setStatusNote("");
            return;
          }
        }
      }
    }

    // Fallback if no API key or failed
    try {
      setStatusNote("Using built-in intelligence…");
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          message: trimmed,
          env,
          profile,
          history: [],
          apiKey: "",
          provider: "gemini",
        }),
      });
      const data = await res.json();
      const reply = data.reply ?? "Could not generate an answer right now.";

      const entry: AnswerEntry = {
        id: `ai-${Date.now()}`,
        question: trimmed,
        categoryName: "Custom AI Inquiry",
        answer: reply,
        source: data.sources?.[0] ?? "IRIS Built-in Intelligence",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isCustom: true,
      };
      setActiveEntry(entry);
      setHistoryEntries((prev) => [entry, ...prev]);
    } catch {
      // offline error
    }

    setSendingAi(false);
    setStatusNote("");
    setAiStreamingText("");
    setCustomInput("");
  }, [customInput, sendingAi, env, profile, apiKey, apiProvider]);

  const handleCancelAi = () => {
    abortRef.current?.abort();
    setSendingAi(false);
    setStatusNote("");
    setAiStreamingText("");
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  if (!open) return null;

  // Filtered categories/questions if user types in search
  const filteredCategories = QA_CATEGORIES.map((cat) => ({
    ...cat,
    questions: cat.questions.filter(
      (q) =>
        q.question.toLowerCase().includes(searchFilter.toLowerCase()) ||
        q.summary.toLowerCase().includes(searchFilter.toLowerCase())
    ),
  })).filter((cat) => cat.questions.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-lg bg-[#080f1c] border-l border-emerald-500/20 flex flex-col h-full shadow-2xl">
        {/* ── Top Header ── */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-emerald-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                Clean Air Knowledge Base
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono">
                  Instant
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {env?.locationName ?? profile.locationName} · AQI {env?.current.aqi ?? "—"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setDraftKey(apiKey);
                setDraftProvider(apiProvider);
                setShowKeyPanel((v) => !v);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                apiKey
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                  : "bg-cyan-500/15 text-cyan-200 border-cyan-500/30"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {apiKey ? "API Key ✓" : "Connect Key"}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── API Key Panel ── */}
        {showKeyPanel && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveApiConfig(draftKey.trim(), draftProvider);
              setShowKeyPanel(false);
            }}
            className="p-4 bg-[#0b1528] border-b border-cyan-500/20 space-y-2.5 text-xs shrink-0"
          >
            <div className="font-semibold text-cyan-200 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              API Key for Custom Question Assistant
            </div>
            <div className="flex gap-2">
              <select
                value={draftProvider}
                onChange={(e) => setDraftProvider(e.target.value as "gemini" | "openai")}
                className="rounded-xl bg-[#060b14] border border-white/10 px-2.5 py-2 text-xs text-white shrink-0"
              >
                <option value="gemini">Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
              <input
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste API Key here..."
                className="flex-1 rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              {apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveApiConfig("", draftProvider);
                    setDraftKey("");
                    setShowKeyPanel(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 text-xs"
                >
                  Disconnect
                </button>
              )}
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* ── Navigation Strip: Categories vs Custom AI Question ── */}
        <div className="px-5 py-2.5 bg-[#0a1322] border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                setCustomTabActive(false);
                setSelectedCategory(null);
                setActiveEntry(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                !customTabActive
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Categories ({QA_CATEGORIES.length})
            </button>
            <button
              onClick={() => {
                setCustomTabActive(true);
                setSelectedCategory(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                customTabActive
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Ask Other Question
            </button>
          </div>

          {activeEntry && !customTabActive && (
            <button
              onClick={() => setActiveEntry(null)}
              className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
            >
              <ArrowLeft className="w-3 h-3" />
              Back to list
            </button>
          )}
        </div>

        {/* ── Main Body ── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* VIEW 1: Answer Detail View */}
          {activeEntry && !customTabActive && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="rounded-2xl bg-[#0f1a2a] border border-emerald-500/30 p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-semibold">
                    {activeEntry.categoryName}
                  </span>
                  <span className="text-slate-400 text-[11px]">{activeEntry.timestamp}</span>
                </div>

                <h3 className="text-base font-semibold text-white leading-snug">
                  {activeEntry.question}
                </h3>

                <div className="pt-3 border-t border-white/[0.08] text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                  {activeEntry.answer}
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
                  <span>{activeEntry.source}</span>
                  <button
                    onClick={() => copyText(activeEntry.id, activeEntry.answer)}
                    className="flex items-center gap-1 text-slate-300 hover:text-emerald-300 p-1 rounded"
                  >
                    {copiedId === activeEntry.id ? (
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeEntry.id ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              {/* Related Questions in this category */}
              {selectedCategory && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-slate-300">
                    More questions in {selectedCategory.name}:
                  </div>
                  <div className="space-y-1.5">
                    {selectedCategory.questions
                      .filter((q) => q.question !== activeEntry.question)
                      .map((q) => (
                        <button
                          key={q.id}
                          onClick={() => handleSelectQuestion(q, selectedCategory)}
                          className="w-full text-left p-3 rounded-xl bg-[#0b1424] hover:bg-[#111e35] border border-white/[0.06] hover:border-emerald-500/30 text-xs text-slate-200 transition-all flex items-center justify-between group"
                        >
                          <span className="font-medium group-hover:text-emerald-300 transition-colors">
                            {q.question}
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors shrink-0" />
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: Selected Category's Questions List */}
          {!activeEntry && !customTabActive && selectedCategory && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-sm font-semibold text-white">{selectedCategory.name}</h3>
                  <p className="text-[11px] text-slate-400">{selectedCategory.description}</p>
                </div>
              </div>

              <div className="space-y-2">
                {selectedCategory.questions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => handleSelectQuestion(q, selectedCategory)}
                    className="w-full text-left p-4 rounded-xl bg-[#0b1424] hover:bg-[#101c30] border border-white/[0.07] hover:border-emerald-500/40 transition-all group"
                  >
                    <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors flex items-center justify-between">
                      {q.question}
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors shrink-0" />
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{q.summary}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: All Categories Selection Grid */}
          {!activeEntry && !customTabActive && !selectedCategory && (
            <div className="space-y-4">
              {/* Search box */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter questions (e.g. windows, morning walk, purifiers)..."
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 pl-9.5 pr-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredCategories.map((cat) => {
                  const IconComp = CATEGORY_ICONS[cat.iconName] ?? HelpCircle;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat)}
                      className="text-left p-4 rounded-2xl bg-[#0b1424] hover:bg-[#101d32] border border-white/[0.08] hover:border-emerald-500/35 transition-all group relative overflow-hidden"
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 mb-2.5 group-hover:scale-105 transition-transform">
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                        {cat.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {cat.description}
                      </div>
                      <div className="mt-3 text-[10px] text-emerald-400 font-medium">
                        {cat.questions.length} questions &rarr;
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 4: Custom AI Question Input Mode */}
          {customTabActive && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="rounded-2xl bg-[#0c1626] border border-cyan-500/30 p-4 space-y-2">
                <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold">
                  <Sparkles className="w-4 h-4" />
                  Ask Any Custom Clean-Air Question
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Have a specific question not covered in the categories? Type your custom question below.
                  If your Gemini/OpenAI key is connected, it uses live AI reasoning; otherwise it uses our built-in intelligence engine.
                </p>
              </div>

              {/* Live Streaming Response or Status */}
              {(sendingAi || aiStreamingText) && (
                <div className="rounded-2xl bg-[#0f1a2a] border border-emerald-500/30 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      {statusNote || "Generating Answer…"}
                    </span>
                    <button
                      onClick={handleCancelAi}
                      className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] border border-rose-500/30"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="text-xs text-slate-100 leading-relaxed whitespace-pre-line">
                    {aiStreamingText || "Processing query with live environmental conditions..."}
                  </div>
                </div>
              )}

              {/* History of answered custom questions */}
              {historyEntries.filter((h) => h.isCustom).length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="text-xs font-semibold text-slate-300">Your Recent Custom Inquiries</div>
                  {historyEntries
                    .filter((h) => h.isCustom)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#0b1424] border border-white/[0.08] p-4 space-y-2"
                      >
                        <div className="text-xs font-semibold text-emerald-300">{item.question}</div>
                        <div className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                          {item.answer}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-white/[0.06]">
                          <span>{item.source} · {item.timestamp}</span>
                          <button
                            onClick={() => copyText(item.id, item.answer)}
                            className="text-slate-300 hover:text-emerald-300"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          <div ref={scrollRef} />
        </div>

        {/* ── Bottom Input Bar (Active in Custom Tab) ── */}
        {customTabActive && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendCustomQuestion();
            }}
            className="p-4 border-t border-white/[0.08] flex gap-2 shrink-0 bg-[#060b14]"
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Ask anything (e.g. Can I take my newborn to the park?)..."
              disabled={sendingAi}
              className="flex-1 rounded-xl bg-[#0d1628] border border-white/10 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/40"
            />
            {sendingAi ? (
              <button
                type="button"
                onClick={handleCancelAi}
                className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/35 text-xs font-semibold flex items-center gap-1"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!customInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Ask
              </button>
            )}
          </form>
        )}
      </aside>
    </div>
  );
}
