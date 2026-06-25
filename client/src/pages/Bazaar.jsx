import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// ==========================================
// 1. SOUND GENERATION & TTS WRAPPERS
// ==========================================
let audioCtx = null;
let windSource = null;
let windGain = null;
let windFilter = null;
let activeStallOscs = [];
let activeStallGains = [];

const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

const playTinkle = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const freqs = [987.77, 1318.51, 1567.98, 2093.00]; // B5, E6, G6, C7
  freqs.forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 15, now);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.012 / freqs.length, now + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.25 + idx * 0.05);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.5);
  });
};

const playCreak = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(90, now);
  osc.frequency.linearRampToValueAtTime(45, now + 0.12);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(220, now);
  filter.Q.setValueAtTime(12, now);

  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(0.012, now + 0.015);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

  osc.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.15);
};

const startWind = (isMuted) => {
  if (isMuted || !audioCtx) return;
  try {
    const now = audioCtx.currentTime;
    const bufferSize = 2 * audioCtx.sampleRate;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    windSource = audioCtx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.Q.setValueAtTime(3.5, now);
    windFilter.frequency.setValueAtTime(220, now);

    const windLFO = audioCtx.createOscillator();
    windLFO.frequency.setValueAtTime(0.12, now);
    const windLFOGain = audioCtx.createGain();
    windLFOGain.gain.setValueAtTime(70, now);

    windLFO.connect(windLFOGain);
    windLFOGain.connect(windFilter.frequency);

    windGain = audioCtx.createGain();
    windGain.gain.setValueAtTime(0, now);
    windGain.gain.linearRampToValueAtTime(0.04, now + 2.0); // fade in

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audioCtx.destination);

    windLFO.start(now);
    windSource.start(now);
  } catch (e) {
    console.error('Wind synthesis failed', e);
  }
};

const stopWind = () => {
  if (windGain && audioCtx) {
    try {
      const now = audioCtx.currentTime;
      windGain.gain.cancelScheduledValues(now);
      windGain.gain.linearRampToValueAtTime(0, now + 0.8);
      setTimeout(() => {
        if (windSource) {
          windSource.stop();
          windSource = null;
        }
      }, 900);
    } catch (e) {
      console.warn(e);
    }
  }
};

const startStallDrone = (stallType, isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  stopStallDrone(); // clear prior

  if (stallType === 'spice') {
    // low warm sitar-like drone (sawtooth + resonant lowpass)
    const baseFreqs = [110, 220, 330];
    baseFreqs.forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 2, now);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      filter.Q.setValueAtTime(5, now);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.015 / baseFreqs.length, now + 0.3);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc.start(now);
      activeStallOscs.push(osc);
      activeStallGains.push(gainNode);
    });
  } 
  else if (stallType === 'tea') {
    // bubbling hum
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(174.61, now); // F3
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    activeStallOscs.push(osc);
    activeStallGains.push(gainNode);
  } 
  else if (stallType === 'grain') {
    // warm chime pads
    const chord = [261.63, 329.63, 392.00, 523.25]; // C chord
    chord.forEach((f) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.008, now + 0.5);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(now);
      activeStallOscs.push(osc);
      activeStallGains.push(gainNode);
    });
  } 
  else if (stallType === 'clay') {
    // resonant ring modulated pad
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'peaking';
    filter.frequency.setValueAtTime(1000, now);
    filter.Q.setValueAtTime(8, now);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.005, now + 0.3);
    
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    activeStallOscs.push(osc);
    activeStallGains.push(gainNode);
  } 
  else if (stallType === 'fabric') {
    // soft breeze rustle
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130, now);
    
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    
    const lfo = audioCtx.createOscillator();
    lfo.frequency.setValueAtTime(0.5, now);
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(300, now);
    
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.015, now + 0.3);
    
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    lfo.start(now);
    osc.start(now);
    
    activeStallOscs.push(osc);
    activeStallOscs.push(lfo);
    activeStallGains.push(gainNode);
  }
};

const stopStallDrone = () => {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  activeStallGains.forEach((g) => {
    try {
      g.gain.cancelScheduledValues(now);
      g.gain.linearRampToValueAtTime(0, now + 0.3);
    } catch (e) {}
  });
  const copyOscs = [...activeStallOscs];
  setTimeout(() => {
    copyOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch (e) {}
    });
  }, 350);
  activeStallOscs = [];
  activeStallGains = [];
};

const playSpiceSizzle = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  const bufferSize = 0.3 * audioCtx.sampleRate;
  const sizzleBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = sizzleBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = sizzleBuffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(2200, now);

  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, now);
  gainNode.gain.linearRampToValueAtTime(0.02, now + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

  noise.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  noise.start(now);
  noise.stop(now + 0.3);
};

const playBangleClink = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  for (let i = 0; i < 3; i++) {
    const clinkTime = now + i * 0.07;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(2600 + Math.random() * 400, clinkTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(3400 + Math.random() * 400, clinkTime);
    
    gainNode.gain.setValueAtTime(0, clinkTime);
    gainNode.gain.linearRampToValueAtTime(0.008, clinkTime + 0.003);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, clinkTime + 0.07);
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc1.start(clinkTime);
    osc2.start(clinkTime);
    osc1.stop(clinkTime + 0.1);
    osc2.stop(clinkTime + 0.1);
  }
};

