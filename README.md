<p align="center">
  <img src="resources/pulse-icon.png" width="120" alt="Pulse" />
</p>

<h1 align="center">Pulse</h1>

<p align="center">
  Real-time stock price alerts for macOS — lives in your menu bar, stays out of your way.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS-13%2B-black?style=flat-square&logo=apple" />
  <img src="https://img.shields.io/badge/Electron-41-47848F?style=flat-square&logo=electron" />
  <img src="https://img.shields.io/badge/license-ISC-green?style=flat-square" />
</p>

---

## What it does

Pulse watches your stocks and fires a native macOS notification the moment a price target is hit. Set an alert, forget about it, get notified.

- **Real-time data** via Finnhub WebSocket — no polling, no delays
- **Yahoo Finance fallback** when Finnhub is unavailable (delayed ~15 min)
- **Lives in the menu bar** — no dock icon, no clutter
- **Native notifications** — uses macOS notification center, not in-app popups
- **Alert animations** — optional stock icon flies across your screen on trigger
- **Crypto support** — BTC, ETH, and other pairs via Yahoo Finance

## Features

- Search any stock or crypto by name or symbol
- Set price targets with direction (above / below)
- Alert durations: fires once, 1h, 6h, 24h, 7d, 30d, or indefinite
- Finnhub API key management with live health check
- Sound effects on alert trigger
- Launch at login support
- Reset all data from settings

## Getting started

### Download

Grab the latest `.dmg` from [Releases](https://github.com/HermSidhu/pulse/releases) and drag Pulse to your Applications folder.

> **Note:** If macOS says the app can't be opened, go to **System Settings → Privacy & Security** and click **Open Anyway**.

### Add a Finnhub API key

Pulse works out of the box with Yahoo Finance (delayed data). For real-time prices, grab a free API key at [finnhub.io](https://finnhub.io) and add it in **Settings → Settings**.

## Development

```bash
# Install dependencies
npm install

# Run in dev mode
npm run dev

# Build
npm run build

# Package as DMG
npm run package
```

### Network inspection (Proxyman)

```bash
PROXYMAN=1 npm run dev
```

## Tech stack

- [Electron](https://www.electronjs.org/) — app shell
- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) — UI
- [electron-vite](https://electron-vite.org/) — build tooling
- [Framer Motion](https://www.framer.com/motion/) — animations
- [Finnhub](https://finnhub.io/) — real-time WebSocket data
- [yahoo-finance2](https://github.com/gadicc/node-yahoo-finance2) — search, quotes, crypto fallback
- [electron-store](https://github.com/sindresorhus/electron-store) — persistent storage

## Support

If Pulse saves you from missing a trade, consider buying me a coffee ☕

<a href="https://www.buymeacoffee.com/hermsidhu">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="50" />
</a>

## License

ISC
