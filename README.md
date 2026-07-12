<div align="center">

# 👁️ Blink — Your Desk Buddy Widget

**A desktop pet that watches you work, tracks your daily tasks, keeps you focused, and judges you (lovingly) when you slack off.**

[![Electron](https://img.shields.io/badge/Electron-43.1.0-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)](#installation)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Security](https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-brightgreen)](#security)

<br>

<img src="screenshots/blink-preview.png" alt="Blink Widget Preview" width="380">

*A frameless, always-on-top widget that floats over your desktop like a real companion.*

</div>

---

## ✨ Features

### 🎯 The Eye
- **Follows your cursor** in real-time — the iris tracks your mouse across the screen
- **Mood system** — idle, focused (during timer), sleepy (90s idle), happy (task complete), alarmed (timer/reminder fires), and angry (3min idle in strict mode)
- **Random blinking** — natural, randomized blink intervals
- **Speech bubbles** — time-of-day greetings, sassy commentary on task progress, and angry nags when you slack off

### ✅ Daily Task Manager
- **Per-calendar-day task lists** — every day of the year gets its own saved list
- **Progress bar** — visual completion tracking
- **Carry-over** — move unfinished tasks to tomorrow with one click
- **Confetti celebration** — complete all tasks and Blink throws a party 🎉

### 📅 Calendar & Productivity Dashboard
- **Month view calendar** — see your completion rate for every day at a glance
- **Perfect day tracking** — gold highlight + 🔥 flame on 100% days
- **Productivity KPI** — a 0-100 score based on completion rate, perfect-day ratio, and streak length
- **Stats cards** — current streak, best streak ever, tasks done this month, average completion

### ⏱️ Focus Timer (Pomodoro)
- **4 modes** — Focus 25, Deep 50, Break 5, Break 15
- **Native OS notifications** — alerts pop up through your system even when Blink is hidden
- **Sound alerts** — audible beeps when the timer fires
- **Mini mode timer** — timer keeps running in compact view

### 🔔 Reminders
- **Time-based reminders** — set a time and message, get notified with sound + native notification
- **Auto-fires** — reminders trigger even when Blink is hidden in the tray

### 😤 Strict Mode
- **Idle detection** — if your cursor doesn't move for 3 minutes, Blink gets angry
- **Escalating nagging** — angry eye animation + sound + native notification every 2 minutes
- **Toggle** — switch between drill-sergeant (😤) and chill (😌) mode
- **Smart pause** — never nags during an active focus timer

### 🖥️ Desktop Widget Behavior
- **Frameless & transparent** — no title bar, rounded corners float over your desktop
- **Always on top** — sits above all your windows like a real widget
- **Draggable** — grab the eye area to move it anywhere
- **Mini mode** — collapse to a tiny eye + timer that tucks into a corner
- **System tray** — ✕ hides to tray (keeps running), tray icon to show/hide, right-click to quit
- **Taskbar icon** — shows up in your taskbar with the Blink eye icon
- **Single instance** — launching twice just focuses the existing widget
- **Midnight rollover** — auto-transitions to a new day if left running overnight

---

## 🚀 Installation

### Prerequisites
- [Node.js 18+](https://nodejs.org/) (LTS recommended)

### Run in development
```bash
git clone https://github.com/YOUR_USERNAME/blink-desk-buddy.git
cd blink-desk-buddy
npm install
npm start
```

### Build a real installer
```bash
# For your current OS
npm run dist

# Or target a specific platform
npm run dist:win      # Windows → .exe installer
npm run dist:mac      # macOS → .dmg
npm run dist:linux    # Linux → .AppImage
```

The installer appears in the `dist/` folder. Run it to install Blink like any normal app.

### Pin to taskbar
1. Build and install: `npm run dist` → run the installer from `dist/`
2. Press **Win**, type **Blink**, right-click → **Pin to taskbar**
3. Done — one click to launch the widget anytime

### Auto-start at login (optional)
| OS | How |
|---|---|
| **Windows** | `Win+R` → `shell:startup` → drop a Blink shortcut in the folder |
| **macOS** | System Settings → General → Login Items → add Blink |
| **Linux** | Add the AppImage to your desktop environment's Startup Applications |

---

## 🎮 Usage

| Action | How |
|---|---|
| Move the widget | Drag the eye / header area |
| Mini mode | Click 🗕 (compact eye + timer) |
| Hide to tray | Click ✕ (keeps running, reminders still fire) |
| Show again | Click the tray icon |
| Open calendar | Click 📅 |
| Toggle strict mode | Click 😤 / 😌 |
| Quit completely | Right-click tray icon → Quit Blink |
| Toggle always-on-top | Right-click tray icon |

---

## 🏗️ Project Structure

```
blink-desk-buddy/
├── main.js            # Electron main process (window, tray, IPC, security)
├── preload.js         # Secure bridge between main and renderer
├── renderer.js        # All widget UI logic (eye, tasks, timer, calendar)
├── index.html         # Widget markup + CSS
├── package.json       # Dependencies and build config
├── assets/
│   ├── icon.png       # Window icon (256px)
│   └── tray.png       # System tray icon (32px)
├── build/
│   ├── icon.png       # App icon for installers (512px)
│   └── icon.ico       # Windows icon
├── screenshots/       # Screenshots for README
├── LICENSE
├── CHANGELOG.md
└── SECURITY.md
```

---

## 🔒 Security

This app has been security-audited and hardened:

- **`contextIsolation: true`** + **`sandbox: true`** — renderer cannot access Node.js
- **`nodeIntegration: false`** — no `require()` in the browser context
- **Strict CSP** — `script-src 'self'`; no inline scripts, no remote resources, no `connect-src`
- **IPC validation** — every channel verifies the sender and validates payloads
- **Navigation blocked** — `will-navigate`, `window.open`, and `<webview>` are all denied
- **Permission policy** — only `notifications` allowed; all other Chromium permissions denied
- **Frozen preload API** — `Object.freeze` prevents tampering
- **Pinned dependencies** — exact versions, no `^` ranges
- **0 npm audit vulnerabilities** — run `npm audit` to verify

All data is stored locally on your machine via `localStorage`. Nothing leaves your computer.

---

## 💾 Data Storage

Your task lists, reminders, streaks, and profile are stored in Electron's local storage (in your OS user profile folder). Each calendar day is saved as a separate key, so you can browse any past day's history.

**Backup location:**
| OS | Path |
|---|---|
| Windows | `%APPDATA%/Blink/Local Storage/` |
| macOS | `~/Library/Application Support/Blink/Local Storage/` |
| Linux | `~/.config/Blink/Local Storage/` |

---

## 🤝 Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📜 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Made with 👁️ and a suspicious amount of eye puns.**

*If Blink helped you stay productive, consider giving it a ⭐*

</div>
