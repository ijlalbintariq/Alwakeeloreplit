import { useState } from "react";
import { BookOpen, Gavel, ChevronRight, X } from "lucide-react";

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
                  onClick={() => setSelectedLaw(law)}
                  className="flex-shrink-0 bg-slate-800/80 border border-slate-700/50 rounded-xl p-3 text-left max-w-[260px] transition-all hover:bg-slate-700/50 hover:border-amber-500/30 active:scale-[0.98]"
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
                  onClick={() => setSelectedJudgment(judgment)}
                  className="flex-shrink-0 bg-slate-800/80 border border-slate-700/50 rounded-xl p-3 text-left max-w-[260px] transition-all hover:bg-slate-700/50 hover:border-amber-500/30 active:scale-[0.98]"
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
        <ReferencePopup onClose={() => setSelectedLaw(null)} title="Law Reference">
          <div className="space-y-4">
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Statute / Act</p>
              <p className="text-lg font-bold text-white">{selectedLaw.name}</p>
            </div>
            {selectedLaw.section && (
              <div>
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Section</p>
                <p className="text-sm text-amber-500 font-semibold">{selectedLaw.section}</p>
              </div>
            )}
            <div>
              <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1">Description</p>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedLaw.description}</p>
            </div>
          </div>
        </ReferencePopup>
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
