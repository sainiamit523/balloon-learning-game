/* ==========================================================================
   🎈 POP & LEARN - INTERACTIVE GAME ENGINE 🎈
   ========================================================================== */

// --- Game Settings & State Management ---
const state = {
  score: 0,
  streak: 0,
  activeBalloons: new Set(),
  particleEngine: null,
  audioCtx: null,
  
  // Customizable settings (with defaults)
  settings: {
    mode: 'letters',      // letters, numbers, mixed
    letterCase: 'upper',   // upper, lower, mixed
    speed: 10,            // seconds to float to the top
    voiceSpeak: true,     // speak name on pop
    voiceRate: 1.0,       // voice speed (0.5 to 1.5)
    font: 'playful',      // playful, dyslexic, standard
    soundEnabled: true    // master sound toggle
  }
};

// Available character sets
const CHARS_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const CHARS_LOWER = 'abcdefghijklmnopqrstuvwxyz'.split('');
const NUMBERS = '012345678910'.split(''); // Includes 10 directly as a single choice

// Curated balloon HSL hue colors (corresponds to CSS color variables)
const BALLOON_HUES = [
  0,    // red
  24,   // orange
  48,   // yellow
  125,  // green
  174,  // teal
  205,  // blue
  265,  // purple
  330   // pink
];

// --- Web Audio Synthesizer Engine ---
// Synthesizes organic bubble-pops and chimes on M1 instantly without external dependencies
class SoundSynthesizer {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (this.ctx) return;
    // Standard AudioContext initialization (needs user click first)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
  }

  playPop() {
    if (!state.settings.soundEnabled || !this.ctx) return;
    this.init();
    
    const now = this.ctx.currentTime;
    
    // Create oscillator for the sweet, rubbery pop sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    
    // Fast frequency sweep down from high to low gives the balloon pop its organic snap
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.06);
    
    // Fast gain envelope to simulate pop impact
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.7, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.08);

    // Subtle short noise burst representing the escaping air pressure
    this.playAirBurst(now);
  }

  playAirBurst(startTime) {
    const bufferSize = this.ctx.sampleRate * 0.02; // Very short burst (20ms)
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1500;
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.02);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noise.start(startTime);
    noise.stop(startTime + 0.03);
  }

  playCorrectChime() {
    if (!state.settings.soundEnabled || !this.ctx) return;
    this.init();
    
    const now = this.ctx.currentTime;
    
    // Ascending pure intervals (Musical 5th)
    this.triggerTone(523.25, now, 0.25); // C5
    this.triggerTone(783.99, now + 0.08, 0.35); // G5
  }

  playCelebration() {
    if (!state.settings.soundEnabled || !this.ctx) return;
    this.init();
    
    const now = this.ctx.currentTime;
    
    // Happy major triad arpeggio for hitting high streaks!
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      this.triggerTone(freq, now + (index * 0.08), 0.45);
    });
  }

  playMiss() {
    if (!state.settings.soundEnabled || !this.ctx) return;
    this.init();
    
    const now = this.ctx.currentTime;
    
    // A soft, low cartoonish 'slide-down' tone when a balloon is missed
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.3);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }

  triggerTone(freq, time, duration) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    gain.gain.setValueAtTime(0.01, time);
    gain.gain.linearRampToValueAtTime(0.3, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }
}

const synthesizer = new SoundSynthesizer();

// --- Text-to-Speech Engine ---
// Speaks characters aloud using Web Speech API to provide direct educational feedback to baby
class SpeechEngine {
  constructor() {
    this.synth = window.speechSynthesis;
  }

  speak(text) {
    if (!state.settings.voiceSpeak || !this.synth) return;
    
    // Stop any ongoing speech instantly so rapid popping doesn't backlog the engine
    this.synth.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = state.settings.voiceRate;
    utterance.pitch = 1.25; // Slightly higher pitch to make it sound friendly and cartoon-like
    utterance.volume = 1.0;
    
    // Optional: Filter for a high quality English voice if available
    const voices = this.synth.getVoices();
    const kidFriendlyVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Daniel')));
    if (kidFriendlyVoice) {
      utterance.voice = kidFriendlyVoice;
    }

    this.synth.speak(utterance);
  }
}

const voiceEngine = new SpeechEngine();

// Force speech engine to load voices in advance (Chrome/Safari quirk)
if (window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }
}


