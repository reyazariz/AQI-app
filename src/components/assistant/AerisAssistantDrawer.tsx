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
  const [selectedCategory, setSelectedCategory] = useState<QACategory | null>(null);
  const [activeEntry, setActiveEntry] = useState<AnswerEntry | null>(null);
  const [historyEntries, setHistoryEntries] = useState<AnswerEntry[]>([]);
  const [searchFilter, setSearchFilter] = useState("");

  const [customTabActive, setCustomTabActive] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [sendingAi, setSendingAi] = useState(false);
  const [aiStreamingText, setAiStreamingText] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftProvider, setDraftProvider] = useState<"gemini" | "openai">(apiProvider);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeEntry || aiStreamingText) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeEntry, aiStreamingText]);

  const handleSelectQuestion = useCallback(
    (item: QAItem, cat: QACategory) => {
      const ans = item.getAnswer(env, profile);
      const entry: AnswerEntry = {
        id: `ans-${item.id}-${historyEntries.length}`,
        question: item.question,
        categoryName: cat.name,
        answer: ans,
        source: "Instant Clean Air Intelligence (Offline)",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setActiveEntry(entry);
      setHistoryEntries((prev) => [entry, ...prev.filter((e) => e.question !== item.question)]);
    },
    [env, profile, historyEntries.length]
  );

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

    // Route all custom question streaming securely through server endpoint /api/chat
    setStatusNote("Querying IRIS Assistant…");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          message: trimmed,
          env,
          profile,
          history: historyEntries.slice(0, 6).map((h) => ({
            role: h.isCustom ? ("user" as const) : ("assistant" as const),
            content: h.answer || h.question,
          })),
          apiKey: apiKey || undefined,
          provider: apiProvider,
          stream: true,
        }),
      });

      if (res.ok && res.body && res.headers.get("content-type")?.includes("event-stream")) {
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
              // ignore partial chunk
            }
          }
        }

        if (accumulated.trim()) {
          const entry: AnswerEntry = {
            id: `ai-${Date.now()}`,
            question: trimmed,
            categoryName: "Custom AI Inquiry",
            answer: accumulated.trim(),
            source: `${apiProvider === "gemini" ? "Gemini Flash (Secure Proxy)" : "IRIS AI"} • ${loc}`,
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
      } else if (res.ok) {
        const data = await res.json();
        const reply = data.reply ?? "Could not generate an answer.";
        const entry: AnswerEntry = {
          id: `ai-${Date.now()}`,
          question: trimmed,
          categoryName: "Custom AI Inquiry",
          answer: reply,
          source: data.sources?.[0] ?? "IRIS Environmental Intelligence",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isCustom: true,
        };
        setActiveEntry(entry);
        setHistoryEntries((prev) => [entry, ...prev]);
        setCustomInput("");
        setSendingAi(false);
        setStatusNote("");
        return;
      }
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "AbortError") {
        setSendingAi(false);
        setStatusNote("");
        return;
      }
    }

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
      <div
        className="fixed inset-0 bg-[#102A43]/30 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-lg liquid-glass-floating border-l border-[#D9E8F5] flex flex-col h-full shadow-2xl">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-[#D9E8F5] flex items-center justify-between gap-3 shrink-0 bg-white/75">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DCEEFF] border border-[#9CCBEE] flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 text-[#17365D]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#102A43] flex items-center gap-1.5">
                IRIS Assistant &amp; Knowledge Base
              </div>
              <div className="text-[11px] text-[#64748B]">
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
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                apiKey
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-[#DCEEFF] text-[#17365D] border-[#9CCBEE]"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              {apiKey ? "API Key Connected" : "Connect Key"}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#64748B] hover:text-[#102A43] hover:bg-[#EDF2F7]"
              aria-label="Close assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* API Key Panel */}
        {showKeyPanel && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveApiConfig(draftKey.trim(), draftProvider);
              setShowKeyPanel(false);
            }}
            className="p-4 bg-[#EDF2F7]/90 border-b border-[#D9E8F5] space-y-2.5 text-xs shrink-0"
          >
            <div className="font-semibold text-[#102A43] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#17365D]" />
              API Key for Custom Question Assistant
            </div>
            <div className="flex gap-2">
              <select
                value={draftProvider}
                onChange={(e) => setDraftProvider(e.target.value as "gemini" | "openai")}
                className="rounded-xl liquid-input px-2.5 py-2 text-xs shrink-0"
              >
                <option value="gemini">Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
              <input
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste API Key here..."
                className="flex-1 rounded-xl liquid-input px-3 py-2 text-xs"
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
                  className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-medium"
                >
                  Disconnect
                </button>
              )}
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl liquid-btn-primary font-semibold text-xs"
              >
                Save Key
              </button>
            </div>
          </form>
        )}

        {/* Navigation Strip */}
        <div className="px-5 py-2.5 bg-[#EDF2F7]/80 border-b border-[#D9E8F5] flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                setCustomTabActive(false);
                setSelectedCategory(null);
                setActiveEntry(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                !customTabActive
                  ? "bg-white text-[#102A43] border border-[#D9E8F5] shadow-xs"
                  : "text-[#64748B] hover:text-[#102A43]"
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
                  ? "bg-white text-[#102A43] border border-[#D9E8F5] shadow-xs"
                  : "text-[#64748B] hover:text-[#102A43]"
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Ask Custom Question
            </button>
          </div>

          {activeEntry && !customTabActive && (
            <button
              onClick={() => setActiveEntry(null)}
              className="text-[11px] font-semibold text-[#17365D] hover:underline flex items-center gap-1"
            >
              <ArrowLeft className="w-3 h-3" />
              Back to list
            </button>
          )}
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeEntry && !customTabActive && (
            <div className="space-y-4">
              <div className="rounded-2xl liquid-glass p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DCEEFF] text-[#17365D] border border-[#9CCBEE] font-semibold">
                    {activeEntry.categoryName}
                  </span>
                  <span className="text-[#64748B] text-[11px]">{activeEntry.timestamp}</span>
                </div>

                <h3 className="text-base font-semibold text-[#102A43] leading-snug">
                  {activeEntry.question}
                </h3>

                <div className="pt-3 border-t border-[#D9E8F5] text-xs text-[#102A43] leading-relaxed whitespace-pre-line">
                  {activeEntry.answer}
                </div>

                <div className="pt-3 border-t border-[#D9E8F5] flex items-center justify-between text-[11px] text-[#64748B]">
                  <span>{activeEntry.source}</span>
                  <button
                    onClick={() => copyText(activeEntry.id, activeEntry.answer)}
                    className="flex items-center gap-1 text-[#17365D] hover:text-[#102A43] p-1 rounded font-medium"
                  >
                    {copiedId === activeEntry.id ? (
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === activeEntry.id ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              {selectedCategory && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-[#64748B]">
                    More questions in {selectedCategory.name}:
                  </div>
                  <div className="space-y-1.5">
                    {selectedCategory.questions
                      .filter((q) => q.question !== activeEntry.question)
                      .map((q) => (
                        <button
                          key={q.id}
                          onClick={() => handleSelectQuestion(q, selectedCategory)}
                          className="w-full text-left p-3 rounded-xl liquid-glass hover:border-[#9CCBEE] text-xs text-[#102A43] transition-all flex items-center justify-between group"
                        >
                          <span className="font-medium group-hover:text-[#17365D] transition-colors">
                            {q.question}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#17365D] shrink-0" />
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!activeEntry && !customTabActive && selectedCategory && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-[#D9E8F5]">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className="p-1.5 rounded-xl liquid-btn-secondary"
                  aria-label="Back to categories"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-sm font-semibold text-[#102A43]">{selectedCategory.name}</h3>
                  <p className="text-[11px] text-[#64748B]">{selectedCategory.description}</p>
                </div>
              </div>

              <div className="space-y-2">
                {selectedCategory.questions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => handleSelectQuestion(q, selectedCategory)}
                    className="w-full text-left p-4 rounded-xl liquid-glass hover:border-[#9CCBEE] transition-all group"
                  >
                    <div className="text-sm font-semibold text-[#102A43] group-hover:text-[#17365D] transition-colors flex items-center justify-between">
                      {q.question}
                      <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#17365D] shrink-0" />
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">{q.summary}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!activeEntry && !customTabActive && !selectedCategory && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-[#64748B]" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter questions (e.g. windows, morning walk, purifiers)..."
                  className="w-full rounded-xl liquid-input pl-9 pr-4 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredCategories.map((cat) => {
                  const IconComp = CATEGORY_ICONS[cat.iconName] ?? HelpCircle;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat)}
                      className="text-left p-4 rounded-2xl liquid-glass liquid-card group"
                    >
                      <div className="w-8 h-8 rounded-xl bg-[#DCEEFF] border border-[#9CCBEE] flex items-center justify-center text-[#17365D] mb-2.5">
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="text-sm font-semibold text-[#102A43] group-hover:text-[#17365D] transition-colors">
                        {cat.name}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-1 line-clamp-2">
                        {cat.description}
                      </div>
                      <div className="mt-3 text-[10px] text-[#17365D] font-semibold">
                        {cat.questions.length} questions &rarr;
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {customTabActive && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#DCEEFF]/65 border border-[#9CCBEE] p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-[#102A43] text-xs font-semibold">
                  <Sparkles className="w-4 h-4 text-[#17365D]" />
                  Ask Any Custom Clean-Air Question
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Type a custom question below. With a connected Gemini or OpenAI API key, IRIS streams live tailored guidance; otherwise it uses built-in local intelligence.
                </p>
              </div>

              {(sendingAi || aiStreamingText) && (
                <div className="rounded-2xl liquid-glass p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#17365D] font-semibold">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      {statusNote || "Generating Answer…"}
                    </span>
                    <button
                      onClick={handleCancelAi}
                      className="px-2 py-0.5 rounded-lg bg-red-50 text-red-700 text-[10px] border border-red-200 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="text-xs text-[#102A43] leading-relaxed whitespace-pre-line">
                    {aiStreamingText || "Processing query with live environmental conditions..."}
                  </div>
                </div>
              )}

              {historyEntries.filter((h) => h.isCustom).length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="text-xs font-semibold text-[#64748B]">Recent Custom Inquiries</div>
                  {historyEntries
                    .filter((h) => h.isCustom)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl liquid-glass p-4 space-y-2"
                      >
                        <div className="text-xs font-semibold text-[#102A43]">{item.question}</div>
                        <div className="text-xs text-[#64748B] whitespace-pre-line leading-relaxed">
                          {item.answer}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-2 border-t border-[#D9E8F5]">
                          <span>{item.source} · {item.timestamp}</span>
                          <button
                            onClick={() => copyText(item.id, item.answer)}
                            className="text-[#17365D] hover:text-[#102A43] font-medium"
                          >
                            {copiedId === item.id ? "Copied" : "Copy"}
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

        {/* Bottom Input Bar */}
        {customTabActive && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendCustomQuestion();
            }}
            className="p-4 border-t border-[#D9E8F5] flex gap-2 shrink-0 bg-white/85"
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Ask anything (e.g. Can I take my newborn to the park?)..."
              disabled={sendingAi}
              className="flex-1 rounded-xl liquid-input px-3.5 py-2.5 text-xs"
            />
            {sendingAi ? (
              <button
                type="button"
                onClick={handleCancelAi}
                className="px-3.5 py-2.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!customInput.trim()}
                className="px-4 py-2.5 rounded-xl liquid-btn-primary disabled:opacity-40 font-semibold text-xs flex items-center gap-1.5"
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
