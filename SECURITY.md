# Security Policy

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| 1.0.x   | ✅ Current release |

## Reporting a Vulnerability

If you discover a security vulnerability in Blink, please report it responsibly:

1. **Do not** open a public GitHub issue for security vulnerabilities.
2. Email the maintainer directly or use GitHub's private vulnerability reporting feature.
3. Include steps to reproduce the issue and the potential impact.
4. You will receive a response within 48 hours.

## Security Architecture

Blink is a local-only desktop app. No data leaves your machine. The Electron
renderer is sandboxed with `contextIsolation`, `sandbox: true`, and a strict
Content Security Policy. All IPC channels validate the sender and the payload.
Dependencies are pinned to exact versions and pass `npm audit` with 0 vulnerabilities.

See the Security section in [README.md](README.md#-security) for details.
