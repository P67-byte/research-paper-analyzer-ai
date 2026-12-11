import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Link2,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';

export type InputMode = 'url' | 'pdf';

interface PaperInputWorkbenchProps {
  isLoading: boolean;
  loadingStage: string;
  error: string | null;
  onAnalyzeUrl: (url: string) => Promise<void>;
  onAnalyzePdf: (file: File) => Promise<void>;
  onClearError: () => void;
}

const SAMPLE_PAPERS = [
  {
    label: 'Attention Is All You Need',
    url: 'https://arxiv.org/abs/1706.03762',
  },
  {
    label: 'LoRA: Low-Rank Adaptation',
    url: 'https://arxiv.org/abs/2106.09685',
  },
  {
    label: 'Retrieval-Augmented Generation',
    url: 'https://arxiv.org/abs/2005.11401',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PaperInputWorkbench({
  isLoading,
  loadingStage,
  error,
  onAnalyzeUrl,
  onAnalyzePdf,
  onClearError,
}: PaperInputWorkbenchProps) {
  const [mode, setMode] = useState<InputMode>('url');
  const [urlInput, setUrlInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayedError = localError || error;

  const handleModeSwitch = (nextMode: InputMode) => {
    setMode(nextMode);
    setLocalError(null);
    onClearError();
  };

  const validateAndSelectFile = (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    onClearError();

    const isPdfMime =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      setLocalError('Please select a valid PDF (.pdf) research paper.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setLocalError('PDF file exceeds the 20 MB maximum upload size.');
      return;
    }
    setSelectedFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    if (mode === 'url') {
      const trimmed = urlInput.trim();
      if (!trimmed) {
        setLocalError('Please paste a research paper URL (for example, an arXiv or PDF link).');
        return;
      }
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setLocalError('URL must start with https:// or http://.');
          return;
        }
      } catch {
        setLocalError('Please enter a valid URL starting with https:// or http://.');
        return;
      }
      await onAnalyzeUrl(trimmed);
    } else {
      if (!selectedFile) {
        setLocalError('Please choose a PDF research paper to analyze.');
        return;
      }
      await onAnalyzePdf(selectedFile);
    }
  };

  return (
    <section
      id="input-workbench"
      className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              Break down engineering papers into clear methodology, architecture, and buildable projects
            </h1>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Paste an academic paper link or upload a PDF to extract technical concepts, a Mermaid system diagram, verified citation counts, and student project ideas.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Paper input method"
            className="inline-flex items-center rounded-lg bg-[#090D16] p-1 border border-slate-800 self-start sm:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'url'}
              onClick={() => handleModeSwitch('url')}
              disabled={isLoading}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'url'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paper URL</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pdf'}
              onClick={() => handleModeSwitch('pdf')}
              disabled={isLoading}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'pdf'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload PDF</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'url' ? (
            <div className="space-y-3">
              <label htmlFor="paper-url-input" className="block text-xs font-medium text-slate-300">
                Research Paper URL (arXiv, OpenReview, ACL Anthology, or direct PDF)
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Link2
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    id="paper-url-input"
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="https://arxiv.org/abs/1706.03762"
                    disabled={isLoading}
                    className="w-full rounded-lg border border-slate-800 bg-[#090D16] py-3 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 disabled:opacity-60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-medium text-white hover:from-blue-500 hover:to-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Paper</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-400">
                <span>Try a paper:</span>
                {SAMPLE_PAPERS.map((sample, idx) => (
                  <span key={sample.url} className="inline-flex items-center gap-3">
                    {idx > 0 && (
                      <span className="text-slate-700" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setUrlInput(sample.url);
                        setLocalError(null);
                        onClearError();
                      }}
                      className="text-blue-400 hover:text-blue-300 underline decoration-blue-500/40 underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {sample.label}
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-lg border border-dashed p-6 transition-colors ${
                  isDragging
                    ? 'border-purple-400 bg-purple-500/10'
                    : 'border-slate-700 bg-[#090D16] hover:border-slate-600'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="paper-pdf-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  disabled={isLoading}
                  className="sr-only"
                />

                {selectedFile ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/30">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-slate-400">
                          {formatFileSize(selectedFile.size)} · PDF Document
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Change File
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        aria-label="Remove selected PDF"
                        className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/25">
                      <UploadCloud className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-200">
                        Drop your PDF research paper here, or{' '}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-purple-400 hover:text-purple-300 underline decoration-purple-500/40 underline-offset-4 cursor-pointer"
                        >
                          browse files
                        </button>
                      </p>
                      <p className="text-xs text-slate-500">
                        Supports academic PDF documents up to 20 MB
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isLoading || !selectedFile}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-medium text-white hover:from-blue-500 hover:to-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Paper</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400 shrink-0" aria-hidden="true" />
              <span className="text-sm text-blue-100">{loadingStage}</span>
            </div>
            <span className="text-xs font-mono text-blue-300/80 hidden sm:inline">
              Processing full paper
            </span>
          </div>
        )}

        {displayedError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-red-200 leading-relaxed">{displayedError}</p>
            </div>
            {mode === 'url' && /upload.*pdf/i.test(displayedError) && (
              <button
                type="button"
                onClick={() => handleModeSwitch('pdf')}
                className="rounded-md border border-red-400/30 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-100 hover:bg-red-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Switch to Upload PDF
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