const playChaiPouring = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  
  // Synthesize bubbling tea kettle pour
  for (let i = 0; i < 22; i++) {
    const bubbleTime = now + i * 0.035;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.type = 'sine';
    const baseFreq = 900 + Math.random() * 500;
    osc.frequency.setValueAtTime(baseFreq, bubbleTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.4, bubbleTime + 0.045);
    
    gainNode.gain.setValueAtTime(0, bubbleTime);
    gainNode.gain.linearRampToValueAtTime(0.012, bubbleTime + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, bubbleTime + 0.045);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(bubbleTime);
    osc.stop(bubbleTime + 0.05);
  }
};

const playDalSinging = (isMuted) => {
  if (isMuted || !audioCtx) return;
  const now = audioCtx.currentTime;
  // F, G, A, C, D (Pentatonic scale representing singing dal)
  const pentatonic = [349.23, 392.00, 440.00, 523.25, 587.33]; 
  
  pentatonic.forEach((fundamental, idx) => {
    const noteTime = now + idx * 0.15;
    const overtones = [1, 2.01, 3.03, 4.6];
    const gains = [0.025, 0.012, 0.006, 0.003];
    
    overtones.forEach((ratio, overtoneIdx) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * ratio, noteTime);
      
      gainNode.gain.setValueAtTime(0, noteTime);
      gainNode.gain.linearRampToValueAtTime(gains[overtoneIdx], noteTime + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.9 - overtoneIdx * 0.15);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(noteTime);
      osc.stop(noteTime + 1.2);
    });
  });
};

const speakText = (text, isMuted) => {
  if (isMuted || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel(); // cancel current speech
  const utterance = new SpeechSynthesisUtterance(text);
  
  // Find a warm voice if available
  const voices = window.speechSynthesis.getVoices();
  const selectVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('Google') || v.name.includes('Natural')) || voices[0];
  if (selectVoice) utterance.voice = selectVoice;
  
  utterance.rate = 0.9; // speak slightly slower and warmer
  utterance.pitch = 1.05; // slightly higher and warm
  window.speechSynthesis.speak(utterance);
};

