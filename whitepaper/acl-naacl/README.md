# ShudhVaani ACL/NAACL Paper

This folder contains the LaTeX source for submitting to ACL, NAACL, or EMNLP conferences.

## Paper Details

- **Title**: ShudhVaani: Privacy-First Real-Time Offensive Content Filtering for Indian Languages in Browser-Based Media
- **Target Venues**: ACL 2026, NAACL 2026, EMNLP 2026
- **Format**: ACL 2024 style (8 pages + references)

## Files

```
acl-naacl/
├── shudhvaani-acl.tex    # Main LaTeX source
├── references.bib         # BibTeX references
├── README.md              # This file
└── figures/               # Place figures here
    └── architecture.pdf   # System architecture diagram
```

## Required Style Files

Download the official ACL style files:

### Option 1: GitHub
```bash
git clone https://github.com/acl-org/acl-style-files.git
cp acl-style-files/latex/acl2024.sty .
cp acl-style-files/latex/acl_natbib.bst .
```

### Option 2: Overleaf
Use the official Overleaf template:
https://www.overleaf.com/latex/templates/association-for-computational-linguistics-acl-conference/jvxskxpnznfj

## Compilation

### Local Compilation
```bash
# Compile with pdflatex + bibtex
pdflatex shudhvaani-acl
bibtex shudhvaani-acl
pdflatex shudhvaani-acl
pdflatex shudhvaani-acl
```

### Overleaf
1. Create new project from ACL template
2. Upload `shudhvaani-acl.tex` and `references.bib`
3. Add figures to `figures/` folder
4. Compile

## Figures to Create

1. **architecture.pdf** - System architecture diagram showing:
   - Browser tab with media content
   - Content script for audio capture
   - Offscreen document with detection pipeline
   - Service worker for state management

2. **detection-pipeline.pdf** - Detection pipeline stages:
   - Speech recognition → Keyword matching → Context classification → Tone analysis

3. **results-chart.pdf** - Performance comparison chart

## Submission Checklist

- [ ] Download latest ACL style files
- [ ] Create architecture figure
- [ ] Fill in actual experimental results
- [ ] Add all co-author information (camera-ready)
- [ ] Check page limit (8 pages + references)
- [ ] Add Limitations section
- [ ] Add Ethics Statement (optional but recommended)
- [ ] Verify all DOIs in references
- [ ] Run spell check
- [ ] Submit supplementary materials (code, data)

## Conference Deadlines (Typical)

| Conference | Abstract | Full Paper | Notification |
|------------|----------|------------|--------------|
| ACL 2026 | Feb 2026 | Feb 2026 | May 2026 |
| NAACL 2026 | Dec 2025 | Dec 2025 | Mar 2026 |
| EMNLP 2026 | Jun 2026 | Jun 2026 | Sep 2026 |

## Style Requirements

- 8 pages maximum (excluding references and appendices)
- Limitations section required (after conclusion, before references)
- Ethics statement recommended
- Anonymous submission (no author names)
- Use dark blue (#000099) for hyperlinks
- Include DOIs for all references when available

## Contact

For questions about the paper, contact the corresponding author.
