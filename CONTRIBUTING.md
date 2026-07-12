# Contributing to Blink

Thanks for your interest in making Blink better! Here's how to get started.

## Development Setup

```bash
git clone https://github.com/YOUR_USERNAME/blink-desk-buddy.git
cd blink-desk-buddy
npm install
npm start
```

## Project Layout

| File | Purpose |
|---|---|
| `main.js` | Electron main process — window management, tray, IPC handlers, security guards |
| `preload.js` | Secure context bridge — exposes a frozen, validated API to the renderer |
| `renderer.js` | All widget logic — eye animation, tasks, timer, calendar, storage |
| `index.html` | Markup and CSS for the widget UI |

## Guidelines

1. **Security first** — don't weaken any of the existing security settings (CSP, sandbox, IPC validation). If you need a new IPC channel, validate both sender and payload.
2. **Local only** — Blink doesn't make network requests. Don't add remote dependencies, analytics, or telemetry.
3. **One file, one concern** — keep main-process logic in `main.js` and renderer logic in `renderer.js`.
4. **Test your changes** — run `npm audit` and verify 0 vulnerabilities before submitting.

## Pull Request Process

1. Fork the repo and create a feature branch from `main`.
2. Make your changes, keeping commits atomic and well-described.
3. Run `npm start` and verify the widget works end-to-end.
4. Run `npm audit` — must show 0 vulnerabilities.
5. Open a PR with a clear description of what changed and why.

## Ideas for Contributions

- [ ] Add tests (Spectron or Playwright for Electron)
- [ ] Theme support (dark mode, custom colors)
- [ ] Data export/import (JSON backup)
- [ ] Accessibility improvements
- [ ] Drag-and-drop task reordering
- [ ] Weekly/monthly productivity reports
- [ ] Electron auto-updater integration
