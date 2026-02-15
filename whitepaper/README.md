# ShudhVaani Whitepaper

This folder contains academic paper versions of ShudhVaani for publication and O-1 visa purposes.

## Folder Structure

```
whitepaper/
├── README.md                    # This file
├── acl-naacl/                   # ACL/NAACL/EMNLP submission
│   ├── shudhvaani-acl.tex       # Main LaTeX source
│   ├── references.bib           # BibTeX references
│   └── README.md                # Compilation instructions
├── arxiv/                       # arXiv preprint
│   ├── shudhvaani-arxiv.tex     # Main LaTeX source
│   ├── references.bib           # BibTeX references
│   └── README.md                # Submission instructions
├── figures/                     # Shared figures
│   └── (add PDF figures here)
├── tables/                      # Data tables
│   └── (add CSV/data files here)
└── supplementary/               # Supplementary materials
    └── (add code, datasets here)
```

## Paper Versions

### 1. ACL/NAACL Version (`acl-naacl/`)

**Target Venues**:
- ACL 2026 (July 2026, Vienna)
- NAACL 2026 (April 2026)
- EMNLP 2026 (October 2026)

**Format**: 8 pages + unlimited references, ACL style

**Status**: Draft ready, needs figures and final results

### 2. arXiv Version (`arxiv/`)

**Target**: arXiv.org (cs.CL, cs.HC)

**Format**: Unlimited pages, standard article class

**Status**: Draft ready, needs figures

## Key Contributions (for O-1 Visa)

This paper demonstrates **extraordinary ability** through:

1. **Novel System**: First privacy-first, offline content moderation for Indian languages
2. **Technical Innovation**: Multi-modal detection combining STT, NLP, and audio analysis
3. **Dataset Creation**: 5,000+ term word lists across 6 languages
4. **Evaluation**: Comprehensive benchmarking with 92.3% precision
5. **Open Source**: Complete code and data release

## Publication Strategy

| Step | Venue | Timeline | Purpose |
|------|-------|----------|---------|
| 1 | arXiv | Now | Establish priority, start citations |
| 2 | NAACL 2026 | Dec 2025 deadline | Peer-reviewed publication |
| 3 | ACL 2026 | Feb 2026 deadline | Backup if NAACL rejected |
| 4 | Journal | Post-conference | Extended version |

## O-1 Visa Evidence

This publication contributes to O-1 visa criteria:

| Criterion | Evidence from Paper |
|-----------|---------------------|
| **Scholarly Articles** | ACL/NAACL publication (A* venue) |
| **Original Contribution** | Novel privacy-first architecture |
| **Critical Role** | Lead author, open-source project |
| **Recognition** | Citations, conference presentation |

## Figures Needed

Create these figures for the paper:

1. **architecture.pdf** - System architecture diagram
   - Browser tab → Content Script → Offscreen Document → Detection Pipeline

2. **detection-pipeline.pdf** - Detection stages
   - STT → Keyword Matching → Context Classification → Tone Analysis

3. **results-chart.pdf** - Performance comparison
   - Bar chart comparing baselines

4. **per-language.pdf** - Per-language performance
   - Radar or bar chart by language

## Compilation Quick Start

### ACL Version
```bash
cd acl-naacl
# Download ACL style files from https://github.com/acl-org/acl-style-files
pdflatex shudhvaani-acl && bibtex shudhvaani-acl && pdflatex shudhvaani-acl && pdflatex shudhvaani-acl
```

### arXiv Version
```bash
cd arxiv
pdflatex shudhvaani-arxiv && bibtex shudhvaani-arxiv && pdflatex shudhvaani-arxiv && pdflatex shudhvaani-arxiv
```

## Citation

Once published, cite as:

```bibtex
@inproceedings{author2026shudhvaani,
    title = "{S}hudh{V}aani: Privacy-First Real-Time Offensive Content Filtering for {I}ndian Languages in Browser-Based Media",
    author = "Author, First and Author, Second",
    booktitle = "Proceedings of the 2026 Conference of the North American Chapter of the Association for Computational Linguistics",
    year = "2026",
    publisher = "Association for Computational Linguistics"
}
```

## License

Paper content: CC-BY-4.0
Code and data: MIT License
