# Word List Format Guide

This document describes the format and structure for contributing word lists to ShudhVaani.

## Table of Contents

- [Overview](#overview)
- [File Structure](#file-structure)
- [Word Entry Format](#word-entry-format)
- [Categories](#categories)
- [Severity Levels](#severity-levels)
- [Context Tags](#context-tags)
- [Examples](#examples)
- [Validation](#validation)
- [Best Practices](#best-practices)

---

## Overview

Word lists are the foundation of ShudhVaani's detection system. They enable fast keyword matching before context-aware AI classification.

### Design Goals

1. **Accuracy** - Minimize false positives and negatives
2. **Context-awareness** - Include context hints for ambiguous words
3. **Cultural sensitivity** - Respect regional and linguistic nuances
4. **Maintainability** - Easy to update and extend

---

## File Structure

```
src/wordlists/
├── english/
│   ├── profanity.json
│   ├── casteism.json
│   ├── sexism.json
│   ├── communalism.json
│   └── metadata.json
├── hindi/
│   ├── profanity.json
│   ├── casteism.json
│   ├── sexism.json
│   ├── communalism.json
│   ├── hinglish.json         # Hindi written in Roman script
│   └── metadata.json
├── tamil/
│   ├── profanity.json
│   ├── casteism.json
│   └── metadata.json
├── telugu/
│   └── ...
├── bengali/
│   └── ...
├── marathi/
│   └── ...
└── index.ts                   # Exports all word lists
```

### Metadata File

Each language directory must have a `metadata.json`:

```json
{
  "language": {
    "code": "hi",
    "name": "Hindi",
    "nativeName": "हिन्दी",
    "script": "Devanagari",
    "direction": "ltr"
  },
  "version": "1.0.0",
  "lastUpdated": "2026-01-15",
  "contributors": [
    "contributor-github-username"
  ],
  "coverage": {
    "profanity": "complete",
    "casteism": "complete",
    "sexism": "partial",
    "communalism": "partial"
  },
  "notes": "Additional context about this language's word lists"
}
```

---

## Word Entry Format

### Basic Schema

```typescript
interface WordEntry {
  // Required fields
  word: string;
  category: Category;
  severity: Severity;

  // Optional fields
  variants?: string[];
  context?: ContextTag[];
  falsePositives?: string[];
  notes?: string;
  addedBy?: string;
  addedDate?: string;
}
```

### JSON Format

```json
{
  "version": "1.0.0",
  "language": "hi",
  "category": "profanity",
  "entries": [
    {
      "word": "example_word",
      "severity": "high",
      "variants": [
        "example_word1",
        "example_word2"
      ],
      "context": ["standalone", "directed"],
      "falsePositives": ["similar_innocent_word"],
      "notes": "Common in North India"
    }
  ]
}
```

---

## Categories

| Category | Code | Description |
|----------|------|-------------|
| Profanity | `profanity` | General swear words and crude language |
| Casteism | `casteism` | Caste-based discrimination and slurs |
| Sexism | `sexism` | Gender-based harassment and objectification |
| Communalism | `communalism` | Religious hatred and communal slurs |
| Regionalism | `regionalism` | Region/state-based discrimination |

### Category Guidelines

**Profanity**:
- General swear words
- Crude language
- Vulgar expressions

**Casteism**:
- Caste-based slurs
- Discriminatory terms for specific castes
- Derogatory occupational terms

**Sexism**:
- Gender-based slurs
- Objectifying language
- Harassment terminology

**Communalism**:
- Religious slurs
- Communal hatred terms
- Discriminatory religious references

---

## Severity Levels

| Level | Value | Description | Filter Behavior |
|-------|-------|-------------|-----------------|
| Critical | `critical` | Extremely offensive, always filter | Always mute |
| High | `high` | Clearly offensive in most contexts | Mute or beep |
| Medium | `medium` | Offensive depending on context | Context-check first |
| Low | `low` | Mildly offensive, borderline | Warn only |

### Severity Guidelines

```
critical: Words that are universally recognized as highly offensive
          and have no legitimate non-offensive usage.

high:     Words that are offensive in most contexts but might have
          rare legitimate uses (e.g., academic discussion).

medium:   Words that are offensive in certain contexts but have
          common non-offensive meanings.

low:      Words that are mildly offensive or only offensive in
          specific regional/cultural contexts.
```

---

## Context Tags

Context tags help the AI classifier understand when a word is likely offensive.

| Tag | Description |
|-----|-------------|
| `standalone` | Offensive when used alone |
| `directed` | Offensive when directed at someone |
| `casual` | Used casually, may not be offensive |
| `reclaimed` | Reclaimed by affected community |
| `regional` | Specific to certain regions |
| `generational` | Usage varies by age group |
| `euphemism` | Euphemistic form of offensive word |
| `compound` | Only offensive in compound phrases |

### Example Usage

```json
{
  "word": "example",
  "context": ["directed", "standalone"],
  "notes": "Offensive when directed at a person or used as exclamation"
}
```

---

## Examples

### English Entry

```json
{
  "version": "1.0.0",
  "language": "en",
  "category": "profanity",
  "entries": [
    {
      "word": "darn",
      "severity": "low",
      "context": ["casual"],
      "notes": "Mild expletive, euphemism"
    }
  ]
}
```

### Hindi Entry

```json
{
  "version": "1.0.0",
  "language": "hi",
  "category": "profanity",
  "entries": [
    {
      "word": "बेवकूफ",
      "severity": "low",
      "variants": ["बेवकूफी", "बेवकूफों"],
      "context": ["directed"],
      "falsePositives": [],
      "notes": "Means 'fool', offensive when directed at person"
    }
  ]
}
```

### Hinglish Entry

```json
{
  "version": "1.0.0",
  "language": "hi",
  "category": "profanity",
  "script": "roman",
  "entries": [
    {
      "word": "bewakoof",
      "severity": "low",
      "variants": ["bewkoof", "bevakoof", "bewaqoof"],
      "context": ["directed"],
      "notes": "Roman transliteration of बेवकूफ"
    }
  ]
}
```

### Regional Variant Entry

```json
{
  "word": "example_regional",
  "severity": "medium",
  "context": ["regional"],
  "regions": ["Maharashtra", "Karnataka"],
  "notes": "Specific to Western India"
}
```

---

## Validation

### Schema Validation

Word lists are validated against JSON Schema:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["version", "language", "category", "entries"],
  "properties": {
    "version": { "type": "string", "pattern": "^\\d+\\.\\d+\\.\\d+$" },
    "language": { "type": "string", "minLength": 2, "maxLength": 5 },
    "category": {
      "enum": ["profanity", "casteism", "sexism", "communalism", "regionalism"]
    },
    "entries": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["word", "severity"],
        "properties": {
          "word": { "type": "string", "minLength": 1 },
          "severity": { "enum": ["critical", "high", "medium", "low"] },
          "variants": { "type": "array", "items": { "type": "string" } },
          "context": { "type": "array", "items": { "type": "string" } },
          "falsePositives": { "type": "array", "items": { "type": "string" } },
          "notes": { "type": "string" }
        }
      }
    }
  }
}
```

### Validation Script

```bash
# Validate all word lists
npm run validate:wordlists

# Validate specific language
npm run validate:wordlists -- --language=hindi
```

---

## Best Practices

### Do's

1. **Include variants** - Different spellings, transliterations
2. **Add false positives** - Similar-sounding innocent words
3. **Provide context** - When is it offensive vs innocent?
4. **Document regional variations** - Same word, different meanings
5. **Use appropriate severity** - Don't over/under-classify
6. **Test with real content** - Verify detection accuracy

### Don'ts

1. **Don't include innocent words** - Even if they sound similar
2. **Don't over-classify severity** - Reserve "critical" for worst cases
3. **Don't forget variants** - Misspellings are common
4. **Don't ignore context** - Many words have dual meanings
5. **Don't duplicate entries** - Check existing lists first

### Quality Checklist

Before submitting:

- [ ] Word is genuinely offensive in its category
- [ ] Severity level is appropriate
- [ ] All common variants are included
- [ ] False positives are documented
- [ ] Context tags are accurate
- [ ] Entry is not a duplicate
- [ ] JSON is valid and follows schema

---

## Contributing

### How to Contribute

1. Fork the repository
2. Create a branch: `feat/wordlist-<language>-<category>`
3. Add/update entries following this format
4. Run validation: `npm run validate:wordlists`
5. Submit a pull request using the Word List template

### Review Process

1. Automated validation checks
2. Review by language maintainer
3. Review by core team for sensitive content
4. Merge after approval

### Contact

For questions about word lists:
- Open a [Discussion](https://github.com/shudhvaani/shudhvaani/discussions)
- Tag `@shudhvaani/wordlist-maintainers` in your PR

---

## Related Documentation

- [Contributing Guide](../CONTRIBUTING.md)
- [Architecture](ARCHITECTURE.md)
- [Development Guide](DEVELOPMENT.md)
