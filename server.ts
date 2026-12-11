import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { fetchPaperFromUrl } from './server/paperFetcher.ts';
import { isPdfBuffer, UrlValidationError } from './server/security.ts';
import { analyzePaperWithGemini, GeminiAnalysisError } from './server/geminiAnalyzer.ts';
import { verifyCitationCount } from './server/citationVerifier.ts';
import type { PaperAnalysis } from './src/types/paper.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB max
    files: 1,
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post(
    '/api/analyze',
    (req, res, next) => {
      const contentType = req.headers['content-type'] || '';
      if (contentType.includes('multipart/form-data')) {
        upload.single('file')(req, res, (err) => {
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              res.status(413).json({ error: 'PDF file exceeds the 20 MB size limit.' });
              return;
            }
            res.status(400).json({ error: `File upload error: ${err.message}` });
            return;
          }
          if (err) {
            res.status(400).json({ error: 'Invalid file upload request.' });
            return;
          }
          next();
        });
        return;
      }
      next();
    },
    async (req, res) => {
      try {
        let sourceType: 'url' | 'pdf';
        let sourceLabel: string;
        let inferredArxivId: string | null = null;
        let geminiInput: { kind: 'pdf'; buffer: Buffer } | { kind: 'text'; text: string };

        if (req.file) {
          if (!isPdfBuffer(req.file.buffer)) {
            res.status(400).json({
              error: 'The uploaded file is not a valid PDF document. Please upload a valid .pdf file.',
            });
            return;
          }
          sourceType = 'pdf';
          sourceLabel = req.file.originalname || 'Uploaded Research Paper.pdf';
          geminiInput = { kind: 'pdf', buffer: req.file.buffer };
        } else {
          const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
          if (!rawUrl) {
            res.status(400).json({
              error: 'Please provide either a research paper URL or upload a PDF file.',
            });
            return;
          }

          const fetched = await fetchPaperFromUrl(rawUrl);
          sourceType = 'url';
          sourceLabel = fetched.resolvedUrl;
          inferredArxivId = fetched.arxivId;
          geminiInput =
            fetched.kind === 'pdf'
              ? { kind: 'pdf', buffer: fetched.buffer }
              : { kind: 'text', text: fetched.text };
        }

        const analysis = await analyzePaperWithGemini(geminiInput);
        const effectiveArxivId = analysis.metadata.arxivId || inferredArxivId;

        const citationVerification = await verifyCitationCount({
          title: analysis.paperTitle,
          doi: analysis.metadata.doi,
          arxivId: effectiveArxivId,
          publicationYear: analysis.metadata.publicationYear,
        });

        const payload: PaperAnalysis = {
          id: crypto.randomUUID(),
          analyzedAt: new Date().toISOString(),
          sourceType,
          sourceLabel,
          paperTitle: analysis.paperTitle,
          problemStatement: analysis.problemStatement,
          abstractSummary: analysis.abstractSummary,
          researchMethodology: analysis.researchMethodology,
          algorithmsAndConcepts: analysis.algorithmsAndConcepts,
          keyFindingsAndConclusions: analysis.keyFindingsAndConclusions,
          mermaidArchitecture: analysis.mermaidArchitecture,
          futureProjects: analysis.futureProjects,
          metadata: {
            authors: analysis.metadata.authors,
            publicationName: analysis.metadata.publicationName,
            publicationYear: analysis.metadata.publicationYear,
            doi: analysis.metadata.doi,
            arxivId: effectiveArxivId,
            citationCount: citationVerification.citationCount,
            citationSource: citationVerification.citationSource,
            citationSourceUrl: citationVerification.citationSourceUrl,
          },
        };

        res.json(payload);
      } catch (err) {
        if (err instanceof UrlValidationError) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
        if (err instanceof GeminiAnalysisError) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
        console.error('Unexpected /api/analyze error:', err);
        res.status(500).json({
          error: 'An unexpected error occurred while analyzing the paper. Please try again.',
        });
      }
    }
  );

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Research Paper Analyzer AI listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