// --- Canvas-Based Particle Explosion Engine ---
// Generates beautiful bursting stars and bubbles whenever a balloon pops
class ParticleEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.animId = null;
    
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  spawnBurst(x, y, hue) {
    const particleCount = 20 + Math.floor(Math.random() * 10);
    
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 8;
      
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1 + Math.random() * 3), // slight upward bias
        size: 4 + Math.random() * 10,
        hue: hue + (Math.random() * 30 - 15), // randomized similar hue
        saturation: 90 + Math.random() * 10,
        lightness: 55 + Math.random() * 15,
        alpha: 1.0,
        decay: 0.015 + Math.random() * 0.02,
        gravity: 0.15,
        shape: Math.random() > 0.4 ? 'circle' : 'star'
      });
    }

    // Start rendering loop if not already running
    if (!this.animId) {
      this.loop();
    }
  }

  drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, color) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  loop() {
    if (this.particles.length === 0) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.animId = null;
      return;
    }

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // Update physics
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha -= p.decay;

      // Draw particle
      const color = `hsla(${p.hue}, ${p.saturation}%, ${p.lightness}%, ${p.alpha})`;
      
      if (p.shape === 'star') {
        this.drawStar(this.ctx, p.x, p.y, 5, p.size, p.size / 2, color);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
      }

      // Remove faded particles
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    this.animId = requestAnimationFrame(() => this.loop());
  }
}


// --- Balloon Constructor & Interactions ---
class Balloon {
  constructor() {
    this.char = this.getRandomCharacter();
    this.hue = BALLOON_HUES[Math.floor(Math.random() * BALLOON_HUES.length)];
    this.x = 10 + Math.random() * 80; // horizontal percentage (10% to 90%)
    this.speed = state.settings.speed * (0.85 + Math.random() * 0.3); // add slight speed variation (+/- 15%)
    this.el = null;
    this.hasBeenPopped = false;
    
    this.createDomElement();
  }

  getRandomCharacter() {
    const { mode, letterCase } = state.settings;
    let set = [];
    
    if (mode === 'letters') {
      if (letterCase === 'upper') set = CHARS_UPPER;
      else if (letterCase === 'lower') set = CHARS_LOWER;
      else set = [...CHARS_UPPER, ...CHARS_LOWER];
    } else if (mode === 'numbers') {
      set = NUMBERS;
    } else { // mixed
      let alpha = [];
      if (letterCase === 'upper') alpha = CHARS_UPPER;
      else if (letterCase === 'lower') alpha = CHARS_LOWER;
      else alpha = [...CHARS_UPPER, ...CHARS_LOWER];
      set = [...alpha, ...NUMBERS];
    }

    return set[Math.floor(Math.random() * set.length)];
  }

  createDomElement() {
    const wrapper = document.createElement('div');
    wrapper.className = 'balloon-wrapper';
    wrapper.style.left = `${this.x}%`;
    wrapper.style.bottom = `-230px`; // Start fully off-screen below viewport

    // Construct the custom balloon visuals
    const body = document.createElement('div');
    body.className = 'balloon-body';
    body.style.backgroundColor = `hsl(${this.hue}, 85%, 60%)`;
    body.style.color = `hsl(${this.hue}, 85%, 40%)`;

    const charNode = document.createElement('span');
    charNode.className = 'balloon-char';
    charNode.textContent = this.char;
    
    const knot = document.createElement('div');
    knot.className = 'balloon-knot';
    knot.style.color = `hsl(${this.hue}, 85%, 50%)`;

    const string = document.createElement('div');
    string.className = 'balloon-string';

    // Assemble components
    body.appendChild(charNode);
    body.appendChild(knot);
    wrapper.appendChild(body);
    wrapper.appendChild(string);
    
    // Save element reference and attach click/touch trigger
    this.el = wrapper;
    wrapper.addEventListener('pointerdown', (e) => this.handlePointerPop(e));

    // Register active tracking
    state.activeBalloons.add(this);
    document.getElementById('play-area').appendChild(wrapper);

    // Gentle floating sway styling
    const randomSwayDelay = -(Math.random() * 4) + 's';
    const randomSwayDur = (3 + Math.random() * 2) + 's';
    body.style.animation = `balloonSway ${randomSwayDur} ease-in-out infinite alternate ${randomSwayDelay}`;

    // Spawn floating animation up screen
    requestAnimationFrame(() => {
      // Use CSS transition for GPU accelerated fluid movement
      wrapper.style.transition = `bottom ${this.speed}s linear`;
      wrapper.style.bottom = '105vh'; // Float just out of screen top
    });

    // Detect when it leaves the screen top
    wrapper.addEventListener('transitionend', () => {
      this.handleMiss();
    });
  }

  handlePointerPop(event) {
    if (this.hasBeenPopped) return;
    event.preventDefault(); // Prevents double pop quirks on touch screen + mouse click
    
    // Get pop click coordinates
    const rect = this.el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 3;

    this.pop(centerX, centerY);
  }

