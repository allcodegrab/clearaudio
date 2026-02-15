# ShudhVaani Paper Figures

This folder contains Mermaid diagram source files for the paper figures.

## Mermaid Diagrams

| File | Description | Type |
|------|-------------|------|
| `architecture.mmd` | System architecture overview | Flowchart |
| `detection-pipeline.mmd` | 4-stage detection pipeline | Flowchart |
| `results-comparison.mmd` | F1 score comparison with baselines | Bar Chart |
| `per-language-performance.mmd` | Performance by language | Line Chart |
| `latency-breakdown.mmd` | Latency distribution | Pie Chart |
| `ablation-study.mmd` | Ablation study results | Bar Chart |
| `wordlist-distribution.mmd` | Word list by category | Pie Chart |
| `language-coverage.mmd` | Terms per language | Bar Chart |

## Rendering Options

### Option 1: Mermaid Live Editor (Recommended)
1. Go to https://mermaid.live/
2. Paste the `.mmd` file content
3. Export as SVG or PNG
4. Convert to PDF for LaTeX

### Option 2: Mermaid CLI
```bash
# Install
npm install -g @mermaid-js/mermaid-cli

# Render to PNG
mmdc -i architecture.mmd -o architecture.png -w 1200

# Render to SVG
mmdc -i architecture.mmd -o architecture.svg

# Render to PDF
mmdc -i architecture.mmd -o architecture.pdf
```

### Option 3: VS Code Extension
1. Install "Markdown Preview Mermaid Support" extension
2. Open `.mmd` file
3. Use "Markdown: Open Preview" to view
4. Screenshot or use export plugin

### Option 4: GitHub/GitLab
Both platforms render Mermaid in markdown:
```markdown
```mermaid
(paste diagram code here)
```
```

## Converting to PDF for LaTeX

For academic papers, PDF format is preferred:

```bash
# Using Inkscape (SVG to PDF)
inkscape architecture.svg --export-pdf=architecture.pdf

# Using ImageMagick (PNG to PDF)
convert architecture.png architecture.pdf

# Using pdftocairo
pdftocairo -pdf architecture.svg architecture.pdf
```

## Diagram Previews

### 1. System Architecture (`architecture.mmd`)
```mermaid
flowchart TB
    subgraph BrowserTab["Browser Tab"]
        Media["Video/Audio Content"]
        ContentScript["Content Script"]
    end
    subgraph ServiceWorker["Service Worker"]
        MessageRouter["Message Router"]
    end
    subgraph OffscreenDoc["Offscreen Document"]
        DetectionEngine["Detection Engine"]
    end
    Media --> ContentScript --> MessageRouter --> DetectionEngine
```

### 2. Detection Pipeline (`detection-pipeline.mmd`)
```mermaid
flowchart LR
    Audio["Audio"] --> Whisper["Whisper STT"]
    Whisper --> Keywords["Keyword Matcher"]
    Keywords --> Context["Context Classifier"]
    Context --> Tone["Tone Analyzer"]
    Tone --> Decision["Decision"]
```

### 3. Results Comparison (`results-comparison.mmd`)
Shows bar chart comparing F1 scores:
- Keyword-only: 79.2%
- Cloud STT + Keywords: 80.3%
- mBERT: 81.9%
- IndicBERT: 86.2%
- **ShudhVaani: 89.9%**

### 4. Per-Language Performance (`per-language-performance.mmd`)
Shows line chart with Precision, Recall, F1 for each language.

### 5. Latency Breakdown (`latency-breakdown.mmd`)
Pie chart showing time distribution:
- Whisper STT: 145ms (65%)
- Context Classification: 42ms (19%)
- Tone Analysis: 15ms (7%)
- Audio Preprocessing: 12ms (5%)
- Keyword Matching: 8ms (4%)

## Color Scheme

Diagrams use the ShudhVaani brand colors:
- Primary: `#4F46E5` (Indigo)
- Secondary: `#6366F1` (Light Indigo)
- Accent: `#10B981` (Emerald)
- Warning: `#F59E0B` (Amber)
- Error: `#EF4444` (Red)

## For Academic Papers

When including in LaTeX:
```latex
\begin{figure}[t]
    \centering
    \includegraphics[width=\columnwidth]{figures/architecture.pdf}
    \caption{System architecture of ShudhVaani.}
    \label{fig:architecture}
\end{figure}
```

## Tips for High-Quality Output

1. **Resolution**: Export at 2x or 300 DPI for print
2. **Font**: Ensure fonts are embedded in PDF
3. **Colors**: Use grayscale-friendly colors (check accessibility)
4. **Size**: Keep width ≤ column width (typically 3.3" for ACL)
