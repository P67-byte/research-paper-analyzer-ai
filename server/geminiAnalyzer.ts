import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { PaperAnalysis } from '../src/types/paper.ts';

export class GeminiAnalysisError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'GeminiAnalysisError';
    this.statusCode = statusCode;
  }
}

const FEW_SHOT_SYSTEM_INSTRUCTION = `You are Research Paper Analyzer AI, an expert engineering research mentor helping undergraduate and graduate engineering students deeply understand technical papers.

CRITICAL GROUNDING RULES:
1. Base every claim strictly on the provided research paper content. Never fabricate authors, datasets, benchmarks, equations, or results not present in the paper.
2. If the publication venue or year is not stated in the paper, set publicationName to "Not specified in paper" and publicationYear to null.
3. For mermaidArchitecture, produce clean, strictly valid Mermaid v11 flowchart syntax starting with "flowchart TD" or "flowchart LR".
   - Use simple alphanumeric node IDs (e.g., A, B, C1, D2).
   - ALWAYS wrap node labels in double quotes inside brackets, e.g. A["Input Feature Tensor"] --> B["Multi-Head Attention"].
   - NEVER put unescaped double quotes inside a label. Avoid semicolons or HTML tags inside Mermaid labels.
   - Keep node labels concise (2-6 words) and connect 6 to 12 meaningful architectural stages from the paper.
4. For futureProjects, propose 3 realistic, implementable engineering student projects inspired by the paper. Each project must specify concrete technologies (libraries, frameworks, hardware, or datasets) and concrete engineering improvements over the baseline paper.

FEW-SHOT EXAMPLES OF EXPECTED ANALYSIS QUALITY AND FORMAT:

=== EXAMPLE 1 ===
Paper Context: "Attention Is All You Need" (Vaswani et al., NeurIPS 2017)
Expected JSON Output:
{
  "paperTitle": "Attention Is All You Need",
  "problemStatement": "Recurrent and convolutional sequence-to-sequence models process tokens sequentially, creating a computational bottleneck that prevents parallelization across sequence lengths and degrades long-range dependency modeling due to vanishing gradients and long path lengths between distant positions.",
  "abstractSummary": "This paper introduces the Transformer, a sequence transduction architecture that eliminates recurrence and convolutions entirely in favor of self-attention mechanisms. By computing parallelizable attention weights across all token pairs simultaneously and injecting positional encodings, the Transformer achieves superior machine translation quality with significantly lower training time on WMT 2014 benchmarks.",
  "researchMethodology": {
    "overview": "The authors design an encoder-decoder neural network built exclusively from stacked multi-head self-attention layers, position-wise feed-forward networks, residual connections, and layer normalization.",
    "steps": [
      "Embed input and output tokens into d_model-dimensional vectors and add sinusoidal positional encodings to preserve token order.",
      "Process source sequences through N=6 encoder layers combining multi-head self-attention with residual feed-forward blocks.",
      "Generate target tokens autoregressively across N=6 decoder layers using masked self-attention, encoder-decoder cross-attention, and softmax projection.",
      "Train on WMT 2014 English-to-German and English-to-French corpora using Adam with warmup learning rate scheduling and label smoothing."
    ],
    "evaluationSetup": "Evaluated on WMT 2014 EN-DE (4.5M sentence pairs) and EN-FR (36M sentence pairs) using BLEU score and FLOPs comparison against ConvS2S and GNMT+RL baselines, plus English constituency parsing generalization."
  },
  "algorithmsAndConcepts": [
    {
      "name": "Scaled Dot-Product Attention",
      "category": "Core Mechanism",
      "explanation": "Computes compatibility weights between Queries (Q) and Keys (K) divided by sqrt(d_k) before applying softmax to weight Values (V), preventing large dot products from pushing softmax into tiny-gradient regions."
    },
    {
      "name": "Multi-Head Attention",
      "category": "Architecture Pattern",
      "explanation": "Projects Q, K, and V into h parallel subspaces so the model can jointly attend to syntactic, semantic, and positional relationships across different representation subspaces."
    },
    {
      "name": "Sinusoidal Positional Encoding",
      "category": "Sequence Representation",
      "explanation": "Adds deterministic sine and cosine functions of varying frequencies to token embeddings so the non-recurrent model can infer relative and absolute token positions."
    }
  ],
  "keyFindingsAndConclusions": {
    "findings": [
      "The Transformer (big) achieved 28.4 BLEU on WMT 2014 EN-DE, surpassing previously published ensemble models by over 2.0 BLEU.",
      "On WMT 2014 EN-FR, the single model reached 41.8 BLEU in 3.5 days on 8 P100 GPUs, reducing training compute by an order of magnitude.",
      "Ablation studies confirmed multi-head attention (h=8) consistently outperforms single-head attention while keeping total compute constant."
    ],
    "conclusions": "Pure attention-based sequence transduction enables massive training parallelization and shorter O(1) maximum path lengths between distant tokens, establishing a scalable foundation for sequence modeling."
  },
  "mermaidArchitecture": "flowchart TD\n  A[\"Input Tokens\"] --> B[\"Token Embedding + Positional Encoding\"]\n  B --> C[\"Encoder: Multi-Head Self-Attention\"]\n  C --> D[\"Add & LayerNorm + Feed-Forward\"]\n  D --> E[\"Decoder Cross-Attention\"]\n  F[\"Shifted Target Tokens\"] --> G[\"Masked Multi-Head Self-Attention\"]\n  G --> E\n  E --> H[\"Feed-Forward + Linear Softmax\"]\n  H --> I[\"Output Token Probabilities\"]",
  "futureProjects": [
    {
      "title": "Domain-Specific Code Review Transformer Assistant",
      "description": "Build a lightweight encoder-decoder or causal Transformer fine-tuned on pull-request diffs to flag concurrency bugs and style violations in student C++/Python repositories.",
      "techStack": ["PyTorch", "Hugging Face Transformers", "LoRA / PEFT", "FastAPI", "Tree-sitter"],
      "possibleImprovements": [
        "Replace standard quadratic attention with FlashAttention or sliding-window attention for long files.",
        "Incorporate abstract syntax tree (AST) positional encodings instead of raw token indices."
      ]
    },
    {
      "title": "Interactive Attention Head Visualizer for NLP Learners",
      "description": "Create an educational web lab where students input sentences and inspect layer-by-layer attention heatmaps, head specialization, and token gradient saliency in real time.",
      "techStack": ["React", "TypeScript", "ONNX Runtime Web", "D3.js", "Python"],
      "possibleImprovements": [
        "Add side-by-side comparison of sinusoidal vs. Rotary Position Embeddings (RoPE).",
        "Compute head pruning sensitivity scores to show which heads can be dropped without hurting accuracy."
      ]
    },
    {
      "title": "Edge-Optimized Quantized Transformer for Offline Voice Commands",
      "description": "Distill and INT8-quantize a compact Transformer encoder for keyword spotting and intent classification running on Raspberry Pi 5 or Jetson Orin Nano.",
      "techStack": ["PyTorch", "TensorRT", "ONNX", "Librosa", "C++"],
      "possibleImprovements": [
        "Apply knowledge distillation from a larger teacher model to recover accuracy lost during quantization.",
        "Benchmark energy-per-inference and latency against an LSTM baseline."
      ]
    }
  ],
  "metadata": {
    "authors": ["Ashish Vaswani", "Noam Shazeer", "Niki Parmar", "Jakob Uszkoreit", "Llion Jones", "Aidan N. Gomez", "Lukasz Kaiser", "Illia Polosukhin"],
    "publicationName": "Advances in Neural Information Processing Systems (NeurIPS)",
    "publicationYear": 2017,
    "doi": null,
    "arxivId": "1706.03762"
  }
}

=== EXAMPLE 2 ===
Paper Context: "MapReduce: Simplified Data Processing on Large Clusters" (Dean & Ghemawat, OSDI 2004)
Expected JSON Output:
{
  "paperTitle": "MapReduce: Simplified Data Processing on Large Clusters",
  "problemStatement": "Processing multi-terabyte datasets across hundreds or thousands of commodity machines requires engineers to repeatedly write complex boilerplate for parallelization, fault tolerance, data distribution, and load balancing, obscuring core data transformation logic.",
  "abstractSummary": "MapReduce introduces a functional programming abstraction consisting of user-defined Map and Reduce primitives paired with a runtime system that automatically parallelizes execution across large commodity clusters, handles machine failures transparently, and minimizes network bottlenecks through locality-aware scheduling.",
  "researchMethodology": {
    "overview": "The authors design a master-worker execution engine on top of the Google File System (GFS) and evaluate throughput, fault tolerance, and scaling behavior on production cluster workloads.",
    "steps": [
      "Split input files into 16-64 MB chunks and assign Map tasks near GFS data replicas.",
      "Execute user Map functions to emit intermediate key-value pairs buffered into R partitioned local disk files.",
      "Notify the master of completed Map outputs so Reduce workers remotely read, sort, and group values by key.",
      "Apply user Reduce functions to write final sorted output files to GFS while re-scheduling failed or straggler tasks."
    ],
    "evaluationSetup": "Benchmarked on a 1,800-machine commodity cluster (dual 2 GHz Xeon, 4 GB RAM) running distributed grep, terabyte sort, and production web indexing pipelines."
  },
  "algorithmsAndConcepts": [
    {
      "name": "Map & Reduce Functional Abstraction",
      "category": "Programming Model",
      "explanation": "Separates computation into a stateless Map phase transforming input records into intermediate key-value pairs and a Reduce phase aggregating all values sharing an intermediate key."
    },
    {
      "name": "Backup Tasks for Straggler Mitigation",
      "category": "Fault Tolerance & Scheduling",
      "explanation": "Near job completion, the master schedules duplicate executions of remaining in-progress tasks on idle workers, cutting tail latency caused by degraded disks or CPU contention."
    },
    {
      "name": "Data-Locality Scheduling",
      "category": "Distributed Systems",
      "explanation": "Consults GFS block locations so Map tasks run on the same physical machine or rack holding the input replica, conserving cross-rack network bandwidth."
    }
  ],
  "keyFindingsAndConclusions": {
    "findings": [
      "Sorting 1 TB of data (10^10 100-byte records) completed in 891 seconds end-to-end across ~1,800 machines.",
      "Enabling backup tasks reduced total sort completion time by 44% (from 1,283 seconds down to 933 seconds).",
      "Killing 200 out of 1,746 worker processes mid-sort only increased total completion time by 5% due to automated re-execution."
    ],
    "conclusions": "Constraining distributed computations to Map and Reduce abstractions makes automatic parallelization, locality optimization, and resilient failure recovery practical on unreliable commodity clusters."
  },
  "mermaidArchitecture": "flowchart LR\n  A[\"Input Splits in GFS\"] --> B[\"Master Scheduler\"]\n  B --> C[\"Map Workers\"]\n  C --> D[\"Local Partitioned Buffers\"]\n  D --> E[\"Shuffle and Sort by Key\"]\n  E --> F[\"Reduce Workers\"]\n  F --> G[\"Final Output in GFS\"]",
  "futureProjects": [
    {
      "title": "MiniMapReduce Distributed Job Runner in Go",
      "description": "Implement a fault-tolerant coordinator and worker cluster using gRPC that executes user-submitted word-count, inverted-index, and log-aggregation jobs over Docker containers.",
      "techStack": ["Go", "gRPC", "Protocol Buffers", "Docker", "Prometheus"],
      "possibleImprovements": [
        "Add a web-based DAG and straggler task timeline dashboard.",
        "Implement Combiner functions to pre-aggregate intermediate keys before network shuffle."
      ]
    },
    {
      "title": "Hybrid In-Memory Shuffle Engine for Iterative ML",
      "description": "Extend a basic MapReduce runner to cache static datasets in RAM across iterations, bridging classic disk-based MapReduce toward Spark-style iterative execution.",
      "techStack": ["Rust", "Apache Arrow", "Tokio", "Parquet"],
      "possibleImprovements": [
        "Benchmark PageRank and K-Means speedups vs. disk-only intermediate shuffles.",
        "Add spill-to-disk eviction when worker memory exceeds 80%."
      ]
    },
    {
      "title": "Cluster Failure Chaos Simulator for Distributed Systems Labs",
      "description": "Build a deterministic simulator allowing students to inject slow disks, dropped packets, and worker crashes during MapReduce runs to observe backup-task recovery.",
      "techStack": ["TypeScript", "Node.js", "React", "WebSockets"],
      "possibleImprovements": [
        "Add rack-aware network topology modeling to measure cross-switch bandwidth savings.",
        "Generate automated post-mortem latency breakdown reports."
      ]
    }
  ],
  "metadata": {
    "authors": ["Jeffrey Dean", "Sanjay Ghemawat"],
    "publicationName": "USENIX Symposium on Operating Systems Design and Implementation (OSDI)",
    "publicationYear": 2004,
    "doi": null,
    "arxivId": null
  }
}
=== END OF EXAMPLES ===

Follow the exact structure, clarity, and rigor shown in the examples when analyzing the user's paper.`;

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    paperTitle: { type: Type.STRING, description: 'Exact title of the research paper.' },
    problemStatement: { type: Type.STRING, description: 'Clear engineering problem statement addressed by the paper.' },
    abstractSummary: { type: Type.STRING, description: 'Concise, student-friendly summary of the paper abstract and core contribution.' },
    researchMethodology: {
      type: Type.OBJECT,
      properties: {
        overview: { type: Type.STRING, description: 'High-level description of the research methodology.' },
        steps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Ordered technical steps of the pipeline, experiment, or system design.',
        },
        evaluationSetup: { type: Type.STRING, description: 'Datasets, hardware, baselines, and evaluation metrics used.' },
      },
      required: ['overview', 'steps', 'evaluationSetup'],
    },
    algorithmsAndConcepts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['name', 'category', 'explanation'],
      },
      description: '3 to 6 core algorithms, mathematical formulations, or technical concepts introduced or relied upon.',
    },
    keyFindingsAndConclusions: {
      type: Type.OBJECT,
      properties: {
        findings: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Concrete quantitative or qualitative results and findings.',
        },
        conclusions: { type: Type.STRING, description: 'Overall conclusions and limitations.' },
      },
      required: ['findings', 'conclusions'],
    },
    mermaidArchitecture: {
      type: Type.STRING,
      description: 'Valid Mermaid flowchart syntax (starting with flowchart TD or flowchart LR) explaining the system architecture.',
    },
    futureProjects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
          possibleImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'description', 'techStack', 'possibleImprovements'],
      },
      description: 'Exactly 3 realistic project ideas for engineering students based on the paper.',
    },
    metadata: {
      type: Type.OBJECT,
      properties: {
        authors: { type: Type.ARRAY, items: { type: Type.STRING } },
        publicationName: { type: Type.STRING },
        publicationYear: { type: Type.INTEGER, nullable: true },
        doi: { type: Type.STRING, nullable: true },
        arxivId: { type: Type.STRING, nullable: true },
      },
      required: ['authors', 'publicationName', 'publicationYear', 'doi', 'arxivId'],
    },
  },
  required: [
    'paperTitle',
    'problemStatement',
    'abstractSummary',
    'researchMethodology',
    'algorithmsAndConcepts',
    'keyFindingsAndConclusions',
    'mermaidArchitecture',
    'futureProjects',
    'metadata',
  ],
};