  pop(burstX, burstY) {
    if (this.hasBeenPopped) return;
    this.hasBeenPopped = true;

    // Trigger visual blast particles
    if (state.particleEngine) {
      state.particleEngine.spawnBurst(burstX, burstY, this.hue);
    }

    // Dynamic popping audio synthesis
    synthesizer.playPop();

    // Voice speak popped character
    // Pass lowercase so the browser speaks just "A" not "Capital A"
    voiceEngine.speak(this.char.toLowerCase());

    // Update Scores & Streaks
    state.score += 10;
    state.streak += 1;
    
    document.getElementById('score-val').textContent = state.score;
    
    // Spark dynamic bouncing text pop animation
    const scoreValEl = document.getElementById('score-val');
    scoreValEl.classList.remove('animate-pop');
    void scoreValEl.offsetWidth; // Trigger reflow to restart animation
    scoreValEl.classList.add('animate-pop');

    // Visual streak reward updates
    const streakHud = document.getElementById('streak-hud');
    const streakValEl = document.getElementById('streak-val');
    
    if (state.streak >= 3) {
      streakHud.classList.remove('hidden');
      streakValEl.textContent = `🔥 ${state.streak}`;
      streakValEl.classList.remove('animate-pop');
      void streakValEl.offsetWidth; 
      streakValEl.classList.add('animate-pop');

      // Milestone cascade chime rewards for correct streaks
      if (state.streak % 5 === 0) {
        synthesizer.playCelebration();
      } else {
        synthesizer.playCorrectChime();
      }
    }

    this.destroy();
  }

  handleMiss() {
    if (this.hasBeenPopped) return;
    
    // Reset streak and play low sound if balloon was missed
    if (state.streak >= 3) {
      synthesizer.playMiss();
    }
    state.streak = 0;
    document.getElementById('streak-hud').classList.add('hidden');

    this.destroy();
  }

  destroy() {
    // Unregister active tracking and remove node
    state.activeBalloons.delete(this);
    if (this.el && this.el.parentNode) {
      this.el.parentNode.removeChild(this.el);
    }
  }
}


// --- Spawner Engine ---
// Spawns balloons at dynamic schedules depending on selected rise speed
class Spawner {
  constructor() {
    this.timerId = null;
  }

  start() {
    this.stop();
    
    // Spawn immediate balloon, then start loop
    new Balloon();
    
    const queueNextSpawn = () => {
      // Dynamic intervals based on selected speed slider
      // Standard 10s speed spawns every 2.4s. High toddler speeds spawn faster.
      const interval = (state.settings.speed * 0.22) * 1000; 
      
      this.timerId = setTimeout(() => {
        // Only spawn if active window has focus and we don't have too many balloons cluttering screen
        if (!document.hidden && state.activeBalloons.size < 12) {
          new Balloon();
        }
        queueNextSpawn();
      }, interval);
    };

    queueNextSpawn();
  }

  stop() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  clearAll() {
    const balloonsCopy = [...state.activeBalloons];
    balloonsCopy.forEach(b => b.destroy());
  }
}

const spawner = new Spawner();


// --- Keyboard Input Binding ---
// Listens to global physical key taps and pops corresponding letters/numbers on screen
function initKeyboardInput() {
  window.addEventListener('keydown', (e) => {
    // Ignore keypresses if typing inside a sidebar input/select
    if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT') {
      return;
    }

    const key = e.key;
    
    // Look for matching balloon
    let matchedBalloon = null;
    
    for (const balloon of state.activeBalloons) {
      // Compare case-insensitively for toddlers
      if (balloon.char.toLowerCase() === key.toLowerCase() && !balloon.hasBeenPopped) {
        // If multiple matches exist, pop the lowest balloon on the screen (oldest/closest to popping)
        if (!matchedBalloon || parseFloat(balloon.el.style.bottom) > parseFloat(matchedBalloon.el.style.bottom)) {
          matchedBalloon = balloon;
        }
      }
    }

    if (matchedBalloon) {
      // Pop the balloon at its center coordinate
      const rect = matchedBalloon.el.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 3;
      matchedBalloon.pop(x, y);
    }
  });
}


// --- User Settings and LocalStorage Sync ---
function loadSettings() {
  const saved = localStorage.getItem('pop_learn_settings');
  if (saved) {
    try {
      state.settings = { ...state.settings, ...JSON.parse(saved) };
    } catch (e) {
      console.error("Error loading settings from localStorage:", e);
    }
  }
  applySettingsVisuals();
}

function saveSettings() {
  localStorage.setItem('pop_learn_settings', JSON.stringify(state.settings));
}

