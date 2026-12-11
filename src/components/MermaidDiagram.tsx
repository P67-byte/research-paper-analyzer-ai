import { useEffect, useId, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Check, Code2, Copy, Eye, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface MermaidDiagramProps {
  chart: string;
}

let mermaidInitialized = false;

function ensureMermaidInitialized() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    flowchart: {
      curve: 'basis',
      padding: 16,
      htmlLabels: false,
      useMaxWidth: true,
    },
    themeVariables: {
      darkMode: true,
      background: '#0D1322',
      primaryColor: '#172542',
      primaryTextColor: '#F1F5F9',
      primaryBorderColor: '#3B82F6',
      secondaryColor: '#231A3E',
      secondaryTextColor: '#E2E8F0',
      secondaryBorderColor: '#8B5CF6',
      tertiaryColor: '#131B2E',
      tertiaryTextColor: '#E2E8F0',
      tertiaryBorderColor: '#475569',
      lineColor: '#64748B',
      textColor: '#E2E8F0',
      fontSize: '14px',
      edgeLabelBackground: '#0D1322',
    },
  });
  mermaidInitialized = true;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'diagram' | 'source'>('diagram');
  const [zoom, setZoom] = useState<number>(1);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setRenderError(null);

    async function renderChart() {
      if (!chart || !chart.trim()) {
        setRenderError('No architecture diagram was returned for this paper.');
        return;
      }

      try {
        ensureMermaidInitialized();
        const renderId = `mermaid_${uniqueId}_${Date.now()}`;
        const { svg } = await mermaid.render(renderId, chart);
        if (!cancelled && svgContainerRef.current) {
          svgContainerRef.current.innerHTML = svg;
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to parse Mermaid diagram syntax.';
          setRenderError(msg);
          if (svgContainerRef.current) {
            svgContainerRef.current.innerHTML = '';
          }
        }
      }
    }

    if (viewMode === 'diagram') {
      void renderChart();
    }

    return () => {
      cancelled = true;
    };
  }, [chart, uniqueId, viewMode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some embedded frames
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="inline-flex items-center rounded-lg bg-[#090D16] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('diagram')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'diagram'
                ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Diagram View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('source')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'source'
                ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mermaid Syntax</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === 'diagram' && !renderError && (
            <div className="inline-flex items-center rounded-lg bg-[#090D16] border border-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out diagram"
                className="rounded-md p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-mono tabular-nums text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in diagram"
                className="rounded-md p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="rounded-md p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090D16] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Mermaid</span>
              </>
            )}
          </button>
        </div>
      </div>

      {viewMode === 'diagram' ? (
        renderError ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              Diagram preview could not be rendered automatically ({renderError}). Showing raw Mermaid syntax below so you can inspect or copy it.
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090D16] p-4 font-mono text-xs leading-relaxed text-slate-300">
              <code>{chart}</code>
            </pre>
          </div>
        ) : (
          <div className="overflow-auto rounded-lg border border-slate-800/90 bg-[#090D16] p-6 min-h-[260px]">
            <div
              ref={svgContainerRef}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
              className="mermaid-canvas transition-transform duration-150"
            />
          </div>
        )
      ) : (
        <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090D16] p-4 font-mono text-xs leading-relaxed text-slate-300">
          <code>{chart}</code>
        </pre>
      )}
    </div>
  );
}
