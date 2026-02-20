import { useState, useEffect } from "react";
import { BookOpen, Gavel, ChevronRight, X, Loader2, Scale } from "lucide-react";

interface LawReference {
  name: string;
  section: string;
  description: string;
}

interface JudgmentReference {
  citation: string;
  court: string;
  description: string;
}

interface ParsedReferences {
  laws: LawReference[];
  judgments: JudgmentReference[];
}

interface StatuteLookupResult {
  found: boolean;
  statutes?: Array<{ shortTitle: string; section: string; description: string; punishment: string }>;
  documents?: Array<{ id: number; title: string; content: string; category: string }>;
  knowledgeVault?: Array<{ title: string; content: string }>;
}

export function parseReferences(content: string): { cleanContent: string; references: ParsedReferences | null } {
  const refPattern = /```references\s*\n?([\s\S]*?)\n?```/g;
  let lastMatch: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;
  while ((match = refPattern.exec(content)) !== null) {
    lastMatch = match;
  }
  if (!lastMatch) {
    return { cleanContent: content, references: null };
  }
  const cleanContent = content.slice(0, lastMatch.index).trimEnd() +
    content.slice(lastMatch.index + lastMatch[0].length).trimEnd();
  try {
    const jsonStr = lastMatch[1].trim();
    const parsed = JSON.parse(jsonStr);
    const refs: ParsedReferences = {
      laws: Array.isArray(parsed.laws) ? parsed.laws.filter((l: any) => l.name) : [],
      judgments: Array.isArray(parsed.judgments) ? parsed.judgments.filter((j: any) => j.citation) : [],
    };
    if (refs.laws.length === 0 && refs.judgments.length === 0) return { cleanContent, references: null };
    return { cleanContent, references: refs };
  } catch {
    return { cleanContent, references: null };
  }
}

