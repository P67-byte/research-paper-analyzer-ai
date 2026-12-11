import {
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FlaskConical,
  GitBranch,
  Lightbulb,
  Target,
} from 'lucide-react';
import type { PaperAnalysis } from '../types/paper.ts';
import { downloadAnalysisAsJson, downloadAnalysisAsTxt } from '../utils/exportAnalysis.ts';
import { MermaidDiagram } from './MermaidDiagram.tsx';

interface AnalysisDashboardProps {
  analysis: PaperAnalysis;
}

export function AnalysisDashboard({ analysis }: AnalysisDashboardProps) {
  const { metadata } = analysis;

  return (
    <div className="space-y-6">
      {/* 1. Paper Header, Verified Metadata & Export Controls */}
      <section
        id="overview"
        className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-4xl">
            <p className="text-xs font-medium text-blue-400 tracking-wide">
              Paper Metadata & Overview
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {analysis.paperTitle}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {metadata.authors.length > 0 ? metadata.authors.join(', ') : 'Authors not specified'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => downloadAnalysisAsJson(analysis)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#090D16] px-4 py-2 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => downloadAnalysisAsTxt(analysis)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#090D16] px-4 py-2 text-xs font-medium text-slate-200 hover:border-purple-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
              <span>Export TXT</span>
            </button>
          </div>
        </div>

        {/* Clean Metadata Grid (Zero-Pill Discipline) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-800/80 pt-6">
          <div className="space-y-1">
            <dt className="text-xs text-slate-400">Publication</dt>
            <dd className="text-sm font-medium text-slate-100 leading-snug">
              {metadata.publicationName || 'Not specified'}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">Publication Year</dt>
            <dd className="text-sm font-mono tabular-nums font-medium text-slate-100">
              {metadata.publicationYear ?? 'Not specified'}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">Citation Count</dt>
            <dd className="text-sm font-medium text-slate-100">
              {metadata.citationCount !== null ? (
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono tabular-nums text-base font-semibold text-blue-300">
                    {metadata.citationCount.toLocaleString()}
                  </span>
                  {metadata.citationSource && (
                    <span className="text-xs text-slate-400">
                      via{' '}
                      {metadata.citationSourceUrl ? (
                        <a
                          href={metadata.citationSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 underline decoration-blue-500/40 underline-offset-4"
                        >
                          <span>{metadata.citationSource}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        metadata.citationSource
                      )}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-slate-400 font-normal">
                  Not verifiable from indexed sources
                </span>
              )}
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs text-slate-400">Identifiers & Source</dt>
            <dd className="text-xs font-mono text-slate-300 space-y-1 break-all">
              {metadata.arxivId && <div>arXiv: {metadata.arxivId}</div>}
              {metadata.doi && <div>DOI: {metadata.doi}</div>}
              {!metadata.arxivId && !metadata.doi && (
                <div className="text-slate-400 font-sans truncate" title={analysis.sourceLabel}>
                  {analysis.sourceType === 'pdf' ? analysis.sourceLabel : 'Web Document'}
                </div>
              )}
            </dd>
          </div>
        </div>
      </section>

      {/* 2. Problem Statement & Abstract Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-7 flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-blue-400">
            <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">Problem Statement</h3>
          </div>
          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed tracking-[0.005em]">
            {analysis.problemStatement}
          </p>
        </section>

        <section className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-7 flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-purple-400">
            <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">Abstract Summary</h3>
          </div>
          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed tracking-[0.005em]">
            {analysis.abstractSummary}
          </p>
        </section>
      </div>

      {/* 3. Research Methodology */}
      <section
        id="methodology"
        className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-white">Research Methodology</h3>
          <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-4xl">
            {analysis.researchMethodology.overview}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 border-t border-slate-800/80 pt-6">
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-medium text-blue-400">Experimental & System Steps</h4>
            <ol className="divide-y divide-slate-800/70">
              {analysis.researchMethodology.steps.map((step, index) => (
                <li key={index} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3.5">
                  <span className="font-mono tabular-nums text-xs font-semibold text-purple-400 pt-0.5 shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <span className="text-sm text-slate-300 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-2.5 lg:border-l lg:border-slate-800/80 lg:pl-6">
            <h4 className="text-xs font-medium text-purple-400">Evaluation Setup</h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              {analysis.researchMethodology.evaluationSetup}
            </p>
          </div>
        </div>
      </section>

      {/* 4. Main Algorithms & Technical Concepts */}
      <section className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xl font-semibold text-white">
            Main Algorithms & Technical Concepts
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 border-t border-slate-800/80 pt-6">
          {analysis.algorithmsAndConcepts.map((concept, idx) => (
            <article key={idx} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="text-base font-semibold text-slate-100">{concept.name}</h4>
                <span className="text-xs font-mono text-blue-400 shrink-0">
                  {concept.category}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{concept.explanation}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. System Architecture Flowchart (Mermaid) */}
      <section
        id="architecture"
        className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8 space-y-5"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <GitBranch className="h-4 w-4 text-purple-400 shrink-0" aria-hidden="true" />
            <h3 className="text-xl font-semibold text-white">System Architecture Flowchart</h3>
          </div>
          <p className="text-sm text-slate-400">
            End-to-end execution flow illustrating how data and components interact in the proposed system.
          </p>
        </div>

        <MermaidDiagram chart={analysis.mermaidArchitecture} />
      </section>

      {/* 6. Key Findings & Conclusions */}
      <section className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
          <h3 className="text-xl font-semibold text-white">Key Findings & Conclusions</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 border-t border-slate-800/80 pt-6">
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-medium text-blue-400">Empirical & Technical Findings</h4>
            <ul className="divide-y divide-slate-800/70">
              {analysis.keyFindingsAndConclusions.findings.map((finding, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <span className="font-mono tabular-nums text-xs text-slate-500 pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm text-slate-200 leading-relaxed">{finding}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2.5 lg:border-l lg:border-slate-800/80 lg:pl-6">
            <h4 className="text-xs font-medium text-purple-400">Conclusions</h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              {analysis.keyFindingsAndConclusions.conclusions}
            </p>
          </div>
        </div>
      </section>

      {/* 7. Future Research: 3 Engineering Student Project Ideas */}
      <section id="projects" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Lightbulb className="h-4 w-4 text-purple-400 shrink-0" aria-hidden="true" />
              <h3 className="text-xl font-semibold text-white">
                Future Research: Engineering Student Project Ideas
              </h3>
            </div>
            <p className="text-sm text-slate-400">
              Three realistic capstone or semester projects you can build on top of this paper.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {analysis.futureProjects.map((project, idx) => (
            <article
              key={idx}
              className="rounded-xl border border-slate-800/90 bg-[#101726] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <p className="text-xs font-mono tabular-nums text-blue-400">
                  Project Idea 0{idx + 1}
                </p>
                <h4 className="text-lg font-semibold text-white leading-snug">
                  {project.title}
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed">{project.description}</p>
              </div>

              <div className="space-y-4 border-t border-slate-800/80 pt-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-400">Technology Stack</p>
                  <p className="text-xs font-mono text-purple-300 leading-relaxed">
                    {project.techStack.join(' · ')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-400">Possible Improvements</p>
                  <ul className="space-y-1.5">
                    {project.possibleImprovements.map((imp, impIdx) => (
                      <li
                        key={impIdx}
                        className="text-xs text-slate-300 leading-relaxed flex items-start gap-2"
                      >
                        <span className="text-blue-400 font-mono shrink-0">-</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
