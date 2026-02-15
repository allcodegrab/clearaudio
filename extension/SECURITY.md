# Security Policy

## Our Commitment

ShudhVaani is built with security and privacy as foundational principles. We take the security of our users extremely seriously, especially given that our extension processes audio content.

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| 1.x.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Security by Design

### Privacy-First Architecture

- **100% Offline Processing**: All audio processing happens locally on your device
- **No Data Collection**: We do not collect, store, or transmit any audio data
- **No Analytics**: No tracking or analytics of any kind
- **No Network Requests**: After initial model download, the extension works completely offline

### Technical Security Measures

1. **Content Security Policy (CSP)**
   - Strict CSP headers prevent XSS attacks
   - No inline scripts allowed
   - No external resource loading

2. **Manifest V3 Compliance**
   - Uses service workers instead of background pages
   - Limited API access
   - Declarative permissions

3. **Minimal Permissions**
   - Only requests permissions that are strictly necessary
   - `tabCapture` - Required for audio capture
   - `storage` - Required for settings
   - `offscreen` - Required for audio processing

4. **Sandboxed Processing**
   - Audio processing happens in isolated offscreen documents
   - WebAssembly execution is sandboxed
   - No access to sensitive browser APIs from processing context

5. **Code Integrity**
   - All releases are signed
   - Source code is open for audit
   - Dependencies are regularly updated and audited

## Reporting a Vulnerability

We appreciate responsible disclosure of security vulnerabilities.

### How to Report

**DO NOT** create a public GitHub issue for security vulnerabilities.

Instead, please report security vulnerabilities by emailing:

**security@shudhvaani.org**

### What to Include

1. **Description** of the vulnerability
2. **Steps to reproduce** the issue
3. **Potential impact** assessment
4. **Suggested fix** (if any)
5. **Your contact information** for follow-up

### What to Expect

| Timeline | Action |
|----------|--------|
| 24 hours | Acknowledgment of your report |
| 72 hours | Initial assessment and severity determination |
| 7 days | Detailed response with remediation plan |
| 30 days | Fix deployed (for critical issues, faster) |
| 90 days | Public disclosure (coordinated with reporter) |

### Severity Levels

| Level | Description | Response Time |
|-------|-------------|---------------|
| Critical | Remote code execution, data exfiltration | 24-48 hours |
| High | Privilege escalation, significant bypass | 7 days |
| Medium | Limited impact vulnerabilities | 14 days |
| Low | Minor issues, hardening suggestions | 30 days |

## Security Best Practices for Users

### Installation

1. **Only install from official sources**
   - Chrome Web Store
   - Firefox Add-ons
   - Official GitHub releases

2. **Verify the extension**
   - Check the developer name: "ShudhVaani Team"
   - Verify the extension ID matches official records

### Usage

1. **Keep the extension updated**
   - Enable automatic updates
   - Check for updates regularly

2. **Review permissions**
   - Only grant permissions when prompted
   - Understand why each permission is needed

3. **Report suspicious behavior**
   - If the extension behaves unexpectedly, report it

## Security Audit

### Code Review Process

- All code changes require review by maintainers
- Security-sensitive changes require additional review
- Automated security scanning via CodeQL
- Regular dependency audits via Dependabot

### Third-Party Dependencies

We carefully vet all dependencies:

| Dependency | Purpose | Security Measures |
|------------|---------|-------------------|
| Whisper.cpp (WASM) | Speech recognition | Sandboxed, no network access |
| Transformers.js | ML inference | Sandboxed, no network access |
| Preact | UI framework | Minimal attack surface |
| idb | IndexedDB wrapper | No network access |

### Penetration Testing

We welcome security researchers to test our extension. Please follow responsible disclosure guidelines.

## Incident Response

In the event of a security incident:

1. **Immediate Response**
   - Assess scope and impact
   - Contain the vulnerability
   - Notify affected users if necessary

2. **Communication**
   - Transparent communication about the issue
   - Clear timeline for fixes
   - Post-incident analysis

3. **Recovery**
   - Deploy fixes as quickly as possible
   - Verify the fix is effective
   - Monitor for related issues

## Contact

For security concerns:
- Email: security@shudhvaani.org
- PGP Key: [Available on request]

For general questions:
- GitHub Discussions: https://github.com/shudhvaani/shudhvaani/discussions

---

Thank you for helping keep ShudhVaani secure for all users.
