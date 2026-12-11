export interface PaperMetadata {
  authors: string[];
  publicationName: string;
  publicationYear: number | null;
  doi: string | null;
  arxivId: string | null;
  citationCount: number | null;
  citationSource: string | null;
  citationSourceUrl: string | null;
}

export interface AlgorithmConcept {
  name: string;
  category: string;
  explanation: string;
}

export interface ProjectIdea {
  title: string;
  description: string;
  techStack: string[];
  possibleImprovements: string[];
}

export interface ResearchMethodology {
  overview: string;
  steps: string[];
  evaluationSetup: string;
}

export interface KeyFindingsAndConclusions {
  findings: string[];
  conclusions: string;
}

export interface PaperAnalysis {
  id: string;
  analyzedAt: string;
  sourceType: 'url' | 'pdf';
  sourceLabel: string;
  paperTitle: string;
  problemStatement: string;
  abstractSummary: string;
  researchMethodology: ResearchMethodology;
  algorithmsAndConcepts: AlgorithmConcept[];
  keyFindingsAndConclusions: KeyFindingsAndConclusions;
  mermaidArchitecture: string;
  futureProjects: ProjectIdea[];
  metadata: PaperMetadata;
}