// ==========================================
// 2. SHAPES AND CONSTANTS
// ==========================================
const SHAPES = [
  { id: 'moon', icon: '🌙', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30', name: 'Crescent Moon' },
  { id: 'lotus', icon: '🌸', color: 'text-pink-500 bg-pink-500/10 border-pink-500/30', name: 'Pink Lotus' },
  { id: 'leaf', icon: '🍃', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30', name: 'Sleek Leaf' },
  { id: 'bell', icon: '🔔', color: 'text-yellow-600 bg-yellow-600/10 border-yellow-600/30', name: 'Temple Bell' },
  { id: 'sun', icon: '☀️', color: 'text-orange-500 bg-orange-500/10 border-orange-500/30', name: 'Golden Sun' }
];

const STALLS = [
  {
    id: 'spice',
    name: 'Spice Stall',
    color: 'from-orange-500 to-amber-600',
    glow: 'rgba(249, 115, 22, 0.4)',
    icon: (
      <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M19.66 3.6a1 1 0 0 0-1.12.18l-3.23 3.23a4 4 0 0 0-5.66 0l-4.24 4.24a4 4 0 0 0 0 5.66l.71.7a4 4 0 0 0 5.66 0l4.24-4.24a4 4 0 0 0 0-5.66l3.23-3.23a1 1 0 0 0-.59-1.88zM14.5 13.5l-4.24 4.24a2 2 0 0 1-2.83 0l-.7-.7a2 2 0 0 1 0-2.83L11 9.97a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83z" />
        <path d="M7 2a1 1 0 0 0-1 1v2a1 1 0 0 0 2 0V3a1 1 0 0 0-1-1zm14 14h-2a1 1 0 0 0 0 2h2a1 1 0 0 0 0-2z" />
      </svg>
    ),
    description: 'Spice Stall. Sharp smells of dried red chilies, roasted cumin, and yellow turmeric.',
    items: [
      { id: 'chili', name: 'Red Chili', icon: '🌶️', color: 'bg-red-500', priceIcon: '🌙', sound: 'sizzle' },
      { id: 'turmeric', name: 'Turmeric Powder', icon: '🟡', color: 'bg-amber-400', priceIcon: '🍃', sound: 'sizzle' },
      { id: 'cumin', name: 'Roasted Cumin', icon: '🟤', color: 'bg-amber-700', priceIcon: '🔔', sound: 'sizzle' }
    ]
  },
  {
    id: 'fabric',
    name: 'Flower & Fabric Stall',
    color: 'from-pink-500 to-rose-600',
    glow: 'rgba(236, 72, 153, 0.4)',
    icon: (
      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M3 12h18M12 3c3 3 6 4 9 4M12 21c-3-3-6-4-9-4M12 3C9 6 6 7 3 7M12 21c3-3 6-4 9-4" />
      </svg>
    ),
    description: 'Fabric and Flower Stall. Sweet fragrance of orange marigolds and fresh jasmine garlands.',
    items: [
      { id: 'jasmine', name: 'Jasmine Garland', icon: '💮', color: 'bg-white', priceIcon: '🌸', sound: 'bangle' },
      { id: 'marigold', name: 'Marigold Garland', icon: '🌼', color: 'bg-orange-400', priceIcon: '☀️', sound: 'bangle' },
      { id: 'shawl', name: 'Woven Blanket', icon: '🧣', color: 'bg-pink-400', priceIcon: '🔔', sound: 'creak' }
    ]
  },
  {
    id: 'grain',
    name: 'Grain Stall',
    color: 'from-emerald-500 to-teal-600',
    glow: 'rgba(16, 185, 129, 0.4)',
    icon: (
      <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
      </svg>
    ),
    description: 'Grain and Dal Stall. Listen closely! The golden pigeon-peas sing a sweet song.',
    items: [
      { id: 'toordal', name: 'Singing Toor Dal', icon: '💛', color: 'bg-yellow-400', priceIcon: '☀️', sound: 'dal', sings: true },
      { id: 'masoordal', name: 'Orange Masoor', icon: '🧡', color: 'bg-orange-400', priceIcon: '🍃', sound: 'dal' },
      { id: 'basmati', name: 'Basmati Rice', icon: '🍚', color: 'bg-gray-100', priceIcon: '🌙', sound: 'dal' }
    ]
  },
  {
    id: 'clay',
    name: 'Pottery & Bangle Stall',
    color: 'from-teal-600 to-cyan-700',
    glow: 'rgba(13, 148, 136, 0.4)',
    icon: (
      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    description: 'Bangle and Pottery Stall. Glass bangles clinking in the breeze like wind chimes.',
    items: [
      { id: 'claypot', name: 'Clay Pitcher', icon: '🏺', color: 'bg-amber-800', priceIcon: '🔔', sound: 'bangle' },
      { id: 'bangles', name: 'Glass Bangles', icon: '🔵', color: 'bg-cyan-400', priceIcon: '🌸', sound: 'bangle' },
      { id: 'diya', name: 'Brass Oil Lamp', icon: '🪔', color: 'bg-yellow-500', priceIcon: '☀️', sound: 'bangle' }
    ]
  },
  {
    id: 'tea',
    name: 'Tea Stall',
    color: 'from-amber-700 to-yellow-900',
    glow: 'rgba(120, 53, 4, 0.4)',
    icon: (
      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 10h1a3 3 0 013 3v1a3 3 0 01-3 3h-1m-4-7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v7a6 6 0 006 6h2a6 6 0 006-6v-1M9 1v2M13 1v2M5 1v2" />
      </svg>
    ),
    description: 'Tea Stall. Warm steam of boiling masala chai with cardamoms and ginger.',
    items: [
      { id: 'masalachai', name: 'Masala Chai', icon: '☕', color: 'bg-amber-600', priceIcon: '🌙', sound: 'chai' },
      { id: 'herbaltea', name: 'Cardamom Infusion', icon: '🍵', color: 'bg-emerald-600', priceIcon: '🍃', sound: 'chai' }
    ]
  }
];

export default function Bazaar() {
  const navigate = useNavigate();
  
  // App States: 'welcome' | 'transition' | 'plaza'
  const [step, setStep] = useState('welcome');
  const [name, setName] = useState('Amma');
  const [shape, setShape] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [activeStall, setActiveStall] = useState(null);
  const [hoveredStall, setHoveredStall] = useState(null);
  const [cart, setCart] = useState([]);
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [cartPos, setCartPos] = useState({ x: 0, y: 0 });
  const [cartVelocity, setCartVelocity] = useState(0);
  
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  const particles = useRef([]);
  const lastCartPos = useRef({ x: 0, y: 0 });
  const lastCreakTime = useRef(0);

  // ==========================================
  // 3. CANVAS PARTICLE SYSTEM (VISUAL AROMAS)
  // ==========================================
  useEffect(() => {
    if (step !== 'plaza' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Generate particles from hovered or active stall
      const targetStallId = activeStall || hoveredStall;
      if (targetStallId) {
        const stallEl = document.getElementById(`stall-${targetStallId}`);
        if (stallEl) {
          const rect = stallEl.getBoundingClientRect();
          const startX = rect.left + rect.width / 2;
          const startY = rect.top + rect.height / 2;
          
          // Spawn rate based on state
          const spawnCount = activeStall ? 4 : 2;
          for (let k = 0; k < spawnCount; k++) {
            let color = '249, 115, 22'; // orange
            let type = 'smoke';
            
            if (targetStallId === 'fabric') { color = '236, 72, 153'; type = 'petal'; }
            if (targetStallId === 'grain') { color = '234, 179, 8'; type = 'sparkle'; }
            if (targetStallId === 'clay') { color = '20, 184, 166'; type = 'ring'; }
            if (targetStallId === 'tea') { color = '161, 98, 7'; type = 'steam'; }
            
            particles.current.push({
              x: startX,
              y: startY,
              vx: (Math.random() - 0.5) * 2 - (isDarkMode ? 0.3 : 0.8), // drift left representing altitude wind
              vy: (Math.random() - 0.5) * 2 - 1.2,
              size: Math.random() * 8 + 4,
              alpha: 0.9,
              color,
              type,
              rotation: Math.random() * Math.PI * 2,
              rotSpeed: (Math.random() - 0.5) * 0.05,
              life: 1.0,
              decay: Math.random() * 0.015 + 0.005
            });
          }
        }
      }
      
      // Update and Draw Particles
      particles.current = particles.current.filter(p => {
        p.life -= p.decay;
        p.alpha = p.life;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;
        
        // Attract toward user cursor to simulate smelling it
        const dx = cursorPos.x - p.x;
        const dy = cursorPos.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 400) {
          const force = (400 - dist) / 400 * 0.025;
          p.vx += dx * force;
          p.vy += dy * force;
        }
        
        ctx.save();
        ctx.globalAlpha = p.alpha;
        
        if (p.type === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = `rgb(${p.color})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
          ctx.fill();
        } 
        else if (p.type === 'sparkle') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = `rgb(${p.color})`;
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            ctx.lineTo(0, -p.size);
            ctx.rotate(Math.PI / 2);
          }
          ctx.closePath();
          ctx.fill();
        } 
        else if (p.type === 'ring') {
          ctx.strokeStyle = `rgba(${p.color}, ${p.alpha})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (2 - p.life), 0, Math.PI * 2);
          ctx.stroke();
        }
        else if (p.type === 'steam') {
          ctx.fillStyle = `rgba(230, 220, 200, ${p.alpha * 0.5})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 + (1 - p.life) * 1.5), 0, Math.PI * 2);
          ctx.fill();
        }
        else { // smoke / spices
          ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.restore();
        return p.life > 0;
      });
      
      requestRef.current = requestAnimationFrame(animate);
    };
    
    requestRef.current = requestAnimationFrame(animate);
    
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(requestRef.current);
    };
  }, [step, hoveredStall, activeStall, cursorPos, isDarkMode]);

  // ==========================================
  // 4. GOAT CART CURSOR PHYSICS & SOUNDS
  // ==========================================
  useEffect(() => {
    if (step !== 'plaza') return;
    
    const handleMouseMove = (e) => {
      setCursorPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    
    // Lerp cart toward cursor with delay
    const updateCart = () => {
      setCartPos(prev => {
        // Target is slightly behind/to the right of cursor
        const targetX = cursorPos.x + 65;
        const targetY = cursorPos.y + 65;
        
        const dx = targetX - prev.x;
        const dy = targetY - prev.y;
        
        const speed = 0.075; // slow loyal goat follow speed
        const nextX = prev.x + dx * speed;
        const nextY = prev.y + dy * speed;
        
        // Calculate velocity for wheel spin & creak sounds
        const vx = nextX - lastCartPos.current.x;
        const vy = nextY - lastCartPos.current.y;
        const velocity = Math.sqrt(vx * vx + vy * vy);
        setCartVelocity(velocity);
        
        lastCartPos.current = { x: nextX, y: nextY };
        
        // Trigger creak sound periodically if moving fast
        if (velocity > 2 && Date.now() - lastCreakTime.current > 1200) {
          playCreak(isMuted);
          lastCreakTime.current = Date.now();
        }
        
        return { x: nextX, y: nextY };
      });
      
      requestAnimationFrame(updateCart);
    };
    
    const animId = requestAnimationFrame(updateCart);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
    };
  }, [step, cursorPos, isMuted]);

  // ==========================================
  // 5. SOUND TOGGLE HANDLING
  // ==========================================
  useEffect(() => {
    if (isMuted) {
      stopWind();
      stopStallDrone();
    } else {
      if (step === 'plaza') {
        initAudio();
        startWind(false);
      }
    }
  }, [isMuted, step]);

  // ==========================================
  // 6. ENTRANCE ACTION
  // ==========================================
  const handleEnterBazaar = () => {
    if (!shape) {
      speakText("Please tap a shape that feels like home first.", isMuted);
      return;
    }
    initAudio();
    setStep('transition');
    
    // Voice Greeting
    setTimeout(() => {
      speakText(`Namaste, ${name}. Welcome to Akash Bazaar.`, isMuted);
    }, 500);
    
    // Play bells and wind
    playTinkle(isMuted);
    startWind(isMuted);
    
    // Redirect to plaza after transition
    setTimeout(() => {
      setStep('plaza');
    }, 3800);
  };

  // ==========================================
  // 7. STALL INTERACTIONS
  // ==========================================
  const handleHoverStall = (stallId) => {
    setHoveredStall(stallId);
    if (stallId) {
      const stall = STALLS.find(s => s.id === stallId);
      if (stall) {
        startStallDrone(stallId, isMuted);
        speakText(stall.description, isMuted);
      }
    } else {
      stopStallDrone();
    }
  };

  const handleOpenStall = (stallId) => {
    setActiveStall(stallId);
    const stall = STALLS.find(s => s.id === stallId);
    if (stall) {
      speakText(`Entering the ${stall.name}. Tap any item to put it in your cart.`, isMuted);
    }
  };

  const handleAddItemToCart = (item, stallId) => {
    // Play item specific sound
    if (item.sound === 'sizzle') playSpiceSizzle(isMuted);
    if (item.sound === 'bangle') playBangleClink(isMuted);
    if (item.sound === 'chai') playChaiPouring(isMuted);
    if (item.sound === 'dal') {
      if (item.sings) {
        playDalSinging(isMuted);
      } else {
        playTinkle(isMuted);
      }
    }
    
    setCart(prev => [...prev, { ...item, uniqueId: Date.now() }]);
    speakText(`Adding ${item.name} to your loyal goat cart.`, isMuted);
  };

  // ==========================================
  // 8. CHECKOUT FLOW
  // ==========================================
  const handleOpenCheckout = () => {
    if (cart.length === 0) {
      speakText("Your goat cart is empty! Put some grains or chai in it first.", isMuted);
      return;
    }
    setCheckoutMode(true);
    // Describe cart content vocally
    const itemNames = cart.map(i => i.name).reduce((acc, current) => {
      acc[current] = (acc[current] || 0) + 1;
      return acc;
    }, {});
    
    const listString = Object.entries(itemNames)
      .map(([k, v]) => `${v} sack of ${k}`)
      .join(', and ');
      
    speakText(`You have ${listString} in your cart. Match your identity shape to barter.`, isMuted);
  };

  const handleCompleteBarter = (selectedShapeId) => {
    if (selectedShapeId === shape.id) {
      setCheckoutSuccess(true);
      speakText(`Barter successful! Dhanyavaad, ${name}. Your loyal goat will follow you home.`, isMuted);
      setCart([]);
      setTimeout(() => {
        setCheckoutSuccess(false);
        setCheckoutMode(false);
      }, 4000);
    } else {
      speakText("That shape does not feel like home. Tap your identity shape to complete.", isMuted);
      // Play a soft warning chime
      if (audioCtx && !isMuted) {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(180, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    }
  };

  const handleExitBazaar = () => {
    speakText(`Namaste, ${name}. The market remembers your shape. Go safely.`, isMuted);
    stopWind();
    stopStallDrone();
    setStep('welcome');
    setCart([]);
    setShape(null);
    setCheckoutMode(false);
  };

  // Theme styling based on mode
  const bgTheme = isDarkMode 
    ? 'bg-gradient-to-b from-[#0b0c16] via-[#12132b] to-[#1a183d]' 
    : 'bg-gradient-to-b from-[#FCECD8] via-[#FAF1E3] to-[#F1E4CE]';
  const textTheme = isDarkMode ? 'text-gray-100' : 'text-[#5d4037]';
  const cardTheme = isDarkMode ? 'bg-[#181a30]/80 border-indigo-500/20' : 'bg-[#FAF8F5]/90 border-[#e0d4c3]';

  return (
    <div className={`min-h-screen ${bgTheme} ${textTheme} relative transition-all duration-1000 overflow-hidden font-serif`}>
      
      {/* Cloud Layers / Floating lanterns */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-10 -left-20 w-96 h-40 bg-white/30 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '8s' }}></div>
        <div className="absolute bottom-20 -right-20 w-[450px] h-48 bg-white/20 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '12s' }}></div>
        {isDarkMode && (
          <>
            {/* Glowing floating lights like sky lanterns */}
            <div className="absolute top-[20%] left-[30%] w-3 h-4 bg-orange-400 rounded-full blur-[2px] animate-bounce" style={{ animationDuration: '6s' }}></div>
            <div className="absolute top-[45%] left-[75%] w-2.5 h-3.5 bg-amber-400 rounded-full blur-[2px] animate-bounce" style={{ animationDuration: '4s' }}></div>
            <div className="absolute top-[70%] left-[15%] w-3.5 h-5 bg-red-400 rounded-full blur-[2px] animate-bounce" style={{ animationDuration: '9s' }}></div>
          </>
        )}
      </div>

      {/* =======================================================
          TOP BAR CONTROLS
          ======================================================= */}
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-50">
        {/* Time of Day Switch */}
        <button
          onClick={() => {
            setIsDarkMode(!isDarkMode);
            playTinkle(isMuted);
          }}
          className={`p-3 rounded-full border transition-all shadow-md flex items-center justify-center cursor-pointer ${
            isDarkMode 
              ? 'bg-indigo-950/80 text-amber-300 border-indigo-500/20 hover:bg-indigo-900' 
              : 'bg-white/95 text-[#a85507] border-[#e0d4c3] hover:bg-orange-50'
          }`}
          title="Toggle Day/Night"
        >
          {isDarkMode ? '☀️' : '🌙'}
        </button>

        {/* Brand / Navigation Switch */}
        <div className="hidden md:flex items-center space-x-3 bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 text-xs">
          <span>Akash Cloudscape</span>
          <button 
            onClick={() => navigate('/dashboard')} 
            className="px-3 py-1 bg-[#5d4037] text-white rounded-full font-sans hover:bg-[#4e342e] transition-colors"
          >
            Job Tracker Portal
          </button>
        </div>

        {/* Mute and Log Out */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-3 rounded-full border transition-all shadow-md flex items-center justify-center cursor-pointer ${
              isDarkMode 
                ? 'bg-indigo-950/80 text-indigo-200 border-indigo-500/20' 
                : 'bg-white/95 text-[#5d4037] border-[#e0d4c3]'
            }`}
            title={isMuted ? 'Unmute voice & sound' : 'Mute voice & sound'}
          >
            {isMuted ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6L4.5 9H1.5v6h3l4.5 3.75V5.25z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
              </svg>
            )}
          </button>
          
          {step !== 'welcome' && (
            <button
              onClick={handleExitBazaar}
              className={`p-3 rounded-full border transition-all shadow-md flex items-center justify-center cursor-pointer ${
                isDarkMode 
                  ? 'bg-red-950/80 text-red-300 border-red-500/20 hover:bg-red-900' 
                  : 'bg-white/95 text-red-700 border-red-200 hover:bg-red-50'
              }`}
              title="Return to bazaar gate"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* =======================================================
          STAGE 1: WELCOME SCREEN
          ======================================================= */}
      {step === 'welcome' && (
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
          <div className="text-center mb-8 animate-fade-in-up">
            <h2 className="text-sm tracking-[0.2em] font-sans font-medium uppercase opacity-75 mb-2">
              Ten Thousand Feet Above the Clouds
            </h2>
            <h1 className="text-5xl md:text-7xl font-bold font-display tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-[#d84315] to-[#4e342e]">
              Akash Bazaar
            </h1>
            <p className="italic text-base md:text-lg opacity-80 mt-2 max-w-lg mx-auto">
              A market with no signs. Only sound, smell, and the colour of a thing.
            </p>
          </div>

          {/* Identity shape card */}
          <div className={`w-full max-w-xl p-8 rounded-3xl border shadow-xl backdrop-blur-lg flex flex-col items-center animate-fade-in-up ${cardTheme}`}>
            <h3 className="text-xl md:text-2xl text-center font-display mb-8">
              Tap the shape that feels like home
            </h3>
            
            {/* Shape Grid */}
            <div className="flex justify-center flex-wrap gap-4 mb-8">
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setShape(s);
                    playTinkle(isMuted);
                    speakText(`You chose the ${s.name}.`, isMuted);
                  }}
                  className={`w-16 h-16 rounded-full border-2 flex items-center justify-center text-3xl transition-all duration-300 transform cursor-pointer ${
                    shape?.id === s.id 
                      ? `${s.color.split(' ')[0]} ${s.color.split(' ')[1]} border-current scale-110 shadow-lg` 
                      : 'bg-white/60 border-gray-200 text-gray-400 hover:border-gray-400 hover:scale-105'
                  }`}
                  title={s.name}
                >
                  <span>{s.icon}</span>
                </button>
              ))}
            </div>

            {/* Input name panel */}
            <div className="w-full max-w-sm flex flex-col items-center gap-4 mb-4">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Write your name"
                className="w-full text-center px-4 py-3 rounded-full bg-white/80 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#5d4037]/30 text-lg font-sans"
              />
              <button
                onClick={handleEnterBazaar}
                className="w-full py-3.5 rounded-full bg-[#5d4037] text-white font-sans text-lg font-bold hover:bg-[#4e342e] active:scale-98 transition-all shadow-md cursor-pointer"
              >
                Enter the bazaar
              </button>
            </div>

            <p className="text-xs text-center opacity-60 font-sans mt-2">
              No password. No letters. The market will remember your shape.
            </p>
          </div>

          <div className="mt-12 text-center max-w-md opacity-60 italic text-xs px-4">
            "Your favourite dal sings from the spice stall, and your cart follows you like a loyal goat."
          </div>
        </div>
      )}

      {/* =======================================================
          STAGE 2: TRANSITION SCREEN
          ======================================================= */}
      {step === 'transition' && (
        <div className="min-h-screen flex flex-col items-center justify-center relative">
          <div className="relative flex items-center justify-center mb-8">
            {/* Ripples pulsing around central gate */}
            <div className="absolute w-24 h-24 border border-amber-500/30 rounded-full animate-ping" style={{ animationDuration: '2.5s' }}></div>
            <div className="absolute w-16 h-16 border-2 border-amber-500/50 rounded-full animate-ping" style={{ animationDuration: '1.8s' }}></div>
            <div className="w-8 h-8 bg-amber-500 rounded-full shadow-[0_0_20px_rgba(245,158,11,0.8)]"></div>
          </div>
          
          <h2 className="text-2xl font-display font-medium tracking-widest animate-pulse opacity-80">
            Walking...
          </h2>
          <p className="text-xs font-sans uppercase tracking-[0.3em] opacity-50 mt-2">
            Ascending 10,000 feet
          </p>
        </div>
      )}

      {/* =======================================================
          STAGE 3: PLAZA (FLOATING PLAZA)
          ======================================================= */}
      {step === 'plaza' && (
        <div className="min-h-screen relative w-full flex flex-col justify-between p-6 select-none">
          
          {/* Immersive smell canvas */}
          <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

          {/* Plaza Title Greeting */}
          <div className="text-center mt-20 z-20">
            <p className="text-xs uppercase tracking-[0.25em] opacity-75 mb-1 font-sans">
              Walk where your nose pulls you
            </p>
            <h1 className="text-4xl md:text-5xl font-bold font-display">
              Namaste, <span className="text-orange-500">{name}.</span>
            </h1>
          </div>

          {/* FLOATING STALLS AREA */}
          <div className="flex-grow w-full max-w-6xl mx-auto flex items-center justify-center relative min-h-[350px]">
            {STALLS.map((s, idx) => {
              // Position stalls in a circle path
              const angle = (idx * 2 * Math.PI) / STALLS.length - Math.PI / 2;
              const radius = 180; // Distance from center
              const xPos = Math.cos(angle) * radius;
              const yPos = Math.sin(angle) * radius;
              
              // Custom float delay
              const floatDelay = `${idx * 0.4}s`;

              return (
                <div
                  key={s.id}
                  id={`stall-${s.id}`}
                  style={{
                    transform: `translate(${xPos}px, ${yPos}px)`,
                    animationDelay: floatDelay
                  }}
                  onMouseEnter={() => handleHoverStall(s.id)}
                  onMouseLeave={() => handleHoverStall(null)}
                  onClick={() => handleOpenStall(s.id)}
                  className={`absolute w-28 h-28 md:w-32 md:h-32 rounded-full bg-gradient-to-tr ${s.color} hover:scale-110 active:scale-95 transition-all duration-300 flex flex-col items-center justify-center cursor-pointer shadow-lg animate-bounce z-20`}
                >
                  {/* Outer Glowing Ring */}
                  <div 
                    className="absolute inset-0 rounded-full blur-xl scale-110 opacity-70 transition-opacity hover:opacity-100"
                    style={{ backgroundColor: s.glow }}
                  ></div>
                  
                  {/* Stall Icon */}
                  <div className="relative z-10 flex flex-col items-center gap-1">
                    {s.icon}
                    {/* Tiny identifier shape on stall for visual cue */}
                    {s.id === 'spice' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">🌶️</span>}
                    {s.id === 'fabric' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">🧣</span>}
                    {s.id === 'grain' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">🌾</span>}
                    {s.id === 'clay' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">🏺</span>}
                    {s.id === 'tea' && <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">☕</span>}
                  </div>
                  
                  {/* Visual scent clouds indicators */}
                  <div className="absolute bottom-2 w-1.5 h-1.5 rounded-full bg-white/50 animate-ping"></div>

                  {/* Tooltip display */}
                  {hoveredStall === s.id && (
                    <div className="absolute -bottom-10 bg-[#FAF8F5] border border-[#e0d4c3] text-[#5d4037] px-3 py-1 rounded-full text-xs font-sans shadow-md whitespace-nowrap z-30 animate-fade-in-up">
                      {s.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* LOYAL GOAT CART COMPANION (Cursor follower) */}
          <div
            style={{
              left: `${cartPos.x}px`,
              top: `${cartPos.y}px`,
              transform: `translate(-50%, -50%) scale(${1 + Math.min(cartVelocity * 0.015, 0.15)})`
            }}
            onClick={() => {
              playTinkle(isMuted);
              speakText("Meh! Your loyal cart follows you.", isMuted);
            }}
            className="fixed w-18 h-18 pointer-events-auto cursor-pointer z-30 transition-transform select-none"
            title="Your Goat Cart"
          >
            {/* Goat Cart Graphics */}
            <div className="relative w-full h-full">
              {/* Pulsing glow if items inside */}
              {cart.length > 0 && (
                <div className="absolute -inset-2 rounded-full bg-amber-400/25 blur-sm animate-pulse"></div>
              )}
              
              {/* Cute Wooden Goat Cart SVG */}
              <svg className="w-full h-full drop-shadow-md text-[#8d6e63]" viewBox="0 0 64 64" fill="currentColor">
                {/* Wheels */}
                <circle cx="18" cy="46" r="8" fill="#5d4037" className="animate-spin" style={{ animationDuration: `${Math.max(2 / (cartVelocity + 0.1), 0.1)}s` }} />
                <circle cx="46" cy="46" r="8" fill="#5d4037" className="animate-spin" style={{ animationDuration: `${Math.max(2 / (cartVelocity + 0.1), 0.1)}s` }} />
                {/* Wood Frame */}
                <path d="M10 24h44v14H10z" fill="#8d6e63" />
                <path d="M8 22h48v3H8z" fill="#795548" />
                {/* Goat Head at front */}
                <path d="M50 24h8l2 6v6h-6l-4-12z" fill="#d7ccc8" />
                {/* Goat Horn */}
                <path d="M54 24l-3-6h2l3 6z" fill="#8d6e63" />
                {/* Goat ear */}
                <path d="M51 25v4l-3-2z" fill="#795548" />
                {/* Goat Eye */}
                <circle cx="56" cy="27" r="1" fill="#000" />
                {/* Reins tether */}
                <path d="M12 24v-6h4v6" fill="none" stroke="#5d4037" strokeWidth="2" />
              </svg>

              {/* Basket Contents Badge / Counters */}
              {cart.length > 0 && (
                <div className="absolute -top-3 -right-2 bg-amber-600 text-white text-[10px] w-6 h-6 rounded-full flex items-center justify-center font-sans font-bold border-2 border-white shadow-md animate-bounce">
                  {cart.length}
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM NAVIGATION GUIDANCE & CHECKOUT LINK */}
          <div className="flex flex-col items-center gap-3 w-full mb-4 z-20">
            <p className="italic text-xs opacity-75 text-center px-4">
              Hover any glow to hear it. Tap to enter.
            </p>
            
            {cart.length > 0 && (
              <button
                onClick={handleOpenCheckout}
                className="px-8 py-3.5 rounded-full bg-[#e65100] text-white text-lg font-bold font-sans hover:bg-[#ef6c00] active:scale-98 transition-all shadow-lg flex items-center gap-2 animate-pulse cursor-pointer"
              >
                🎒 Tap Shape to Barter ({cart.length})
              </button>
            )}
          </div>

        </div>
      )}

      {/* =======================================================
          STALL DETAIL OVERLAY (MODAL)
          ======================================================= */}
      {activeStall && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className={`w-full max-w-2xl rounded-3xl p-8 border shadow-2xl relative flex flex-col ${cardTheme}`}>
            
            {/* Close button */}
            <button
              onClick={() => {
                setActiveStall(null);
                stopStallDrone();
                playTinkle(isMuted);
              }}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              ✕
            </button>
            
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <span className={`w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-tr ${STALLS.find(s => s.id === activeStall)?.color}`}>
                {STALLS.find(s => s.id === activeStall)?.icon}
              </span>
              <h3 className="text-2xl font-bold font-display">
                {STALLS.find(s => s.id === activeStall)?.name}
              </h3>
            </div>

            <p className="italic opacity-80 mb-8 font-serif">
              {STALLS.find(s => s.id === activeStall)?.description}
            </p>

            {/* Item Bowl Options Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              {STALLS.find(s => s.id === activeStall)?.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleAddItemToCart(item, activeStall)}
                  onMouseEnter={() => speakText(`${item.name}. Costs one ${SHAPES.find(sh => sh.id === item.priceIcon)?.name} shape.`, isMuted)}
                  className="p-5 rounded-2xl bg-white border border-gray-100 hover:border-amber-400 hover:scale-105 active:scale-98 transition-all duration-300 shadow-sm flex flex-col items-center justify-between text-[#5d4037] group relative cursor-pointer"
                >
                  {/* Singing aura if it sings */}
                  {item.sings && (
                    <div className="absolute inset-0 rounded-2xl border-2 border-yellow-400 animate-ping opacity-25"></div>
                  )}

                  {/* Icon */}
                  <span className="text-5xl mb-4 group-hover:animate-bounce">{item.icon}</span>
                  
                  {/* Name */}
                  <span className="font-sans font-semibold text-sm mb-2 text-center">{item.name}</span>
                  
                  {/* Price Tag (Visual Shapes Only) */}
                  <div className="flex items-center gap-1 mt-2 bg-orange-50 text-orange-800 text-[10px] px-2 py-0.5 rounded-full font-sans">
                    <span>Barter:</span>
                    <span className="text-xs">{SHAPES.find(sh => sh.id === item.priceIcon)?.icon}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="text-center text-xs opacity-60 font-sans">
              Hover items to hear their names. Tap to purchase.
            </div>

          </div>
        </div>
      )}

      {/* =======================================================
          BARTER / CHECKOUT OVERLAY (MODAL)
          ======================================================= */}
      {checkoutMode && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in-up">
          <div className={`w-full max-w-xl rounded-3xl p-8 border shadow-2xl text-center relative flex flex-col items-center ${cardTheme}`}>
            
            {!checkoutSuccess ? (
              <>
                {/* Close */}
                <button
                  onClick={() => setCheckoutMode(false)}
                  className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 text-gray-500 hover:text-gray-800 cursor-pointer"
                >
                  ✕
                </button>
                
                <h3 className="text-2xl font-bold font-display mb-4">Complete Barter</h3>
                <p className="italic mb-6">
                  Verify your basket and tap your personal shape that "feels like home" to pay.
                </p>

                {/* Grid of items in cart */}
                <div className="flex flex-wrap justify-center gap-3 max-h-36 overflow-y-auto mb-8 bg-white/50 p-4 rounded-xl border border-gray-100">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-100 rounded-full text-xs font-sans text-[#5d4037]">
                      <span className="text-lg">{item.icon}</span>
                      <span>{item.name}</span>
                      <span className="text-amber-600 font-bold ml-1">{SHAPES.find(sh => sh.id === item.priceIcon)?.icon}</span>
                    </div>
                  ))}
                </div>

                {/* Identity Shape Match Options */}
                <h4 className="text-sm uppercase tracking-wider mb-4 font-sans font-semibold opacity-70">
                  Which shape matches your home?
                </h4>
                <div className="flex justify-center flex-wrap gap-4 mb-6">
                  {SHAPES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleCompleteBarter(s.id)}
                      className={`w-14 h-14 rounded-full border flex items-center justify-center text-2xl bg-white hover:border-amber-500 hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-sm`}
                      title={s.name}
                    >
                      <span>{s.icon}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-12 flex flex-col items-center animate-bounce">
                <span className="text-6xl mb-6">🐐✨</span>
                <h3 className="text-3xl font-display font-bold text-emerald-600">Barter Complete!</h3>
                <p className="italic text-[#5d4037] opacity-80 mt-2 max-w-xs mx-auto">
                  Dhanyavaad, Amma. Your load is balanced, and your loyal goat cart follows you home safely.
                </p>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
