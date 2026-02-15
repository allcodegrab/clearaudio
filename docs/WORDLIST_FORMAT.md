# ShudhVaani Word List Format Specification

> Version: 1.0.0
> Last Updated: February 2026

This document describes the JSON format used for word lists in ShudhVaani. Word lists are the core component that powers the keyword-based detection system.

---

## Table of Contents

1. [Overview](#overview)
2. [File Structure](#file-structure)
3. [Entry Format](#entry-format)
4. [Field Definitions](#field-definitions)
5. [Metadata File](#metadata-file)
6. [Validation](#validation)
7. [Examples](#examples)
8. [Contributing Guidelines](#contributing-guidelines)

---

## Overview

Word lists are organized by:
- **Language** (directory name, ISO 639-1 code)
- **Category** (file name)

```
wordlists/
├── hindi/
│   ├── metadata.json
│   ├── profanity.json
│   ├── casteism.json
│   ├── sexism.json
│   └── hinglish.json
├── tamil/
│   ├── metadata.json
│   ├── profanity.json
│   └── tanglish.json
└── english/
    ├── metadata.json
    └── profanity.json
```

---

## File Structure

Each word list file is a JSON object with the following top-level structure:

```json
{
  "version": "1.0.0",
  "language": "hi",
  "category": "profanity",
  "entries": [...]
}
```

### Top-Level Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `version` | string | Yes | Semantic version of the word list format |
| `language` | string | Yes | ISO 639-1 language code |
| `category` | string | Yes | Filter category (see below) |
| `entries` | array | Yes | Array of word entry objects |

### Supported Categories

| Category | Description |
|----------|-------------|
| `profanity` | General abusive language and swear words |
| `casteism` | Caste-based slurs and discrimination |
| `sexism` | Gender-based harassment and slurs |
| `communalism` | Religious hate speech |
| `aggression` | Threatening language and violent speech |

---

## Entry Format

Each entry in the `entries` array represents a word or phrase to detect:

```json
{
  "word": "example",
  "severity": "high",
  "variants": ["example1", "example2"],
  "context": ["directed"],
  "notes": "Optional explanation"
}
```

### Entry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `word` | string | Yes | The primary word or phrase to detect |
| `severity` | string | Yes | Severity level of the word |
| `variants` | array | Yes | Alternative spellings/forms (can be empty `[]`) |
| `context` | array | Yes | Contexts where the word is offensive |
| `notes` | string | No | Additional context or explanation |

---

## Field Definitions

### Severity Levels

| Level | Description | Default Action |
|-------|-------------|----------------|
| `critical` | Extremely offensive, always filter | Mute |
| `high` | Highly offensive in most contexts | Mute |
| `medium` | Offensive in certain contexts | Beep |
| `low` | Mildly offensive, may be acceptable | Duck (reduce volume) |

### Context Types

| Context | Description |
|---------|-------------|
| `directed` | Offensive when directed at someone |
| `standalone` | Offensive even without a target |
| `casual` | May be acceptable in casual speech |

### Word Field Guidelines

- Use the **native script** for the language (e.g., Devanagari for Hindi)
- Include the **canonical/most common** form
- Do **not** include punctuation
- Use **lowercase** for scripts that have case

### Variants Field Guidelines

- Include **common misspellings**
- Include **grammatical variations** (plural, gender, tense)
- Include **transliterated forms** for native-script languages
- Order from most common to least common
- Empty array `[]` is valid if no variants exist

---

## Metadata File

Each language directory must include a `metadata.json` file:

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
  "lastUpdated": "2024-01-15",
  "contributors": ["ShudhVaani Team"],
  "coverage": {
    "profanity": "complete",
    "casteism": "complete",
    "sexism": "complete",
    "communalism": "partial",
    "aggression": "partial"
  },
  "notes": "Description of the word list coverage and special considerations."
}
```

### Metadata Fields

| Field | Type | Description |
|-------|------|-------------|
| `language` | object | Language configuration |
| `language.code` | string | ISO 639-1 code |
| `language.name` | string | English name |
| `language.nativeName` | string | Name in native script |
| `language.script` | string | Writing system name |
| `language.direction` | string | `ltr` or `rtl` |
| `version` | string | Metadata version |
| `lastUpdated` | string | ISO date of last update |
| `contributors` | array | List of contributor names |
| `coverage` | object | Coverage status per category |
| `notes` | string | Additional information |

### Coverage Status Values

- `complete` - Comprehensive coverage
- `partial` - Basic coverage, needs expansion
- `minimal` - Limited coverage, help needed
- `none` - Category not yet implemented

---

## Validation

Word lists are validated against this schema before use. The validator checks:

1. **Structure validation**
   - All required fields present
   - Correct data types
   - Valid enum values

2. **Content validation**
   - No empty words
   - No duplicate words across entries
   - Valid language code
   - Valid category

3. **Quality checks**
   - Variants don't repeat the main word
   - Notes explain context where needed

### Running Validation

```bash
# Validate all word lists
npm run validate:wordlists

# Validate specific language
npm run validate:wordlists -- --lang=hi
```

---

## Examples

### Hindi Profanity Entry

```json
{
  "word": "गांड",
  "severity": "high",
  "variants": ["गांडू", "गाण्ड"],
  "context": ["standalone", "directed"]
}
```

### Casteist Slur Entry (with notes)

```json
{
  "word": "चमार",
  "severity": "critical",
  "variants": [],
  "context": ["directed"],
  "notes": "Casteist slur targeting Dalit community. Always offensive."
}
```

### English Profanity Entry

```json
{
  "word": "damn",
  "severity": "low",
  "variants": ["dammit", "goddamn"],
  "context": ["standalone", "casual"]
}
```

### Code-Mixed (Hinglish) Entry

```json
{
  "word": "bc",
  "severity": "critical",
  "variants": ["b.c.", "b c"],
  "context": ["directed"],
  "notes": "Romanized abbreviation of Hindi profanity"
}
```

---

## Contributing Guidelines

### Before Contributing

1. Check if the word already exists (search existing files)
2. Verify the word is genuinely offensive (not just slang)
3. Consider regional variations
4. Think about false positives

### Contribution Process

1. Fork the repository
2. Create a branch: `wordlist/add-<language>-<category>`
3. Add entries following this format specification
4. Run validation: `npm run validate:wordlists`
5. Submit a pull request with:
   - Explanation of additions
   - Sources/references if available
   - Your attribution preference

### Quality Standards

- **Accuracy**: Only include genuinely offensive terms
- **Context**: Provide context in `notes` for ambiguous words
- **Variants**: Include all common spelling variations
- **Severity**: Use appropriate severity levels
- **No duplicates**: Check existing entries first

### Sensitive Content Guidelines

We recognize that word lists contain offensive content by necessity. When contributing:

- Use clinical, neutral language in notes
- Do not include words that could enable harm (e.g., doxxing)
- Report any words that seem incorrectly categorized
- Respect cultural sensitivities

### Attribution

Contributors are credited in:
- The `contributors` field in metadata.json
- Release notes for significant contributions
- The project's contributor page

---

## JSON Schema

For automated validation, use this JSON Schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["version", "language", "category", "entries"],
  "properties": {
    "version": {
      "type": "string",
      "pattern": "^\\d+\\.\\d+\\.\\d+$"
    },
    "language": {
      "type": "string",
      "enum": ["en", "hi", "ta", "te", "bn", "mr", "gu", "kn", "ml", "pa"]
    },
    "category": {
      "type": "string",
      "enum": ["profanity", "casteism", "sexism", "communalism", "aggression"]
    },
    "entries": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["word", "severity", "variants", "context"],
        "properties": {
          "word": {
            "type": "string",
            "minLength": 1
          },
          "severity": {
            "type": "string",
            "enum": ["critical", "high", "medium", "low"]
          },
          "variants": {
            "type": "array",
            "items": { "type": "string" }
          },
          "context": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": ["directed", "standalone", "casual"]
            },
            "minItems": 1
          },
          "notes": {
            "type": "string"
          }
        }
      }
    }
  }
}
```

---

## Related Documentation

- [CONTRIBUTING.md](../extension/CONTRIBUTING.md) - General contribution guidelines
- [API.md](./API.md) - Internal API documentation
- [README.md](../README.md) - Project overview
