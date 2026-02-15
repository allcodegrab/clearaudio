# Contributing to ShudhVaani

First off, thank you for considering contributing to ShudhVaani! It's people like you that make ShudhVaani such a great tool for Indian families.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [How Can I Contribute?](#how-can-i-contribute)
  - [Reporting Bugs](#reporting-bugs)
  - [Suggesting Features](#suggesting-features)
  - [Contributing Word Lists](#contributing-word-lists)
  - [Contributing Code](#contributing-code)
- [Development Setup](#development-setup)
- [Pull Request Process](#pull-request-process)
- [Style Guides](#style-guides)
- [Community](#community)

---

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to conduct@shudhvaani.org.

---

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally
3. **Set up the development environment** (see [Development Setup](#development-setup))
4. **Create a branch** for your changes
5. **Make your changes** and test them
6. **Submit a pull request**

---

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the [existing issues](https://github.com/shudhvaani/shudhvaani/issues) to avoid duplicates.

When creating a bug report, please include:

- **Clear title** describing the issue
- **Steps to reproduce** the behavior
- **Expected behavior** vs **actual behavior**
- **Screenshots or videos** if applicable
- **Environment details**:
  - Browser name and version
  - Operating system
  - Extension version
  - Website where the issue occurred

Use the [Bug Report template](https://github.com/shudhvaani/shudhvaani/issues/new?template=bug_report.yml).

### Suggesting Features

Feature suggestions are welcome! Before suggesting:

- Check existing [feature requests](https://github.com/shudhvaani/shudhvaani/issues?q=is%3Aissue+label%3Aenhancement)
- Consider if it aligns with our privacy-first philosophy
- Think about how it would benefit Indian families

Use the [Feature Request template](https://github.com/shudhvaani/shudhvaani/issues/new?template=feature_request.yml).

### Contributing Word Lists

Word list contributions are extremely valuable! We need help expanding coverage for Indian languages.

#### Guidelines for Word List Contributions

1. **Use the correct format** - See [WORDLIST_FORMAT.md](docs/WORDLIST_FORMAT.md)
2. **Include context** - Words can be offensive in some contexts but not others
3. **Provide severity levels** - Not all offensive content is equally severe
4. **Add regional variations** - Include dialectal differences
5. **Document false positives** - Note words that sound similar but are not offensive

#### Categories We Need Help With

| Category | Description |
|----------|-------------|
| Profanity | General abusive language |
| Casteism | Caste-based slurs and discrimination |
| Sexism | Gender-based harassment |
| Communalism | Religious hate speech |
| Regional | State/region-specific slurs |

Use the [Word List Contribution template](https://github.com/shudhvaani/shudhvaani/issues/new?template=word_list_contribution.yml).

### Contributing Code

#### Good First Issues

Look for issues labeled [`good first issue`](https://github.com/shudhvaani/shudhvaani/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) - these are great for newcomers.

#### Areas Where We Need Help

- **Speech Recognition** - Improving accuracy for Indian accents
- **Language Detection** - Better code-switching handling
- **Performance** - Reducing latency and memory usage
- **UI/UX** - Making the extension more accessible
- **Testing** - Expanding test coverage
- **Documentation** - Improving guides and examples

---

## Development Setup

### Prerequisites

- Node.js 20.0 or higher
- npm 10.0 or higher
- Chrome, Edge, or Brave browser
- Git

### Installation

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/shudhvaani.git
cd shudhvaani/extension

# Install dependencies
npm install

# Start development build
npm run dev
```

### Loading the Extension

1. Open `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension/dist` folder

### Running Tests

```bash
# Navigate to extension directory
cd extension

# Unit tests
npm run test

# Unit tests with watch mode
npm run test:watch

# E2E tests
npm run test:e2e

# All tests with coverage
npm run test:coverage
```

See [docs/API.md](docs/API.md) for internal API documentation.

---

## Pull Request Process

### Before Submitting

1. **Run all checks locally**:
   ```bash
   npm run lint
   npm run test
   npm run build
   ```

2. **Update documentation** if needed

3. **Add tests** for new functionality

4. **Follow commit conventions** (see below)

### Commit Message Format

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

#### Types

| Type | Description |
|------|-------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation changes |
| `style` | Code style changes (formatting, etc.) |
| `refactor` | Code refactoring |
| `perf` | Performance improvements |
| `test` | Adding or updating tests |
| `chore` | Maintenance tasks |
| `ci` | CI/CD changes |

#### Examples

```bash
feat(detection): add Tamil language support
fix(audio): resolve muting delay on YouTube
docs(readme): update installation instructions
perf(whisper): reduce model loading time by 40%
```

### Pull Request Template

When you open a PR, you'll see our template. Please fill it out completely:

- **Description** of changes
- **Type** of change
- **Testing** performed
- **Checklist** completion

### Review Process

1. **Automated checks** must pass (CI, linting, tests)
2. **Code review** by at least one maintainer
3. **Changes requested** may need to be addressed
4. **Approval** and merge by maintainer

---

## Style Guides

### TypeScript Style

- Use **strict TypeScript** - no `any` types
- Prefer **interfaces** over type aliases for objects
- Use **const assertions** where appropriate
- Document complex logic with comments

```typescript
// Good
interface FilterResult {
  readonly detected: boolean;
  readonly category: FilterCategory;
  readonly confidence: number;
}

// Avoid
type FilterResult = {
  detected: any;
  category: string;
  confidence: number;
};
```

### Code Organization

```
extension/src/
├── background/     # Service worker
├── content/        # Content scripts
├── offscreen/      # Offscreen document
├── popup/          # Popup UI
├── options/        # Options page
├── onboarding/     # Onboarding flow
├── shared/         # Shared utilities
├── detection/      # Detection engine
└── models/         # ML model wrappers

extension/public/wordlists/
├── hindi/          # Hindi word lists
├── tamil/          # Tamil word lists
├── telugu/         # Telugu word lists
├── bengali/        # Bengali word lists
├── marathi/        # Marathi word lists
└── english/        # English word lists
```

### Testing Guidelines

- Write **unit tests** for utilities and pure functions
- Write **integration tests** for component interactions
- Write **E2E tests** for user flows
- Aim for **80%+ code coverage**

### Documentation Guidelines

- Use **JSDoc** for public APIs
- Include **examples** in documentation
- Keep **README** up to date
- Document **breaking changes**

---

## Community

### Getting Help

- 💬 [GitHub Discussions](https://github.com/shudhvaani/shudhvaani/discussions)
- 🐛 [Issue Tracker](https://github.com/shudhvaani/shudhvaani/issues)
- 📖 [Documentation](./docs/)

### Recognition

Contributors are recognized in:

- Our [Contributors page](https://github.com/shudhvaani/shudhvaani/graphs/contributors)
- Release notes for significant contributions
- The project README for major contributions

---

## Questions?

Don't hesitate to ask questions! Open a [Discussion](https://github.com/shudhvaani/shudhvaani/discussions) or reach out to the maintainers.

Thank you for contributing to ShudhVaani! 🙏
