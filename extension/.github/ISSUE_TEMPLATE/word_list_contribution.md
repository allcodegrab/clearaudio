---
name: Word List Contribution
about: Contribute new words or corrections to word lists
title: '[WORDLIST] '
labels: wordlist, community
assignees: ''
---

## Contribution Type

- [ ] Add new words
- [ ] Correct existing words
- [ ] Remove incorrect words
- [ ] Add word variants/spellings
- [ ] Add new category

## Language

- [ ] Hindi (Devanagari)
- [ ] Hinglish (Roman script Hindi)
- [ ] English
- [ ] Tamil
- [ ] Telugu
- [ ] Bengali
- [ ] Marathi
- [ ] Gujarati
- [ ] Kannada
- [ ] Malayalam
- [ ] Punjabi
- [ ] Other: ___

## Category

- [ ] Profanity (general abuse)
- [ ] Casteism (caste-based slurs)
- [ ] Sexism (gender-based abuse)
- [ ] Communalism (religious hate)
- [ ] Other: ___

## Words to Add/Modify

Please provide the words in the following format:

```json
[
  {
    "word": "example",
    "normalized": "example",
    "variants": ["variant1", "variant2"],
    "severity": "moderate",
    "category": "profanity",
    "subcategory": "general",
    "context": "When this is offensive vs acceptable",
    "notes": "Any additional notes"
  }
]
```

### Words List

| Word | Normalized | Variants | Severity | Notes |
|------|------------|----------|----------|-------|
|      |            |          |          |       |

## Severity Guidelines

- **Mild:** Low intensity, often casual usage
- **Moderate:** Medium intensity, generally offensive
- **Severe:** High intensity, extremely offensive, slurs

## Context Explanation

Please explain:

1. **When the word is offensive:** In what contexts is this word considered offensive?
2. **When it might be acceptable:** Are there contexts where this word is not offensive?
3. **Regional variations:** Is this specific to certain regions/dialects?

## Verification

- [ ] I confirm these words are genuinely offensive in the specified context
- [ ] I have not included words that are only offensive in very specific contexts
- [ ] I have included common spelling variants
- [ ] I have correctly categorized the severity

## References

Please provide references or sources that support these words being offensive:

- Online dictionaries
- Academic papers
- News articles
- Community discussions

## Privacy Declaration

- [ ] I understand that my contribution will be public
- [ ] I am not submitting words for harassment or malicious purposes
- [ ] I am contributing in good faith to help families

## Additional Notes

Any additional context or notes about this contribution.