function LawDetailPopup({ law, onClose }: { law: LawReference; onClose: () => void }) {
  const [lookupData, setLookupData] = useState<StatuteLookupResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchLaw = async () => {
      try {
        const params = new URLSearchParams({ name: law.name, section: law.section });
        const res = await fetch(`/api/statute-lookup?${params}`);
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setLookupData(data);
        } else {
          setLoadError(true);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      }
      if (!cancelled) setIsLoading(false);
    };
    fetchLaw();
    return () => { cancelled = true; };
  }, [law.name, law.section]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative bg-[#1e293b] border border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#1e293b] border-b border-slate-700 p-4 flex items-center justify-between rounded-t-2xl z-10">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-amber-500" />
            <h3 className="text-sm font-bold text-white">Law Reference</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Statute / Act</p>
            <p className="text-lg font-bold text-white">{law.name}</p>
          </div>
          {law.section && (
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Section</p>
              <p className="text-sm text-amber-500 font-semibold">{law.section}</p>
            </div>
          )}
          <div>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">AI Summary</p>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{law.description}</p>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-6 gap-3">
              <Loader2 size={18} className="animate-spin text-amber-500" />
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Loading from Knowledge Vault...</p>
            </div>
          )}

          {!isLoading && lookupData?.found && (
            <div className="border-t border-slate-700 pt-4 space-y-4">
              <p className="text-[10px] text-emerald-400 font-black uppercase tracking-widest">Knowledge Vault Match</p>

              {lookupData.statutes && lookupData.statutes.map((s, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded text-[9px] font-black uppercase text-amber-500">
                      {s.shortTitle}
                    </span>
                    <span className="text-[10px] text-slate-400">Section {s.section}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{s.description}</p>
                  {s.punishment && (
                    <p className="text-xs text-slate-400">
                      <span className="text-amber-500/70 font-semibold">Punishment/Remedy: </span>{s.punishment}
                    </p>
                  )}
                </div>
              ))}

              {lookupData.documents && lookupData.documents.map((d, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-bold text-white">{d.title}</p>
                  <span className="inline-block px-2 py-0.5 bg-slate-700 rounded text-[9px] text-slate-400 uppercase">{d.category}</span>
                  <div className="max-h-[300px] overflow-y-auto mt-2">
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-400 font-mono">{d.content}</pre>
                  </div>
                </div>
              ))}

              {lookupData.knowledgeVault && lookupData.knowledgeVault.map((g, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-bold text-white">{g.title}</p>
                  <div className="max-h-[300px] overflow-y-auto mt-2">
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-400 font-mono">{g.content}</pre>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && !loadError && lookupData && !lookupData.found && (
            <div className="border-t border-slate-700 pt-4">
              <p className="text-xs text-slate-500 italic">No additional details found in the Knowledge Vault for this provision. The AI summary above is based on the response context.</p>
            </div>
          )}

          {loadError && (
            <div className="border-t border-slate-700 pt-4">
              <p className="text-xs text-red-400/70 italic">Could not load additional details. The AI summary above is still available.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ReferencePopup({ onClose, children, title }: { onClose: () => void; children: React.ReactNode; title: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative bg-[#1e293b] border border-slate-700 rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#1e293b] border-b border-slate-700 p-4 flex items-center justify-between rounded-t-2xl z-10">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ReferenceCards({ references }: { references: ParsedReferences }) {
  const [selectedLaw, setSelectedLaw] = useState<LawReference | null>(null);
  const [selectedJudgment, setSelectedJudgment] = useState<JudgmentReference | null>(null);

  return (
    <>
      <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-3" data-testid="reference-cards-container">
        {references.laws.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <BookOpen size={13} className="text-amber-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/80" data-testid="text-relevant-laws-label">Relevant Laws</span>
              <ChevronRight size={12} className="text-slate-600" />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {references.laws.map((law, i) => (
                <button
                  key={i}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedLaw(law);
                  }}
                  className="flex-shrink-0 bg-slate-800/80 border border-slate-700/50 rounded-xl p-3 text-left max-w-[260px] transition-all hover:bg-slate-700/50 hover:border-amber-500/30 active:scale-[0.98] cursor-pointer"
                  data-testid={`card-law-${i}`}
                >
                  <p className="text-xs font-bold text-white truncate" data-testid={`text-law-name-${i}`}>
                    {law.name}
                  </p>
                  {law.section && (
                    <p className="text-[10px] text-amber-500/70 font-semibold mt-0.5" data-testid={`text-law-section-${i}`}>{law.section}</p>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed" data-testid={`text-law-description-${i}`}>
                    {law.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {references.judgments.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Gavel size={13} className="text-amber-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-500/80" data-testid="text-relevant-judgments-label">Relevant Judgments</span>
              <ChevronRight size={12} className="text-slate-600" />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {references.judgments.map((judgment, i) => (
                <button
                  key={i}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedJudgment(judgment);
                  }}
                  className="flex-shrink-0 bg-slate-800/80 border border-slate-700/50 rounded-xl p-3 text-left max-w-[260px] transition-all hover:bg-slate-700/50 hover:border-amber-500/30 active:scale-[0.98] cursor-pointer"
                  data-testid={`card-judgment-${i}`}
                >
                  <p className="text-xs font-bold text-white truncate" data-testid={`text-judgment-citation-${i}`}>
                    {judgment.citation}
                  </p>
                  <p className="text-[10px] text-amber-500/70 font-semibold mt-0.5" data-testid={`text-judgment-court-${i}`}>{judgment.court}</p>
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed" data-testid={`text-judgment-description-${i}`}>
                    {judgment.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedLaw && (
        <LawDetailPopup law={selectedLaw} onClose={() => setSelectedLaw(null)} />
      )}

      {selectedJudgment && (
        <ReferencePopup onClose={() => setSelectedJudgment(null)} title="Judgment Reference">
          <div className="space-y-4">
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Citation</p>
              <p className="text-lg font-bold text-white">{selectedJudgment.citation}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Court</p>
              <p className="text-sm text-amber-500 font-semibold">{selectedJudgment.court}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Summary</p>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedJudgment.description}</p>
            </div>
          </div>
        </ReferencePopup>
      )}
    </>
  );
}