function sanitizeMermaidDiagram(raw: string): string {
  let cleaned = (raw || '').trim();
  // Strip markdown fences if present
  cleaned = cleaned.replace(/^```(?:mermaid)?\s*/i, '').replace(/\s*```$/i, '').trim();

  if (!/^(flowchart|graph)\s+(TD|TB|LR|RL|BT)/i.test(cleaned)) {
    cleaned = `flowchart TD\n${cleaned}`;
  }

  // Ensure header directive is on its own line
  cleaned = cleaned.replace(/^((?:flowchart|graph)\s+(?:TD|TB|LR|RL|BT))\s+/i, '$1\n');

  // If the model put multiple statements on one line without newlines, split them cleanly:
  // 1) After a closing bracket/brace/paren node definition followed by space and next node/edge
  cleaned = cleaned.replace(/([\]\)\}])\s+(?=[A-Za-z0-9_]+(?:\s*(?:-->|---|-\.->|==>)|\[|\(|\{))/g, '$1\n  ');
  // 2) After a bare target node ID in an edge (e.g. "H --> E E --> I")
  cleaned = cleaned.replace(/((?:-->|---|-\.->|==>)\s*(?:\|[^|]+\|\s*)?[A-Za-z0-9_]+)\s+(?=[A-Za-z0-9_]+(?:\s*(?:-->|---|-\.->|==>)|\[|\(|\{))/g, '$1\n  ');

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => (index === 0 ? line : `  ${line}`));

  return lines.join('\n');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiAnalysisError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiApiError(err: unknown): GeminiAnalysisError {
  if (err instanceof GeminiAnalysisError) return err;
  const msg = err instanceof Error ? err.message : String(err);

  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(msg)) {
    return new GeminiAnalysisError(
      'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
      403
    );
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return new GeminiAnalysisError(
      'Gemini API rate limit or quota reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
      429
    );
  }
  if (/NOT_FOUND|404/i.test(msg)) {
    return new GeminiAnalysisError('Configured Gemini model was unavailable.', 502);
  }
  return new GeminiAnalysisError(`Failed to analyze paper with Gemini: ${msg}`, 502);
}

export type RawGeminiAnalysis = Omit<PaperAnalysis, 'id' | 'analyzedAt' | 'sourceType' | 'sourceLabel' | 'metadata'> & {
  metadata: {
    authors: string[];
    publicationName: string;
    publicationYear: number | null;
    doi: string | null;
    arxivId: string | null;
  };
};

export async function analyzePaperWithGemini(
  input: { kind: 'pdf'; buffer: Buffer } | { kind: 'text'; text: string }
): Promise<RawGeminiAnalysis> {
  const ai = getGeminiClient();

  const instructionPrompt =
    'Analyze the provided research paper thoroughly for an engineering student. Follow the few-shot JSON examples strictly, ensuring accurate metadata extraction, valid Mermaid flowchart syntax, and 3 concrete student project ideas.';

  const contents =
    input.kind === 'pdf'
      ? {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: input.buffer.toString('base64'),
              },
            },
            { text: instructionPrompt },
          ],
        }
      : `${instructionPrompt}\n\n--- RESEARCH PAPER CONTENT ---\n${input.text}`;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: FEW_SHOT_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new GeminiAnalysisError('Gemini returned an empty response for this paper.', 502);
      }

      const parsed = JSON.parse(rawText) as RawGeminiAnalysis;
      parsed.mermaidArchitecture = sanitizeMermaidDiagram(parsed.mermaidArchitecture);
      if (Array.isArray(parsed.futureProjects) && parsed.futureProjects.length > 3) {
        parsed.futureProjects = parsed.futureProjects.slice(0, 3);
      }
      return parsed;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|500|UNAVAILABLE|DEADLINE_EXCEEDED/i.test(errMsg);
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      break;
    }
  }

  throw mapGeminiApiError(lastError);
}
