# ShudhVaani arXiv Preprint

This folder contains the LaTeX source for submitting to arXiv as a preprint.

## Paper Details

- **Title**: ShudhVaani: Privacy-First Real-Time Offensive Content Filtering for Indian Languages in Browser-Based Media
- **Target**: arXiv.org
- **Categories**: cs.CL (Computation and Language), cs.HC (Human-Computer Interaction)
- **Format**: Standard article class (flexible formatting)

## Files

```
arxiv/
├── shudhvaani-arxiv.tex   # Main LaTeX source
├── references.bib          # BibTeX references
├── README.md               # This file
└── figures/                # Place figures here
    ├── architecture.pdf    # System architecture
    └── results.pdf         # Performance charts
```

## arXiv Submission Guidelines

### Recommended Categories

**Primary**: `cs.CL` (Computation and Language)
- Covers NLP, speech processing, multilingual systems

**Cross-list**: `cs.HC` (Human-Computer Interaction)
- Covers user-facing applications, browser extensions

### File Requirements

1. All source files (.tex, .bib, figures)
2. Single top-level .tex file
3. PDF figures (not PNG/JPG for line art)
4. Include all custom .sty files if used

## Compilation

### Local Compilation
```bash
# Standard pdflatex + bibtex
pdflatex shudhvaani-arxiv
bibtex shudhvaani-arxiv
pdflatex shudhvaani-arxiv
pdflatex shudhvaani-arxiv
```

### Overleaf
1. Create new blank project
2. Upload all files
3. Set `shudhvaani-arxiv.tex` as main document
4. Compile with pdfLaTeX

## Preparing for arXiv Submission

### Step 1: Compile Locally
Ensure the paper compiles without errors locally.

### Step 2: Create Submission Package
```bash
# Create submission directory
mkdir arxiv-submission
cp shudhvaani-arxiv.tex arxiv-submission/
cp references.bib arxiv-submission/
cp -r figures/ arxiv-submission/

# Create tarball
cd arxiv-submission
tar -czvf ../shudhvaani-arxiv.tar.gz *
```

### Step 3: Submit to arXiv
1. Go to https://arxiv.org/submit
2. Log in (create account if needed)
3. Select category: `cs.CL`
4. Upload tarball
5. Enter metadata (title, abstract, authors)
6. Add cross-list: `cs.HC`
7. Submit

## Metadata Template

**Title**:
ShudhVaani: Privacy-First Real-Time Offensive Content Filtering for Indian Languages in Browser-Based Media

**Abstract**:
We present ShudhVaani (Pure Voice), a privacy-preserving browser extension for real-time detection and filtering of offensive audio content in Indian languages. Unlike existing cloud-based solutions, ShudhVaani operates entirely offline using on-device machine learning. Our system addresses India-specific content harms including casteism, communalism, and sexism across 10+ languages. We introduce a multi-modal detection pipeline combining multilingual speech recognition, context-aware keyword matching, transformer-based classification, and audio-based tone analysis. Deployed as a Chrome extension, ShudhVaani achieves <500ms latency with 92.3% precision and 87.6% recall. We release our code, word lists, and evaluation datasets as open-source resources.

**Comments**:
15 pages, 6 tables, 2 figures. Code and data available at https://github.com/shudhvaani/shudhvaani

**ACM-class**:
I.2.7; H.5.2; I.5.4

**Keywords**:
content moderation, hate speech detection, Indian languages, privacy-preserving machine learning, browser extension, multilingual NLP, code-mixing

## Differences from ACL Version

| Aspect | ACL/NAACL | arXiv |
|--------|-----------|-------|
| Page limit | 8 + refs | Unlimited |
| Anonymity | Required | Authors shown |
| Format | ACL style | Standard article |
| Review | Peer-reviewed | No review |
| Publication time | 3-6 months | 1-2 days |

## Benefits of arXiv Preprint

1. **Priority**: Establishes publication date for citations
2. **Visibility**: Immediate access to research community
3. **Citations**: Can accumulate citations before peer review
4. **O-1 Visa**: Demonstrates scholarly output (with citations)
5. **Feedback**: Early feedback from community

## Timeline Strategy

1. **Now**: Submit to arXiv (immediate visibility)
2. **Dec 2025**: Submit to NAACL 2026 (deadline)
3. **Mar 2026**: NAACL notification
4. **Jul 2026**: Camera-ready / submit to ACL if rejected

## Updating the Preprint

After peer review or improvements:
```bash
# arXiv allows version updates
# Submit revised version with v2, v3, etc.
```

## Contact

For questions, contact the corresponding author.
