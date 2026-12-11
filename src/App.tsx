import { useEffect, useState } from 'react';
import { BookOpen, Clock, Trash2 } from 'lucide-react';
import type { PaperAnalysis } from './types/paper.ts';
import { PaperInputWorkbench } from './components/PaperInputWorkbench.tsx';
import { AnalysisDashboard } from './components/AnalysisDashboard.tsx';

const HISTORY_STORAGE_KEY = 'research_paper_analyzer_history_v1';
const MAX_HISTORY_ITEMS = 6;

const LOADING_STAGES = [
  'Fetching & validating research paper...',
  'Reading paper sections, equations, and figures...',
  'Extracting methodology, algorithms, and Mermaid architecture...',
  'Verifying citation count from scholarly indexes...',
];

export default function App() {
  const [currentAnalysis, setCurrentAnalysis] = useState<PaperAnalysis | null>(null);
  const [history, setHistory] = useState<PaperAnalysis[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [history]);

  useEffect(() => {
    if (!isLoading) {
      setStageIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setStageIndex((prev) => Math.min(prev + 1, LOADING_STAGES.length - 1));
    }, 3200);
    return () => clearInterval(timer);
  }, [isLoading]);

  const handleSuccess = (result: PaperAnalysis) => {
    setCurrentAnalysis(result);
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.paperTitle !== result.paperTitle);
      return [result, ...filtered].slice(0, MAX_HISTORY_ITEMS);
    });
  };

  const handleAnalyzeUrl = async (url: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not analyze this paper URL. Please try another link or upload the PDF.');
        return;
      }
      handleSuccess(data as PaperAnalysis);
    } catch {
      setError('Network error while contacting the analysis server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzePdf = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not process this PDF file. Please verify it is a valid academic paper PDF.');
        return;
      }
      handleSuccess(data as PaperAnalysis);
    } catch {
      setError('Network error while uploading the PDF. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToInput = () => {
    const el = document.getElementById('input-workbench');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090D16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 py-4">
          <a
            href="#input-workbench"
            className="text-base sm:text-lg font-display font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Research Paper Analyzer AI
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href={currentAnalysis ? '#overview' : '#input-workbench'}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href={currentAnalysis ? '#methodology' : '#input-workbench'}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <a
              href={currentAnalysis ? '#architecture' : '#input-workbench'}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href={currentAnalysis ? '#projects' : '#input-workbench'}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Project Ideas
            </a>
          </nav>

          <button
            type="button"
            onClick={scrollToInput}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Analysis
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <PaperInputWorkbench
          isLoading={isLoading}
          loadingStage={LOADING_STAGES[stageIndex]}
          error={error}
          onAnalyzeUrl={handleAnalyzeUrl}
          onAnalyzePdf={handleAnalyzePdf}
          onClearError={() => setError(null)}
        />

        {history.length > 0 && (
          <section aria-label="Recent analyses" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Recent Analyses</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {history.map((item) => {
                const isSelected = currentAnalysis?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentAnalysis(item);
                      setError(null);
                    }}
                    className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-500/60 bg-blue-500/10'
                        : 'border-slate-800/80 bg-[#101726] hover:border-slate-700'
                    }`}
                  >
                    <p className="truncate text-sm font-medium text-slate-100">
                      {item.paperTitle}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {item.metadata.publicationYear ?? 'Year N/A'} ·{' '}
                      {item.metadata.authors[0] || 'Unknown Author'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {isLoading && !currentAnalysis && (
          <section aria-label="Loading analysis skeleton" className="space-y-6">
            <div className="rounded-xl border border-slate-800/80 bg-[#101726] p-8 space-y-4">
              <div className="h-4 w-36 rounded bg-slate-800" />
              <div className="h-8 w-3/4 rounded bg-slate-800" />
              <div className="h-4 w-1/2 rounded bg-slate-800/70" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-800/80 bg-[#101726] p-7 h-44" />
              <div className="rounded-xl border border-slate-800/80 bg-[#101726] p-7 h-44" />
            </div>
          </section>
        )}

        {currentAnalysis ? (
          <AnalysisDashboard analysis={currentAnalysis} />
        ) : (
          !isLoading && (
            <section className="rounded-xl border border-slate-800/80 bg-[#101726]/60 p-8 sm:p-10 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-white">
                Ready to analyze your first paper
              </h2>
              <p className="mx-auto max-w-xl text-sm text-slate-400 leading-relaxed">
                Select one of the sample arXiv links above, paste any research paper URL, or upload a PDF to generate a structured technical breakdown, Mermaid system flowchart, and three engineering project ideas.
              </p>
            </section>
          )
        )}
      </main>

      <footer className="border-t border-slate-800/70 py-6 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Research Paper Analyzer AI</span>
          <span>Citations verified via OpenAlex and Crossref when indexed</span>
        </div>
      </footer>
    </div>
  );
}
