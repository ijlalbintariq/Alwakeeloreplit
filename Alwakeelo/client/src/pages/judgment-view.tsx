import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Send, Loader2, MessageSquare, Gavel, Sparkles, ShieldCheck, ShieldAlert, FileText, BookOpen, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { LegalMarkdown } from "@/components/legal-markdown";
import { Button } from "@/components/ui/button";

type AiMessage = {
  role: "user" | "assistant";
  content: string;
};

interface JudgmentData {
  citation: string;
  court: string;
  title: string;
  summary: string;
  keywords?: string[];
  uri?: string;
  source?: string;
}

interface JudgmentSummaryData {
  summary: string;
  fullText: string | null;
  source: string | null;
  verified: boolean;
}

export function setJudgmentForView(j: JudgmentData) {
  try {
    sessionStorage.setItem("judgmentViewData", JSON.stringify(j));
  } catch {}
}

function getJudgmentFromStorage(): JudgmentData | null {
  try {
    const data = sessionStorage.getItem("judgmentViewData");
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export default function JudgmentViewPage() {
  const [, setLocation] = useLocation();
  const judgment = getJudgmentFromStorage();
  const [summaryData, setSummaryData] = useState<JudgmentSummaryData | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState(false);
  const [showFullText, setShowFullText] = useState(false);
  const [chatMessages, setChatMessages] = useState<AiMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!judgment) {
      setLocation("/judgment-search");
      return;
    }
    loadSummary();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  async function loadSummary() {
    if (!judgment) return;
    setIsLoadingSummary(true);
    setSummaryError(false);
    try {
      const res = await apiRequest("POST", "/api/ai/judgment-summary", {
        citation: judgment.citation,
        title: judgment.title,
        court: judgment.court,
        summary: judgment.summary,
      });
      const data = await res.json();
      setSummaryData(data);
    } catch {
      setSummaryError(true);
      setSummaryData(null);
    }
    setIsLoadingSummary(false);
  }

  async function handleChatSend(overrideText?: string) {
    const text = overrideText || chatInput;
    if (!text.trim() || !judgment || isChatLoading) return;
    const userMsg = text.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsChatLoading(true);

    try {
      const contextText = summaryData?.fullText || summaryData?.summary || judgment.summary;
      const res = await apiRequest("POST", "/api/ai/document-chat", {
        documentType: "judgment",
        documentTitle: `${judgment.title} (${judgment.citation})`,
        documentContent: contextText,
        messages: [
          ...chatMessages.map(m => ({ role: m.role, content: m.content })),
          { role: "user", content: userMsg },
        ],
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { role: "assistant", content: data.content || "I couldn't generate a response." }]);
    } catch {
      setChatMessages(prev => [...prev, { role: "assistant", content: "Failed to get a response. Please try again." }]);
    }
    setIsChatLoading(false);
  }

  if (!judgment) return null;

  return (
    <div className="h-full flex flex-col fade-in">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800 bg-[#0f172a]">
        <Button size="icon" variant="ghost" onClick={() => setLocation("/judgment-search")} className="text-slate-400 flex-shrink-0">
          <ArrowLeft size={18} />
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-white truncate" style={{ fontFamily: "'Playfair Display', serif" }}>
            {judgment.title}
          </h2>
          <div className="flex items-center gap-3">
            <p className="text-[9px] text-amber-500/80 uppercase tracking-wider font-bold">{judgment.citation}</p>
            <p className="text-[9px] text-slate-500 uppercase tracking-wider">{judgment.court}</p>
          </div>
        </div>
        {judgment.uri && (
          <a
            href={judgment.uri}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/10 text-emerald-400 text-[9px] font-bold uppercase tracking-widest rounded-lg hover:bg-emerald-600/20 transition-all flex-shrink-0"
          >
            <FileText size={12} /> Source
          </a>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 md:px-12 py-10">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
                <Gavel size={24} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white leading-snug" style={{ fontFamily: "'Playfair Display', serif" }}>
                  {judgment.title}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[9px] font-black uppercase tracking-widest text-amber-500">
                    {judgment.citation}
                  </span>
                  <span className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-400">
                    {judgment.court}
                  </span>
                  {judgment.source && (
                    <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border ${
                      judgment.source === "internal"
                        ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                        : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                    }`}>
                      {judgment.source === "internal" ? "Internal Registry" : "Research Feed"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {judgment.keywords && judgment.keywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {judgment.keywords.map((kw, i) => (
                  <span key={i} className="px-3 py-1 bg-slate-800/50 border border-slate-700 rounded-lg text-[10px] text-slate-400">
                    {kw}
                  </span>
                ))}
              </div>
            )}

            <div className="mb-8 p-6 bg-[#1e293b]/50 border border-slate-800 rounded-2xl">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3">Original Summary</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{judgment.summary}</p>
            </div>

            {isLoadingSummary && (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                  <Sparkles size={24} className="text-purple-400 animate-pulse" />
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                  Al Wakeelo is analyzing this judgment...
                </p>
              </div>
            )}

            {summaryError && !isLoadingSummary && (
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <ShieldAlert size={24} className="text-red-400" />
                </div>
                <p className="text-sm text-slate-400 text-center max-w-md">
                  AI analysis could not be loaded. This may be due to rate limits or a temporary issue.
                </p>
                <button
                  onClick={loadSummary}
                  className="inline-flex items-center gap-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest py-3 px-5 rounded-xl hover:bg-amber-500/20 transition-all"
                >
                  <RefreshCw size={14} /> Retry Analysis
                </button>
              </div>
            )}

            {summaryData && !isLoadingSummary && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <Sparkles size={14} className="text-purple-400" />
                  </div>
                  <h3 className="text-[11px] font-black uppercase tracking-widest text-purple-400">
                    AI Judgment Analysis
                  </h3>
                  {summaryData.verified ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <ShieldCheck size={12} /> Verified Source
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400">
                      <ShieldAlert size={12} /> AI General Knowledge
                    </span>
                  )}
                </div>

                <div className="prose prose-invert prose-sm max-w-none">
                  <LegalMarkdown content={summaryData.summary} />
                </div>

                {summaryData.fullText && (
                  <div className="mt-8">
                    <button
                      onClick={() => setShowFullText(!showFullText)}
                      className="inline-flex items-center gap-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-black uppercase tracking-widest py-3 px-5 rounded-xl hover:bg-amber-500/20 transition-all"
                    >
                      <BookOpen size={14} />
                      {showFullText ? "Hide Full Judgment" : "View Full Judgment"}
                      {showFullText ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>

                    {summaryData.source && (
                      <span className="ml-3 text-[9px] font-black uppercase tracking-widest text-emerald-500/60">
                        <FileText size={10} className="inline mr-1" />
                        Source: Knowledge Vault
                      </span>
                    )}

                    {showFullText && (
                      <div className="mt-6 p-6 md:p-8 bg-slate-900/50 border border-slate-800 rounded-2xl max-h-[600px] overflow-y-auto">
                        <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-400 font-mono">
                          {summaryData.fullText}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mt-12 pt-6 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2">
              <p className="text-[8px] font-black uppercase tracking-[0.3em] text-slate-600">
                Al Wakeelo Digital Chambers
              </p>
            </div>
          </div>
        </div>

        <div className="w-[380px] min-w-[340px] border-l border-slate-800 bg-[#0f172a] flex flex-col">
          <div className="p-4 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquare size={14} className="text-amber-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">
                Ask about this judgment
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatMessages.length === 0 && (
              <div className="text-center py-12">
                <Gavel size={32} className="text-slate-700 mx-auto mb-3" />
                <p className="text-sm text-slate-500 font-medium">Ask any question about this judgment</p>
                <p className="text-xs text-slate-600 mt-1">AI will analyze based on the judgment content</p>
                <div className="mt-6 space-y-2">
                  {[
                    "What are the key legal principles?",
                    "Summarize the court's reasoning",
                    "What precedents does this set?",
                  ].map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => handleChatSend(suggestion)}
                      disabled={isChatLoading}
                      className="w-full text-left px-4 py-3 bg-[#1e293b] border border-slate-800 rounded-xl text-xs text-slate-400 hover:text-white hover:border-amber-500/30 transition-all disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[90%] px-4 py-3 rounded-xl text-sm ${
                    msg.role === "user"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-[#1e293b] text-slate-300 border border-slate-800"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <LegalMarkdown content={msg.content} />
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap text-[13px]">{msg.content}</div>
                  )}
                </div>
              </div>
            ))}

            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-[#1e293b] border border-slate-800 rounded-xl px-4 py-3">
                  <Loader2 size={16} className="animate-spin text-amber-500" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-3 border-t border-slate-800">
            <div className="flex gap-2">
              <input
                className="flex-1 bg-[#1e293b] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
                placeholder="Ask about this judgment..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleChatSend()}
              />
              <Button
                size="icon"
                onClick={() => handleChatSend()}
                disabled={!chatInput.trim() || isChatLoading}
                className="bg-amber-500 text-slate-950 rounded-xl h-10 w-10"
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
