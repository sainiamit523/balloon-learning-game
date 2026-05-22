# 🎈 Pop & Learn — Balloon Burst Learning Adventure

A lightweight, colorful, interactive game to help babies and toddlers learn **letters (A-Z)** and **numbers (0-10)** by popping rising balloons!

## ✨ Features

- **Rising Balloons** — Balloons float up with a letter or number. Pop them before they fly away!
- **Click/Tap or Keyboard** — Tap the balloon directly, or press the matching key on the keyboard
- **Voice Feedback** — Speaks the letter/number aloud when popped (Web Speech API)
- **Sound Effects** — Satisfying pop sounds synthesized in real-time (Web Audio API — no audio files!)
- **Particle Explosions** — Beautiful star/circle burst animations on pop
- **Configurable Speed** — Adjust balloon rise time from 3s (toddler) to 20s (baby)
- **Multiple Modes** — Letters A-Z, Numbers 0-10, or Mixed
- **Letter Case Options** — Uppercase, Lowercase, or Mixed
- **Score & Streak Tracking** — Rewards streaks with celebratory chimes
- **Cross-Platform** — Works on Mac, Linux, Windows, tablets, phones

## 🚀 Quick Start

Simply open `index.html` in any modern browser:

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/balloon-learning-game.git
cd balloon-learning-game

# Option 1: Open directly
open index.html        # macOS
xdg-open index.html    # Linux

# Option 2: Local server (recommended for full audio/speech support)
python3 -m http.server 8000
# Then visit http://localhost:8000
```

## 🌐 Play Online (GitHub Pages)

Once deployed to GitHub Pages, you can play it on **any device** by visiting:

```
https://YOUR_USERNAME.github.io/balloon-learning-game/
```

No installation needed — just open the link on your phone, tablet, or computer!

## 🛠️ Tech Stack

- **HTML5** — Semantic structure
- **CSS3** — Parallax sky, 3D balloon gradients, glassmorphism UI
- **Vanilla JavaScript** — Zero dependencies, zero build step
- **Web Audio API** — Synthesized pop/chime sounds
- **Web Speech API** — Text-to-speech voice feedback

## 📱 Compatibility

| Platform | Browser | Status |
|----------|---------|--------|
| macOS (M1/M2/Intel) | Safari, Chrome, Firefox | ✅ |
| Linux (Ubuntu, Linux Lite) | Firefox, Chrome | ✅ |
| Windows | Chrome, Edge, Firefox | ✅ |
| iOS | Safari | ✅ |
| Android | Chrome | ✅ |

## 📄 License

MIT — Free to use, modify, and share.
