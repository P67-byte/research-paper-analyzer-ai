import type { PaperAnalysis } from '../types/paper.ts';

function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'research-paper-analysis';
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadAnalysisAsJson(analysis: PaperAnalysis): void {
  const filename = `${slugifyTitle(analysis.paperTitle)}-analysis.json`;
  const formatted = JSON.stringify(analysis, null, 2);
  triggerFileDownload(filename, formatted, 'application/json;charset=utf-8');
}

export function downloadAnalysisAsTxt(analysis: PaperAnalysis): void {
  const filename = `${slugifyTitle(analysis.paperTitle)}-analysis.txt`;
  const { metadata } = analysis;
  const citationLine =
    metadata.citationCount !== null
      ? `${metadata.citationCount.toLocaleString()} (Verified via ${metadata.citationSource}${metadata.citationSourceUrl ? ` - ${metadata.citationSourceUrl}` : ''})`
      : 'Not verifiable from indexed sources';

  const lines: string[] = [
    '====================================================================',
    'RESEARCH PAPER ANALYZER AI - ENGINEERING STUDY BRIEF',
    '====================================================================',
    '',
    `Paper Title:       ${analysis.paperTitle}`,
    `Authors:           ${metadata.authors.length > 0 ? metadata.authors.join(', ') : 'Not specified'}`,
    `Publication:       ${metadata.publicationName || 'Not specified'}`,
    `Publication Year:  ${metadata.publicationYear ?? 'Not specified'}`,
    `Citation Count:    ${citationLine}`,
    ...(metadata.doi ? [`DOI:               ${metadata.doi}`] : []),
    ...(metadata.arxivId ? [`arXiv ID:          ${metadata.arxivId}`] : []),
    `Source:            ${analysis.sourceLabel}`,
    `Analyzed At:       ${new Date(analysis.analyzedAt).toUTCString()}`,
    '',
    '--------------------------------------------------------------------',
    '1. PROBLEM STATEMENT',
    '--------------------------------------------------------------------',
    analysis.problemStatement,
    '',
    '--------------------------------------------------------------------',
    '2. ABSTRACT SUMMARY',
    '--------------------------------------------------------------------',
    analysis.abstractSummary,
    '',
    '--------------------------------------------------------------------',
    '3. RESEARCH METHODOLOGY',
    '--------------------------------------------------------------------',
    analysis.researchMethodology.overview,
    '',
    'Methodology Steps:',
    ...analysis.researchMethodology.steps.map((step, idx) => `  ${idx + 1}. ${step}`),
    '',
    `Evaluation Setup: ${analysis.researchMethodology.evaluationSetup}`,
    '',
    '--------------------------------------------------------------------',
    '4. MAIN ALGORITHMS & TECHNICAL CONCEPTS',
    '--------------------------------------------------------------------',
    ...analysis.algorithmsAndConcepts.flatMap((item, idx) => [
      `${idx + 1}. ${item.name} [${item.category}]`,
      `   ${item.explanation}`,
      '',
    ]),
    '--------------------------------------------------------------------',
    '5. SYSTEM ARCHITECTURE (MERMAID FLOWCHART)',
    '--------------------------------------------------------------------',
    analysis.mermaidArchitecture,
    '',
    '--------------------------------------------------------------------',
    '6. KEY FINDINGS & CONCLUSIONS',
    '--------------------------------------------------------------------',
    'Key Findings:',
    ...analysis.keyFindingsAndConclusions.findings.map((f, idx) => `  - (${idx + 1}) ${f}`),
    '',
    `Conclusions: ${analysis.keyFindingsAndConclusions.conclusions}`,
    '',
    '--------------------------------------------------------------------',
    '7. FUTURE RESEARCH: STUDENT ENGINEERING PROJECT IDEAS',
    '--------------------------------------------------------------------',
    ...analysis.futureProjects.flatMap((proj, idx) => [
      `Project ${idx + 1}: ${proj.title}`,
      `Description: ${proj.description}`,
      `Tech Stack:  ${proj.techStack.join(', ')}`,
      'Possible Improvements:',
      ...proj.possibleImprovements.map((imp) => `  * ${imp}`),
      '',
    ]),
  ];

  triggerFileDownload(filename, lines.join('\n'), 'text/plain;charset=utf-8');
}