function applySettingsVisuals() {
  const { mode, letterCase, speed, voiceSpeak, voiceRate, font, soundEnabled } = state.settings;

  // 1. Sync Learning Mode radio buttons
  document.getElementById(`mode-${mode}`).checked = true;
  document.getElementById('case-settings-group').style.display = (mode === 'letters' || mode === 'mixed') ? 'flex' : 'none';

  // 2. Sync Letter Case radio buttons
  document.getElementById(`case-${letterCase}`).checked = true;

  // 3. Sync Speed slider
  document.getElementById('settings-speed').value = speed;
  document.getElementById('speed-display-val').textContent = `${speed}s`;

  // 4. Sync Voice parameters
  document.getElementById('voice-speak').checked = voiceSpeak;
  document.getElementById('settings-voice-rate').value = voiceRate;
  
  let rateLabel = "Normal";
  if (voiceRate < 0.8) rateLabel = "Slow 🐢";
  else if (voiceRate > 1.2) rateLabel = "Fast ⚡";
  document.getElementById('voice-rate-val').textContent = rateLabel;

  // 5. Sync Typography layout
  document.getElementById('settings-font').value = font;
  document.body.className = `font-${font}`;

  // 6. Sync Master Sound Button
  document.getElementById('toggle-sound').textContent = soundEnabled ? '🔊' : '🔇';

  // 7. Update active Game Mode Banner Display Text
  let bannerText = "Letters A-Z";
  if (mode === 'numbers') bannerText = "Numbers 0-10";
  else if (mode === 'mixed') bannerText = "Letters & Numbers";
  document.getElementById('mode-display').textContent = bannerText;
}


// --- UI Sidebar & Overlay Interactions ---
function initUiInteractions() {
  const settingsSidebar = document.getElementById('settings-sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  
  // Toggle Settings Sidebar
  document.getElementById('toggle-settings').addEventListener('click', () => {
    settingsSidebar.classList.add('open');
    sidebarBackdrop.classList.add('active');
  });

  // Close Settings Sidebar
  const closeSidebar = () => {
    settingsSidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('active');
    saveSettings();
  };

  document.getElementById('close-settings').addEventListener('click', closeSidebar);
  sidebarBackdrop.addEventListener('click', closeSidebar);

  // Toggle Master Sound directly on HUD
  document.getElementById('toggle-sound').addEventListener('click', () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    document.getElementById('toggle-sound').textContent = state.settings.soundEnabled ? '🔊' : '🔇';
    synthesizer.init(); // Initialize audio context directly
    
    // Quick pop audio test on enable
    if (state.settings.soundEnabled) {
      setTimeout(() => synthesizer.playPop(), 50);
    }
  });

  // Handle Game Mode radio buttons changes
  document.querySelectorAll('input[name="game-mode"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.settings.mode = e.target.value;
      document.getElementById('case-settings-group').style.display = 
        (state.settings.mode === 'letters' || state.settings.mode === 'mixed') ? 'flex' : 'none';
      
      applySettingsVisuals();
      
      // Clear screen and restart spawn loops with new characters
      spawner.clearAll();
      spawner.start();
    });
  });

  // Handle Letter Case radio buttons changes
  document.querySelectorAll('input[name="letter-case"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.settings.letterCase = e.target.value;
      applySettingsVisuals();
      spawner.clearAll();
      spawner.start();
    });
  });

  // Handle Balloon Speed Slider changes
  document.getElementById('settings-speed').addEventListener('input', (e) => {
    state.settings.speed = parseInt(e.target.value);
    document.getElementById('speed-display-val').textContent = `${state.settings.speed}s`;
  });

  // Handle Voice Speak Toggle changes
  document.getElementById('voice-speak').addEventListener('change', (e) => {
    state.settings.voiceSpeak = e.target.checked;
  });

  // Handle Voice Speed Slider changes
  document.getElementById('settings-voice-rate').addEventListener('input', (e) => {
    state.settings.voiceRate = parseFloat(e.target.value);
    
    let rateLabel = "Normal";
    if (state.settings.voiceRate < 0.8) rateLabel = "Slow 🐢";
    else if (state.settings.voiceRate > 1.2) rateLabel = "Fast ⚡";
    document.getElementById('voice-rate-val').textContent = rateLabel;
  });

  // Handle Font Type Select changes
  document.getElementById('settings-font').addEventListener('change', (e) => {
    state.settings.font = e.target.value;
    document.body.className = `font-${state.settings.font}`;
  });

  // --- Onboarding Let's Play Button ---
  document.getElementById('start-game-btn').addEventListener('click', () => {
    // 1. Initialize synthesized audio contexts (mandatory on-click Safari/Chrome policy)
    synthesizer.init();
    synthesizer.playCelebration();

    // 2. Hide Start Onboarding screen
    const startOverlay = document.getElementById('start-overlay');
    startOverlay.style.opacity = '0';
    setTimeout(() => {
      startOverlay.style.display = 'none';
    }, 400);

    // 3. Kick off Spawner Loops and Particle Canvas Engine
    state.particleEngine = new ParticleEngine('particle-canvas');
    spawner.start();
  });
}


// --- Game Engine Startup ---
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  initUiInteractions();
  initKeyboardInput();
});
