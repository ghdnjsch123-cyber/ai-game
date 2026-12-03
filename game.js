// ==========================================
// LEAGUE OF SURVIVORS - 협곡 서바이버
// ==========================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// UI Elements
const startScreen = document.getElementById('start-screen');
const hud = document.getElementById('hud');
const bossHud = document.getElementById('boss-hud');
const bossWarning = document.getElementById('boss-warning');
const augmentModal = document.getElementById('augment-modal');
const augmentCardsEl = document.getElementById('augment-cards');
const gameoverModal = document.getElementById('gameover-modal');
const pauseModal = document.getElementById('pause-modal');
const relicModal = document.getElementById('relic-modal');
const relicCardsEl = document.getElementById('relic-cards');

// Sound Synthesizer (Web Audio API)
const Sound = {
  ctx: null,
  enabled: true,
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  play(freq, type = 'sine', duration = 0.08, vol = 0.08, slide = 0) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (slide !== 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (_) {}
  },
  hit() { this.play(180, 'triangle', 0.05, 0.05, -80); },
  shoot() { this.play(420, 'sine', 0.06, 0.04, -150); },
  gem() { this.play(720, 'sine', 0.06, 0.04, 220); },
  dash() { this.play(320, 'sawtooth', 0.12, 0.06, 300); },
  ult() { this.play(220, 'sawtooth', 0.35, 0.1, 440); },
  levelup() {
    this.play(523, 'triangle', 0.12, 0.09);
    setTimeout(() => this.play(659, 'triangle', 0.12, 0.09), 90);
    setTimeout(() => this.play(784, 'triangle', 0.22, 0.1), 180);
  },
  boss() {
    this.play(110, 'sawtooth', 0.4, 0.12, -30);
    setTimeout(() => this.play(95, 'sawtooth', 0.45, 0.12, -20), 250);
  }
};

// Full-Body Transparent Champion SVG Sprites
const CHAMPION_SVG = {
  ezreal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
    <!-- Cape / Scarf tail -->
    <path d="M32 56 L18 76 L34 74 Z" fill="#1e5f74"/>
    <!-- Body / Tunic -->
    <path d="M35 50 L65 50 L68 84 L32 84 Z" fill="#1e40af" stroke="#0f172a" stroke-width="2.5"/>
    <path d="M38 50 L62 50 L50 68 Z" fill="#c8aa6e"/>
    <!-- Scarf -->
    <path d="M34 48 Q50 58 66 48 L64 56 Q50 64 36 56 Z" fill="#38bdf8"/>
    <!-- Left Arm + Hextech Gauntlet -->
    <path d="M65 54 L82 64 L78 74 L63 64 Z" fill="#0ac8b9" stroke="#c8aa6e" stroke-width="2"/>
    <circle cx="82" cy="68" r="7" fill="#67e8f9" stroke="#0ac8b9" stroke-width="2"/>
    <!-- Right Arm -->
    <path d="M35 54 L22 68 L28 73 L38 62 Z" fill="#fbd3b6" stroke="#0f172a" stroke-width="2"/>
    <!-- Head -->
    <circle cx="50" cy="34" r="17" fill="#fbd3b6" stroke="#0f172a" stroke-width="2"/>
    <!-- Spiky Blonde Hair -->
    <path d="M31 32 Q32 10 50 10 Q68 10 69 32 Q58 22 50 24 Q42 22 31 32 Z" fill="#facc15" stroke="#0f172a" stroke-width="1.5"/>
    <polygon points="34,20 42,6 48,18 56,5 62,18 68,12 67,26 33,26" fill="#facc15"/>
    <!-- Goggles -->
    <rect x="36" y="18" width="12" height="8" rx="3" fill="#0ac8b9" stroke="#c8aa6e" stroke-width="2"/>
    <rect x="52" y="18" width="12" height="8" rx="3" fill="#0ac8b9" stroke="#c8aa6e" stroke-width="2"/>
    <!-- Eyes -->
    <circle cx="44" cy="35" r="2.2" fill="#0f172a"/>
    <circle cx="56" cy="35" r="2.2" fill="#0f172a"/>
  </svg>`,

  garen: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 120">
    <!-- Blue Cape -->
    <path d="M32 48 L78 48 L86 92 L24 92 Z" fill="#1d4ed8"/>
    <!-- Great Sword (Right Hand) -->
    <path d="M84 18 L92 18 L90 72 L86 72 Z" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>
    <rect x="78" y="68" width="20" height="5" rx="2" fill="#c8aa6e"/>
    <rect x="86" y="73" width="4" height="10" fill="#78350f"/>
    <!-- Armor Torso -->
    <path d="M32 48 L78 48 L74 86 L36 86 Z" fill="#94a3b8" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M46 54 L64 54 L55 76 Z" fill="#c8aa6e"/>
    <!-- Massive Pauldrons -->
    <path d="M14 54 Q22 32 40 46 L38 64 L16 64 Z" fill="#cbd5e1" stroke="#c8aa6e" stroke-width="3"/>
    <path d="M96 54 Q88 32 70 46 L72 64 L94 64 Z" fill="#cbd5e1" stroke="#c8aa6e" stroke-width="3"/>
    <!-- Head -->
    <rect x="40" y="20" width="30" height="30" rx="10" fill="#f1c29b" stroke="#1e293b" stroke-width="2"/>
    <path d="M38 28 Q38 10 55 10 Q72 10 72 28 Q62 18 55 20 Q48 18 38 28 Z" fill="#4a3222"/>
    <circle cx="49" cy="34" r="2.2" fill="#1d4ed8"/>
    <circle cx="61" cy="34" r="2.2" fill="#1d4ed8"/>
  </svg>`,

  ahri: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 120">
    <!-- Nine-Tails Fan -->
    <path d="M55 78 Q12 64 16 40 Q32 44 45 72 Z" fill="#f8fafc" stroke="#d96bff" stroke-width="2"/>
    <path d="M55 78 Q98 64 94 40 Q78 44 65 72 Z" fill="#f8fafc" stroke="#d96bff" stroke-width="2"/>
    <path d="M55 78 Q20 92 14 72 Q28 66 48 76 Z" fill="#f1f5f9" stroke="#d96bff" stroke-width="1.5"/>
    <path d="M55 78 Q90 92 96 72 Q82 66 62 76 Z" fill="#f1f5f9" stroke="#d96bff" stroke-width="1.5"/>
    <!-- Dress / Hanbok -->
    <path d="M40 50 L70 50 L78 88 L32 88 Z" fill="#be123c" stroke="#f8fafc" stroke-width="2"/>
    <path d="M46 50 L64 50 L60 72 L50 72 Z" fill="#fdf2f8"/>
    <!-- Fox Orb -->
    <circle cx="84" cy="64" r="9" fill="#0ac8b9" stroke="#ffffff" stroke-width="2"/>
    <!-- Head & Hair -->
    <path d="M36 36 Q34 58 44 62 L66 62 Q76 58 74 36 Z" fill="#1e1526"/>
    <polygon points="36,28 30,8 48,20" fill="#1e1526" stroke="#d96bff" stroke-width="1.5"/>
    <polygon points="74,28 80,8 62,20" fill="#1e1526" stroke="#d96bff" stroke-width="1.5"/>
    <circle cx="55" cy="36" r="15" fill="#ffe0d1"/>
    <path d="M40 32 Q48 20 55 24 Q62 20 70 32 Q62 26 55 28 Q48 26 40 32 Z" fill="#1e1526"/>
    <circle cx="49" cy="37" r="2.2" fill="#fbbf24"/>
    <circle cx="61" cy="37" r="2.2" fill="#fbbf24"/>
  </svg>`
};

// Full-Body League of Legends Monster & Minion SVG Sprites
const ENEMY_SVG = {
  // 1. 근접 미니언 (전사 미니언)
  melee_minion: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 90">
    <!-- Red Cloak -->
    <path d="M20 34 Q40 16 60 34 L66 72 L14 72 Z" fill="#dc2626" stroke="#450a0a" stroke-width="2.5"/>
    <!-- Hood Shadow & Glowing Eyes -->
    <ellipse cx="40" cy="42" rx="14" ry="12" fill="#1c1917"/>
    <circle cx="35" cy="42" r="2.8" fill="#fde047"/>
    <circle cx="45" cy="42" r="2.8" fill="#fde047"/>
    <!-- Shield (Left) -->
    <path d="M8 46 L26 46 L24 72 L12 72 Z" fill="#94a3b8" stroke="#f59e0b" stroke-width="2.5"/>
    <!-- Sword (Right) -->
    <path d="M62 28 L68 28 L66 60 L62 60 Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>
  </svg>`,

  // 2. 원거리 미니언 (마법사 미니언)
  ranged_minion: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 90">
    <!-- Wizard Hat -->
    <polygon points="40,6 16,38 64,38" fill="#6d28d9" stroke="#2e1065" stroke-width="2.5"/>
    <path d="M22 38 L58 38 L64 74 L16 74 Z" fill="#7c3aed" stroke="#2e1065" stroke-width="2.5"/>
    <!-- Face Shadow & Eyes -->
    <ellipse cx="40" cy="46" rx="12" ry="9" fill="#0f0720"/>
    <circle cx="35" cy="46" r="2.6" fill="#c084fc"/>
    <circle cx="45" cy="46" r="2.6" fill="#c084fc"/>
    <!-- Magic Staff -->
    <line x1="66" y1="22" x2="66" y2="74" stroke="#78350f" stroke-width="4"/>
    <circle cx="66" cy="20" r="6" fill="#d8b4fe" stroke="#9333ea" stroke-width="2"/>
  </svg>`,

  // 3. 대포 미니언
  cannon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90">
    <!-- Cart Body -->
    <rect x="16" y="42" width="58" height="26" rx="6" fill="#991b1b" stroke="#fbbf24" stroke-width="3"/>
    <!-- Cannon Barrel -->
    <rect x="44" y="22" width="38" height="18" rx="4" fill="#334155" stroke="#fbbf24" stroke-width="2.5"/>
    <circle cx="80" cy="31" r="6" fill="#0f172a"/>
    <!-- Driver Helm -->
    <circle cx="34" cy="34" r="11" fill="#dc2626" stroke="#fbbf24" stroke-width="2"/>
    <circle cx="38" cy="34" r="2.5" fill="#fde047"/>
    <!-- Wheels -->
    <circle cx="28" cy="70" r="11" fill="#475569" stroke="#fbbf24" stroke-width="3"/>
    <circle cx="62" cy="70" r="11" fill="#475569" stroke="#fbbf24" stroke-width="3"/>
  </svg>`,

  // 4. 칼날부리 (정글 몹 - 빠름)
  raptor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <!-- Crest Feathers -->
    <polygon points="36,12 22,26 42,26" fill="#f97316"/>
    <polygon points="44,8 34,26 52,24" fill="#ef4444"/>
    <!-- Body -->
    <ellipse cx="40" cy="46" rx="20" ry="18" fill="#ea580c" stroke="#7c2d12" stroke-width="2.5"/>
    <!-- Wing -->
    <path d="M22 44 Q10 30 28 34 Z" fill="#fdba74"/>
    <!-- Beak & Eye -->
    <polygon points="56,36 74,42 56,48" fill="#facc15" stroke="#713f12" stroke-width="2"/>
    <circle cx="50" cy="38" r="3.5" fill="#fef08a"/>
    <circle cx="51" cy="38" r="1.5" fill="#000"/>
  </svg>`,

  // 5. 어스름 늑대 (정글 몹 - 돌진)
  wolf: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 80">
    <!-- Tail -->
    <path d="M18 46 Q4 32 14 22 Q24 30 26 44 Z" fill="#6366f1"/>
    <!-- Wolf Body -->
    <ellipse cx="44" cy="48" rx="26" ry="15" fill="#4338ca" stroke="#1e1b4b" stroke-width="2.5"/>
    <!-- Head & Ears -->
    <polygon points="56,22 60,6 68,22" fill="#4338ca" stroke="#1e1b4b" stroke-width="2"/>
    <polygon points="66,22 72,6 76,24" fill="#4338ca" stroke="#1e1b4b" stroke-width="2"/>
    <path d="M54 24 L82 32 L78 44 L54 44 Z" fill="#4f46e5" stroke="#1e1b4b" stroke-width="2"/>
    <circle cx="68" cy="32" r="2.8" fill="#38bdf8"/>
  </svg>`,

  // 6. 심술두꺼비 그롬프 (정글 정예)
  gromp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90">
    <!-- Big Toad Body -->
    <ellipse cx="45" cy="54" rx="34" ry="26" fill="#15803d" stroke="#052e16" stroke-width="3"/>
    <ellipse cx="45" cy="62" rx="24" ry="15" fill="#86efac"/>
    <!-- Eyes on top -->
    <circle cx="30" cy="30" r="9" fill="#22c55e" stroke="#052e16" stroke-width="2.5"/>
    <circle cx="60" cy="30" r="9" fill="#22c55e" stroke="#052e16" stroke-width="2.5"/>
    <circle cx="30" cy="30" r="3.5" fill="#fde047"/>
    <circle cx="60" cy="30" r="3.5" fill="#fde047"/>
    <!-- Grumpy Mouth -->
    <path d="M26 52 Q45 44 64 52" fill="none" stroke="#052e16" stroke-width="3"/>
  </svg>`,

  // 7. 붉은 덩굴정령 레드 버프 (정예)
  red_buff: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <!-- Bark & Fire Body -->
    <path d="M24 32 L76 32 L82 82 L18 82 Z" fill="#7c2d12" stroke="#450a0a" stroke-width="3"/>
    <!-- Fiery Crown -->
    <polygon points="30,32 38,10 48,26 58,8 68,26 76,14 74,34 28,34" fill="#f97316"/>
    <!-- Glowing Core & Eyes -->
    <circle cx="50" cy="58" r="12" fill="#fb923c"/>
    <circle cx="40" cy="42" r="3.5" fill="#fef08a"/>
    <circle cx="60" cy="42" r="3.5" fill="#fef08a"/>
  </svg>`,

  // Boss 1: 협곡의 전령
  boss_herald: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Void Shell -->
    <ellipse cx="60" cy="60" rx="46" ry="38" fill="#581c87" stroke="#c084fc" stroke-width="4"/>
    <path d="M24 54 Q60 22 96 54" fill="none" stroke="#a855f7" stroke-width="6"/>
    <!-- Claws -->
    <path d="M16 64 L4 44 L22 48 Z" fill="#7e22ce" stroke="#e9d5ff" stroke-width="2"/>
    <path d="M104 64 L116 44 L98 48 Z" fill="#7e22ce" stroke="#e9d5ff" stroke-width="2"/>
    <!-- Big Glowing Eye -->
    <circle cx="60" cy="62" r="14" fill="#f472b6" stroke="#fff" stroke-width="2.5"/>
    <circle cx="60" cy="62" r="6" fill="#4c0519"/>
  </svg>`,

  // Boss 2: 화염의 드래곤
  boss_dragon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 120">
    <!-- Dragon Wings -->
    <polygon points="48,54 4,18 14,68 42,68" fill="#b91c1c" stroke="#fbbf24" stroke-width="2.5"/>
    <polygon points="92,54 136,18 126,68 98,68" fill="#b91c1c" stroke="#fbbf24" stroke-width="2.5"/>
    <!-- Body & Neck -->
    <ellipse cx="70" cy="68" rx="24" ry="28" fill="#dc2626" stroke="#450a0a" stroke-width="3"/>
    <!-- Head & Horns -->
    <polygon points="54,28 44,6 62,22" fill="#fbbf24"/>
    <polygon points="86,28 96,6 78,22" fill="#fbbf24"/>
    <path d="M52 26 L88 26 L82 48 L58 48 Z" fill="#ef4444" stroke="#450a0a" stroke-width="2.5"/>
    <circle cx="62" cy="36" r="3.5" fill="#fef08a"/>
    <circle cx="78" cy="36" r="3.5" fill="#fef08a"/>
  </svg>`,

  // Boss 3: 내셔 남작
  boss_baron: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 140">
    <!-- Tentacles / Lower Neck -->
    <path d="M36 60 Q28 110 42 126 L88 126 Q102 110 94 60 Z" fill="#4c1d95" stroke="#34d399" stroke-width="3.5"/>
    <path d="M24 96 L8 72 L28 76 Z" fill="#6d28d9" stroke="#34d399" stroke-width="2"/>
    <path d="M106 96 L122 72 L102 76 Z" fill="#6d28d9" stroke="#34d399" stroke-width="2"/>
    <!-- Baron Head & Crest -->
    <polygon points="65,6 42,36 88,36" fill="#10b981" stroke="#064e3b" stroke-width="2.5"/>
    <ellipse cx="65" cy="52" rx="30" ry="24" fill="#5b21b6" stroke="#34d399" stroke-width="3"/>
    <!-- Multiple Void Eyes -->
    <circle cx="50" cy="46" r="4" fill="#a7f3d0"/>
    <circle cx="80" cy="46" r="4" fill="#a7f3d0"/>
    <circle cx="65" cy="38" r="4.5" fill="#fde047"/>
    <circle cx="56" cy="56" r="3" fill="#a7f3d0"/>
    <circle cx="74" cy="56" r="3" fill="#a7f3d0"/>
    <!-- Acid Maw -->
    <path d="M46 66 Q65 78 84 66" fill="none" stroke="#34d399" stroke-width="4"/>
  </svg>`
};

const CHAMPION_IMAGES = {};
Object.keys(CHAMPION_SVG).forEach(key => {
  const dataUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(CHAMPION_SVG[key]);
  const img = new Image();
  img.src = dataUrl;
  CHAMPION_IMAGES[key] = img;
  const previewEl = document.getElementById(`preview-${key}`);
  if (previewEl) previewEl.src = dataUrl;
});

const ENEMY_IMAGES = {};
Object.keys(ENEMY_SVG).forEach(key => {
  const img = new Image();
  img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ENEMY_SVG[key]);
  ENEMY_IMAGES[key] = img;
});

// Champion Definitions (Q, W, E, R Skills + Attack Range)
const CHAMPIONS = {
  ezreal: {
    name: '이즈리얼',
    color: '#0ac8b9',
    hp: 120,
    atk: 14,
    aspd: 1.35,
    speed: 245,
    attackRange: 340,
    autoIcon: '🏹',
    skills: {
      q: { name: '신비한 화살', icon: '💠', cd: 2.2 },
      w: { name: '정수의 흐름', icon: '🟡', cd: 5.5 },
      e: { name: '비전 이동', icon: '⚡', cd: 6.5 },
      r: { name: '정조준 일격', icon: '🌟', cd: 12.0 }
    }
  },
  garen: {
    name: '가렌',
    color: '#c8aa6e',
    hp: 185,
    atk: 18,
    aspd: 1.1,
    speed: 225,
    attackRange: 135,
    autoIcon: '⚔️',
    skills: {
      q: { name: '결정타', icon: '🗡️', cd: 4.5 },
      w: { name: '용기', icon: '🛡️', cd: 7.5 },
      e: { name: '심판', icon: '🌀', cd: 5.5 },
      r: { name: '데마시아의 정의', icon: '👑', cd: 13.0 }
    }
  },
  ahri: {
    name: '아리',
    color: '#d96bff',
    hp: 130,
    atk: 13,
    aspd: 1.25,
    speed: 240,
    attackRange: 320,
    autoIcon: '🔮',
    skills: {
      q: { name: '현혹의 구슬', icon: '🔵', cd: 3.5 },
      w: { name: '여우불', icon: '🔥', cd: 4.8 },
      e: { name: '매혹', icon: '💖', cd: 6.2 },
      r: { name: '혼령 질주', icon: '🦊', cd: 11.0 }
    }
  }
};

// 5-Tier Augment System (Silver -> Gold -> Platinum -> Emerald -> Diamond)
const AUGMENT_TIERS = [
  { tier: 'silver', label: '실버', weight: 42 },
  { tier: 'gold', label: '골드', weight: 28 },
  { tier: 'platinum', label: '플래티넘', weight: 16 },
  { tier: 'emerald', label: '에메랄드', weight: 9 },
  { tier: 'diamond', label: '다이아', weight: 5 },
];

const AUGMENTS = [
  // Silver (42%)
  { id: 'longsword', name: '롱소드', tier: 'silver', icon: '🗡️', desc: '공격력이 18% 증가합니다.', apply: (p) => { p.atkMult += 0.18; } },
  { id: 'dagger', name: '단검', tier: 'silver', icon: '⚡', desc: '공격 속도가 18% 증가합니다.', apply: (p) => { p.aspdMult += 0.18; } },
  { id: 'cloak', name: '민첩성의 망토', tier: 'silver', icon: '🎯', desc: '치명타 확률이 15% 증가합니다.', apply: (p) => { p.critChance += 0.15; } },
  { id: 'ionia', name: '명석함의 장화', tier: 'silver', icon: '🥾', desc: '모든 스킬(Q/W/E/R) 쿨타임이 15% 감소하고 이속이 10% 오릅니다.', apply: (p) => { p.qCdr *= 0.85; p.wCdr *= 0.85; p.eCdr *= 0.85; p.rCdr *= 0.85; p.speedMult += 0.10; } },
  { id: 'ruby', name: '루비 수정', tier: 'silver', icon: '❤️', desc: '최대 체력이 40 증가하고 체력을 모두 회복합니다.', apply: (p) => { p.maxHp += 40; p.hp = p.maxHp; } },

  // Gold (28%)
  { id: 'zeal', name: '열정의 검', tier: 'gold', icon: '⚔️', desc: '치명타 확률 +20%, 공격 속도 +15%, 이동 속도 +8%가 증가합니다.', apply: (p) => { p.critChance += 0.20; p.aspdMult += 0.15; p.speedMult += 0.08; } },
  { id: 'cosmic', name: '우주의 추진력', tier: 'gold', icon: '✨', desc: '모든 스킬 쿨타임 20% 감소 및 이동 속도가 15% 증가합니다.', apply: (p) => { p.qCdr *= 0.80; p.wCdr *= 0.80; p.eCdr *= 0.80; p.rCdr *= 0.80; p.speedMult += 0.15; } },
  { id: 'q_amp', name: 'Q 스킬 강화: 폭발 촉매', tier: 'gold', icon: '💠', desc: 'Q 피해량 +40%, Q 쿨감 15% 및 Q 적중 시 3초간 화상(Burn)을 입힙니다.', apply: (p) => { p.qMult += 0.40; p.qCdr *= 0.85; p.qBurn = true; } },
  { id: 'w_amp', name: 'W 스킬 강화: 파열 낙인', tier: 'gold', icon: '🛡️', desc: 'W 효과/피해량 +45%, W 쿨감 20% 및 W 적중 시 3초간 출혈(Bleed)을 입힙니다.', apply: (p) => { p.wMult += 0.45; p.wCdr *= 0.80; p.wBleed = true; } },
  { id: 'sunfire', name: '태양불꽃 방패', tier: 'gold', icon: '☀️', desc: '주변 적에게 매초 화염 피해를 입히는 오라를 생성합니다.', apply: (p) => { p.sunfireLevel += 1; } },
  { id: 'bloodthirster', name: '피바라기', tier: 'gold', icon: '🩸', desc: '적 처치 시 체력을 2 회복하고 공격력이 12% 증가합니다.', apply: (p) => { p.lifestealKill += 2; p.atkMult += 0.12; } },

  // Platinum (16%)
  { id: 'blue_buff', name: '블루 골렘의 문장', tier: 'platinum', icon: '🔵', desc: '모든 스킬(Q/W/E/R) 쿨타임이 25% 감소하고 매초 체력을 2.5 회복합니다.', apply: (p) => { p.hasBlueBuff = true; p.qCdr *= 0.75; p.wCdr *= 0.75; p.eCdr *= 0.75; p.rCdr *= 0.75; p.regen += 2.5; } },
  { id: 'red_buff', name: '레드 버프의 문장', tier: 'platinum', icon: '🔴', desc: '평타 적중 시 적을 2.5초간 35% 느려지게 만들고 3초간 불태워 지속 피해를 줍니다.', apply: (p) => { p.hasRedBuff = true; } },
  { id: 'e_amp', name: 'E 스킬 강화: 충격의 룬', tier: 'platinum', icon: '🌀', desc: 'E 피해량 +45%, E 쿨감 20% 및 E 적중 시 적을 1.2초간 기절(Stun)시킵니다.', apply: (p) => { p.eMult += 0.45; p.eCdr *= 0.80; p.eStun = true; } },
  { id: 'navori', name: '나보리 신속검', tier: 'platinum', icon: '🔱', desc: 'Q/W/E 스킬 쿨타임 25% 감소 및 치명타 확률이 18% 증가합니다.', apply: (p) => { p.qCdr *= 0.75; p.wCdr *= 0.75; p.eCdr *= 0.75; p.critChance += 0.18; } },
  { id: 'iceborn', name: '얼어붙은 건틀릿', tier: 'platinum', icon: '❄️', desc: '공격이 적중하면 적을 1.5초간 40% 둔화시킵니다.', apply: (p) => { p.hasSlow = true; } },
  { id: 'seraph', name: '대천사의 포옹', tier: 'platinum', icon: '💧', desc: '최대 체력이 65 증가하고 매초 체력을 2.5씩 회복합니다.', apply: (p) => { p.maxHp += 65; p.hp = Math.min(p.maxHp, p.hp + 65); p.regen += 2.5; } },

  // Emerald (9%)
  { id: 'r_amp', name: 'R 스킬 강화: 멸망 사냥꾼', tier: 'emerald', icon: '👑', desc: 'R 피해량 +55%, R 쿨감 25% 및 R 적중 시 화상·출혈·1.5초 기절을 부여합니다.', apply: (p) => { p.rMult += 0.55; p.rCdr *= 0.75; p.rAllStatus = true; } },
  { id: 'infinity', name: '무한의 대검', tier: 'emerald', icon: '💥', desc: '치명타 확률 +30% 증가 및 치명타 피해량이 225%로 증폭됩니다.', apply: (p) => { p.critChance += 0.30; p.critDmgMult = Math.max(p.critDmgMult, 2.25); } },
  { id: 'runaan', name: '루난의 허리케인', tier: 'emerald', icon: '🌪️', desc: '기본 공격의 투사체/타격 수가 +2개 증가합니다.', apply: (p) => { p.extraProj += 2; } },
  { id: 'rabadon', name: '라바돈의 죽음모자', tier: 'emerald', icon: '🎩', desc: '모든 공격력과 스킬 피해량이 45% 증폭됩니다.', apply: (p) => { p.atkMult += 0.45; } },

  // Diamond (5%)
  { id: 'ga', name: '수호 천사', tier: 'diamond', icon: '👼', desc: '치명적 피해를 입으면 1회 부활하고 모든 피해가 25% 증가합니다.', apply: (p) => { p.revives += 1; p.atkMult += 0.25; } },
  { id: 'transcend', name: '마법공학 초월체', tier: 'diamond', icon: '💎', desc: '공격력 +35%, 공속 +35%, 치명타 +20%, 전체 쿨감 20%가 부여됩니다.', apply: (p) => { p.atkMult += 0.35; p.aspdMult += 0.35; p.critChance += 0.20; p.qCdr *= 0.8; p.wCdr *= 0.8; p.eCdr *= 0.8; p.rCdr *= 0.8; } },
  { id: 'trinity', name: '삼위일체', tier: 'diamond', icon: '⚜️', desc: '공격력+25%, 공속+25%, 이속+18%, 전체 쿨감 20%, 체력 +60 증가!', apply: (p) => { p.atkMult += 0.25; p.aspdMult += 0.25; p.speedMult += 0.18; p.qCdr *= 0.8; p.wCdr *= 0.8; p.eCdr *= 0.8; p.rCdr *= 0.8; p.maxHp += 60; p.hp = Math.min(p.maxHp, p.hp + 60); } },
];

// Ornn's Masterwork Forge Relics (Boss Chest Rewards)
const ORNN_RELICS = [
  { id: 'ornn_ie', name: '무한 융합 (걸작)', icon: '⚔️', desc: '공격력 +45%, 치명타 확률 +30%, 치명타 피해량이 260%로 극대화됩니다.', apply: (p) => { p.atkMult += 0.45; p.critChance += 0.30; p.critDmgMult = Math.max(p.critDmgMult, 2.6); } },
  { id: 'ornn_sunfire', name: '타오르는 태양불꽃 (걸작)', icon: '🌋', desc: '최대 체력 +150, 주변에 용암 불꽃 파동을 내뿜으며 적을 불태웁니다.', apply: (p) => { p.maxHp += 150; p.hp = Math.min(p.maxHp, p.hp + 150); p.sunfireLevel += 2; p.forgefireLevel += 1; } },
  { id: 'ornn_trinity', name: '삼위 융합 (걸작)', icon: '🔱', desc: '공격력 +35%, 공속 +40%, 이동속도 +25%, 모든 스킬 쿨타임이 25% 감소합니다.', apply: (p) => { p.atkMult += 0.35; p.aspdMult += 0.40; p.speedMult += 0.25; p.qCdr *= 0.75; p.wCdr *= 0.75; p.eCdr *= 0.75; p.rCdr *= 0.75; } },
  { id: 'ornn_seraph', name: '대천사의 걸작', icon: '🔮', desc: '모든 스킬 쿨타임 35% 감소, 매초 체력 +5 회복, 스킬 위력 +35%가 부여됩니다.', apply: (p) => { p.qCdr *= 0.65; p.wCdr *= 0.65; p.eCdr *= 0.65; p.rCdr *= 0.65; p.regen += 5; p.qMult += 0.35; p.wMult += 0.35; p.eMult += 0.35; p.rMult += 0.35; } },
  { id: 'ornn_deathcap', name: '리치의 파멸 (걸작)', icon: '🎩', desc: '모든 공격력과 스킬 피해량이 +70% 폭발적으로 증폭됩니다.', apply: (p) => { p.atkMult += 0.70; } },
  { id: 'ornn_jaksho', name: '자크쇼의 외피 (걸작)', icon: '🛡️', desc: '최대 체력 +220, 받는 피해 25% 감소, 피격 시 주변 적에게 충격파를 방출합니다.', apply: (p) => { p.maxHp += 220; p.hp = Math.min(p.maxHp, p.hp + 220); p.damageReduction += 0.25; p.hasJaksho = true; } },
  { id: 'ornn_kraken', name: '원한의 화살 (걸작)', icon: '🏹', desc: '투사체/타격 +2, 공속 +45%, 3번째 타격마다 고정 피해 용암 폭발이 터집니다.', apply: (p) => { p.extraProj += 2; p.aspdMult += 0.45; p.hasKraken = true; } },
  { id: 'ornn_anvil', name: '대장장이의 맹세 (걸작)', icon: '🔨', desc: '부활 +1회, 체력 +100, 6초마다 대장장이 망치가 주변 적을 기절·분쇄합니다.', apply: (p) => { p.revives += 1; p.maxHp += 100; p.hp = Math.min(p.maxHp, p.hp + 100); p.hasOrnnHammer = true; } },
];

// Global Game State & Options
let selectedChampKey = 'ezreal';
let state = 'menu'; // menu, playing, paused, pause_menu, gameover
let lastTime = 0;
let keys = {};
let mouse = { x: 0, y: 0 };
let isMouseDown = false;
let screenShake = 0;

const gameOptions = {
  showDamageText: true,
  screenShakeEnabled: true,
};

let game = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Champion Selection UI
document.querySelectorAll('.champ-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.champ-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedChampKey = card.dataset.champ;
  });
});

document.getElementById('btn-sound').addEventListener('click', () => {
  Sound.enabled = !Sound.enabled;
  document.getElementById('btn-sound').textContent = Sound.enabled ? '🔊' : '🔇';
});

document.getElementById('btn-start').addEventListener('click', () => {
  Sound.init();
  startGame(selectedChampKey);
});

document.getElementById('btn-restart').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  startScreen.classList.remove('hidden');
  hud.classList.add('hidden');
  state = 'menu';
});

// Pause Menu & Options Listeners
function openPauseMenu() {
  if (state !== 'playing') return;
  state = 'pause_menu';
  document.getElementById('pause-main-btns').classList.remove('hidden');
  document.getElementById('pause-options-panel').classList.add('hidden');
  pauseModal.classList.remove('hidden');
}

function resumeFromPause() {
  if (state !== 'pause_menu') return;
  pauseModal.classList.add('hidden');
  state = 'playing';
  lastTime = performance.now();
}

document.getElementById('btn-resume').addEventListener('click', resumeFromPause);

document.getElementById('btn-options').addEventListener('click', () => {
  document.getElementById('pause-main-btns').classList.add('hidden');
  document.getElementById('pause-options-panel').classList.remove('hidden');
});

document.getElementById('btn-options-back').addEventListener('click', () => {
  document.getElementById('pause-options-panel').classList.add('hidden');
  document.getElementById('pause-main-btns').classList.remove('hidden');
});

document.getElementById('btn-to-menu').addEventListener('click', () => {
  pauseModal.classList.add('hidden');
  relicModal.classList.add('hidden');
  augmentModal.classList.add('hidden');
  hud.classList.add('hidden');
  bossHud.classList.add('hidden');
  startScreen.classList.remove('hidden');
  state = 'menu';
});

document.getElementById('opt-sound').addEventListener('click', (e) => {
  Sound.enabled = !Sound.enabled;
  e.target.textContent = Sound.enabled ? '켜짐' : '꺼짐';
  e.target.classList.toggle('active', Sound.enabled);
  document.getElementById('btn-sound').textContent = Sound.enabled ? '🔊' : '🔇';
});

document.getElementById('opt-dmg-text').addEventListener('click', (e) => {
  gameOptions.showDamageText = !gameOptions.showDamageText;
  e.target.textContent = gameOptions.showDamageText ? '켜짐' : '꺼짐';
  e.target.classList.toggle('active', gameOptions.showDamageText);
});

document.getElementById('opt-shake').addEventListener('click', (e) => {
  gameOptions.screenShakeEnabled = !gameOptions.screenShakeEnabled;
  e.target.textContent = gameOptions.screenShakeEnabled ? '켜짐' : '꺼짐';
  e.target.classList.toggle('active', gameOptions.screenShakeEnabled);
});

// Input Listeners (LoL Style: Right-Click Move, A + Left-Click Attack Move, Q/W/E/R Skills)
window.addEventListener('contextmenu', (e) => e.preventDefault());

function getWorldMouse() {
  if (!game) return { x: 0, y: 0 };
  return {
    x: game.player.x + (mouse.x - canvas.width / 2),
    y: game.player.y + (mouse.y - canvas.height / 2)
  };
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.key === 'Escape') {
    if (state === 'playing') {
      if (game && game.player.attackMoveMode) {
        game.player.attackMoveMode = false;
      } else {
        openPauseMenu();
      }
    } else if (state === 'pause_menu') {
      resumeFromPause();
    }
    return;
  }
  if (state === 'playing' && game) {
    if (k === 'a') {
      game.player.attackMoveMode = !game.player.attackMoveMode;
    } else if (k === 's') {
      // S키: 즉시 이동 정지 (LoL Stop Move)
      game.player.moveTarget = null;
      game.player.isMoving = false;
      game.effects.push({ type: 'stop_ring', x: game.player.x, y: game.player.y, life: 0.25, maxLife: 0.25 });
    } else if (k === 'q' || k === 'w' || k === 'e' || k === 'r') {
      triggerSkill(k);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  if (isRightMouseDown && state === 'playing' && game) {
    const wm = getWorldMouse();
    game.player.moveTarget = { x: wm.x, y: wm.y };
  }
});

let isRightMouseDown = false;

window.addEventListener('mousedown', (e) => {
  if (state !== 'playing' || !game) return;
  if (e.target !== canvas) return;

  if (e.button === 2) {
    // 우클릭: 이동 명령 (A키 모드 해제)
    isRightMouseDown = true;
    game.player.attackMoveMode = false;
    const wm = getWorldMouse();
    game.player.moveTarget = { x: wm.x, y: wm.y };
    game.effects.push({ type: 'move_click', x: wm.x, y: wm.y, life: 0.35, maxLife: 0.35 });
  } else if (e.button === 0) {
    isMouseDown = true;
    // A키 사거리 표시 중이거나 좌클릭 시에도 반드시 평타 쿨타임(autoTimer <= 0)을 준수하여 발사
    if (game.player.autoTimer <= 0) {
      const angle = getAimAngle();
      if (fireBasicAttack(angle)) {
        game.player.autoTimer = 1 / getPlayerAspd();
      }
    }
    game.player.attackMoveMode = false;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) isMouseDown = false;
  if (e.button === 2) isRightMouseDown = false;
});

window.addEventListener('blur', () => {
  isMouseDown = false;
  isRightMouseDown = false;
  keys = {};
});

function startGame(champKey) {
  const base = CHAMPIONS[champKey];
  game = {
    time: 0,
    stage: 1,
    stageTimer: 0,
    stageDuration: 25,
    kills: 0,
    bossesKilled: 0,
    spawnTimer: 0,
    bossSpawnedStages: new Set(),
    player: {
      champKey,
      name: base.name,
      color: base.color,
      x: 0,
      y: 0,
      radius: 18,
      hp: base.hp,
      maxHp: base.hp,
      baseAtk: base.atk,
      atkMult: 1,
      baseAspd: base.aspd,
      aspdMult: 1,
      baseSpeed: base.speed,
      speedMult: 1,
      attackRange: base.attackRange,
      level: 1,
      xp: 0,
      xpNext: 10,
      pickupRange: 100,
      autoTimer: 0,
      moveTarget: null,
      attackMoveMode: false,
      skillCds: { q: 0, w: 0, e: 0, r: 0 },
      skillLevels: { auto: 1, q: 1, w: 1, e: 1, r: 1 },
      qMult: 1, wMult: 1, eMult: 1, rMult: 1,
      qCdr: 1, wCdr: 1, eCdr: 1, rCdr: 1,
      invulnTimer: 0,
      shieldTimer: 0,
      speedBuffTimer: 0,
      sunfireLevel: 0,
      sunfireTimer: 0,
      lifestealKill: 0,
      hasSlow: false,
      hasBlueBuff: false,
      hasRedBuff: false,
      qBurn: false,
      wBleed: false,
      eStun: false,
      rAllStatus: false,
      ezQStacks: 0,
      ezQStackTimer: 0,
      extraProj: 0,
      revives: 0,
      regen: 0,
      critChance: 0,
      critDmgMult: 2.0,
      damageReduction: 0,
      hasJaksho: false,
      hasKraken: false,
      krakenCounter: 0,
      hasOrnnHammer: false,
      ornnHammerTimer: 3.0,
      forgefireLevel: 0,
      augments: [],
      relics: [],
      facing: 1,
      walkTime: 0,
      isMoving: false,
      attackAnimTimer: 0,
      attackAngle: 0,
      garenSpinTimer: 0,
      garenSpinTick: 0,
      garenQTimer: 0,
      ahriFoxFires: [],
    },
    enemies: [],
    projectiles: [],
    enemyProjectiles: [],
    gems: [],
    chests: [],
    effects: [],
    particles: [],
    floatTexts: [],
  };

  // Setup HUD
  document.getElementById('hud-champ-name').textContent = base.name;
  document.getElementById('icon-auto').textContent = base.autoIcon;
  ['q', 'w', 'e', 'r'].forEach(k => {
    document.getElementById(`icon-${k}`).textContent = base.skills[k].icon;
    document.getElementById(`name-${k}`).textContent = base.skills[k].name;
  });
  document.getElementById('active-augments').innerHTML = '';
  document.getElementById('active-relics').innerHTML = '';

  startScreen.classList.add('hidden');
  gameoverModal.classList.add('hidden');
  relicModal.classList.add('hidden');
  bossHud.classList.add('hidden');
  hud.classList.remove('hidden');

  state = 'playing';
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function getMoveDir() {
  let dx = 0, dy = 0;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; }
  return { dx, dy };
}

function getAimAngle() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  return Math.atan2(mouse.y - cy, mouse.x - cx);
}

function getPlayerAtk() {
  return Math.round(game.player.baseAtk * game.player.atkMult);
}

function getPlayerAspd() {
  const p = game.player;
  const autoBonus = 1 + (p.skillLevels.auto - 1) * 0.06;
  const ezQBonus = 1 + (p.ezQStacks || 0) * 0.06;
  return p.baseAspd * p.aspdMult * autoBonus * ezQBonus;
}

function getPlayerSpeed() {
  const buff = game.player.speedBuffTimer > 0 ? 1.4 : 1;
  return game.player.baseSpeed * game.player.speedMult * buff;
}

// ==========================================
// Champion Q / W / E / R Skills + Level 5 Evolutions & Auto Level 10 Q-Fusion
// ==========================================
function getSkillLevelScale(lv) {
  return 1 + (lv - 1) * 0.25;
}

function triggerSkill(slot, forcedAngle = null, isAutoFusion = false) {
  const p = game.player;
  if (!isAutoFusion && p.skillCds[slot] > 0) return;

  const base = CHAMPIONS[p.champKey];
  if (!isAutoFusion) {
    const cdrMap = { q: p.qCdr, w: p.wCdr, e: p.eCdr, r: p.rCdr };
    p.skillCds[slot] = base.skills[slot].cd * cdrMap[slot];
  }

  const angle = forcedAngle !== null ? forcedAngle : getAimAngle();
  const atk = getPlayerAtk();
  const lv = p.skillLevels[slot];
  const evolved = lv >= 5;
  const lvScale = getSkillLevelScale(lv);

  // 평타 10레벨 융합 시 평타 스펙(레벨10 보너스) + Q 스펙 합산!
  const fusionBonus = isAutoFusion ? (1 + (p.skillLevels.auto - 1) * 0.16) : 1;

  p.facing = Math.cos(angle) >= 0 ? 1 : -1;

  if (p.champKey === 'ezreal') {
    if (slot === 'q') {
      // Q: 신비한 화살 (화려한 마법공학 에너지 빔/창, 5레벨 진화 시 3명 관통 + 1.2초 쿨감)
      p.attackAnimTimer = 0.24;
      p.attackAngle = angle;
      Sound.shoot();
      const qDmg = atk * 2.0 * p.qMult * lvScale * fusionBonus;
      const pierce = evolved ? 3 : 1;
      const count = isAutoFusion ? (1 + p.extraProj) : 1;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.12;
        spawnPlayerProj(p.x, p.y, angle + spread, 880, qDmg, evolved ? 18 : 14, '#38bdf8', pierce, 1.25, evolved, false, 'q_beam', { reduceCds: evolved ? 1.2 : 0.8, ezQPassive: true, slotTag: 'q' });
      }
      game.effects.push({ type: 'ring', x: p.x + Math.cos(angle) * 24, y: p.y + Math.sin(angle) * 24, r: 28, color: '#38bdf8', life: 0.22, maxLife: 0.22 });
      spawnBurstParticles(p.x + Math.cos(angle) * 20, p.y + Math.sin(angle) * 20, '#38bdf8', 8, 120);
    } else if (slot === 'w') {
      // W: 정수의 흐름 (경로상의 모든 적 관통 + 5초간 방어력 감소!)
      p.attackAnimTimer = 0.22;
      p.attackAngle = angle;
      Sound.shoot();
      const shredRatio = evolved ? 0.65 : (0.35 + (lv - 1) * 0.06);
      spawnPlayerProj(p.x, p.y, angle, 650, atk * 1.1 * p.wMult * lvScale, evolved ? 32 : 24, '#fde047', 999, 1.3, evolved, false, 'w_wave', { shredArmor: shredRatio, slotTag: 'w' });
    } else if (slot === 'e') {
      // E: 비전 이동 (출발/도착 공간에 비전 균열 이펙트 -> 주변 데미지 + 둔화!)
      Sound.dash();
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      const dist = 200;
      const startX = p.x;
      const startY = p.y;
      const endX = p.x + Math.cos(angle) * dist;
      const endY = p.y + Math.sin(angle) * dist;

      game.effects.push({ type: 'line', x1: startX, y1: startY, x2: endX, y2: endY, color: '#0ac8b9', life: 0.3, maxLife: 0.3 });
      game.effects.push({ type: 'arcane_rift', x: startX, y: startY, r: 95, color: '#0ac8b9', life: 0.45, maxLife: 0.45 });
      game.effects.push({ type: 'arcane_rift', x: endX, y: endY, r: evolved ? 140 : 105, color: '#38bdf8', life: 0.5, maxLife: 0.5 });
      spawnBurstParticles(startX, startY, '#0ac8b9', 12, 140);
      spawnBurstParticles(endX, endY, '#38bdf8', 16, 170);

      p.x = endX;
      p.y = endY;
      p.moveTarget = null;

      // 이동한 공간 주변 적에게 피해 및 둔화 적용
      const riftR = evolved ? 140 : 105;
      dealAoeDamage(endX, endY, riftR, atk * 1.65 * p.eMult * lvScale, '#0ac8b9', false, 0, 2.5, 'e');
      dealAoeDamage(startX, startY, 90, atk * 0.9 * p.eMult * lvScale, '#0ac8b9', false, 0, 2.0, 'e');

      const targets = getNearestEnemies(p.x, p.y, evolved ? 3 : 1);
      targets.forEach(t => {
        const a = Math.atan2(t.y - p.y, t.x - p.x);
        spawnPlayerProj(p.x, p.y, a, 680, atk * 1.4 * p.eMult * lvScale, 10, '#0ac8b9', 1, 1.2, false, false, 'arrow', { slotTag: 'e' });
      });
    } else if (slot === 'r') {
      // R: 정조준 일격 (5레벨 진화 시 3갈래 초승달 에너지파!)
      Sound.ult();
      if (gameOptions.screenShakeEnabled) screenShake = 9;
      p.attackAnimTimer = 0.32;
      p.attackAngle = angle;
      game.effects.push({ type: 'ring', x: p.x, y: p.y, r: 60, color: '#fde047', life: 0.3, maxLife: 0.3 });
      const rDmg = atk * 4.0 * p.rMult * lvScale;
      const branches = evolved ? [-0.22, 0, 0.22] : [0];
      branches.forEach(off => {
        spawnPlayerProj(p.x, p.y, angle + off, 790, rDmg, 42, '#0ac8b9', 999, 1.9, true, false, 'crescent', { slotTag: 'r' });
      });
    }
  } else if (p.champKey === 'garen') {
    if (slot === 'q') {
      // Q: 결정타 (화려한 황금 충격파 + 대검 내리찍기, 5레벨 진화 시 기절 & 거대 범위)
      Sound.dash();
      p.speedBuffTimer = 2.0 + (lv - 1) * 0.25;
      p.garenQTimer = 0.38;
      p.attackAngle = angle;
      const qRadius = evolved ? 155 : 115;
      const hitX = p.x + Math.cos(angle) * 75;
      const hitY = p.y + Math.sin(angle) * 75;
      const qDmg = atk * 2.3 * p.qMult * lvScale * fusionBonus;
      dealAoeDamage(hitX, hitY, qRadius, qDmg, '#ffd166', false, evolved ? 1.5 : 0, 0, 'q');
      game.effects.push({ type: 'q_slam', x: hitX, y: hitY, r: qRadius, color: '#ffd166', life: 0.38, maxLife: 0.38 });
      game.effects.push({ type: 'lava_crater', x: hitX, y: hitY, r: qRadius * 0.68, life: 1.0, maxLife: 1.0 });
    } else if (slot === 'w') {
      // W: 용기 (5레벨 진화 시 주변 적 밀어내기 반사 피해)
      Sound.levelup();
      p.shieldTimer = (2.5 + (lv - 1) * 0.4) * p.wMult;
      game.effects.push({ type: 'ring', x: p.x, y: p.y, r: 75, color: '#fbbf24', life: 0.4, maxLife: 0.4 });
      if (evolved) {
        dealAoeDamage(p.x, p.y, 160, atk * 2.2 * p.wMult, '#fbbf24');
      }
    } else if (slot === 'e') {
      // E: 심판 (5레벨 진화 시 범위 확대 & 타격 주기 가속)
      Sound.shoot();
      p.garenSpinTimer = 2.2 + (lv - 1) * 0.25;
      p.garenSpinTick = 0;
    } else if (slot === 'r') {
      // R: 데마시아의 정의 (5레벨 진화 시 주변 강한 적 최대 3명에게 대검 연쇄 낙하!)
      Sound.ult();
      if (gameOptions.screenShakeEnabled) screenShake = 11;
      const aimX = p.x + Math.cos(angle) * 180;
      const aimY = p.y + Math.sin(angle) * 180;
      const targets = game.enemies
        .filter(e => Math.hypot(e.x - aimX, e.y - aimY) < 260)
        .sort((a, b) => b.maxHp - a.maxHp)
        .slice(0, evolved ? 3 : 1);
      if (targets.length === 0) targets.push({ x: aimX, y: aimY });
      targets.forEach(t => {
        dealAoeDamage(t.x, t.y, 175, atk * 4.4 * p.rMult * lvScale, '#ffd166', true, 0, 0, 'r');
        game.effects.push({ type: 'ring', x: t.x, y: t.y, r: 175, color: '#ffd166', life: 0.5, maxLife: 0.5 });
        game.effects.push({ type: 'sword', x: t.x, y: t.y, life: 0.55, maxLife: 0.55 });
        game.effects.push({ type: 'lava_crater', x: t.x, y: t.y, r: 95, life: 1.3, maxLife: 1.3 });
      });
    }
  } else if (p.champKey === 'ahri') {
    if (slot === 'q') {
      // Q: 현혹의 구슬 (화려한 별빛 대옥 왕복, 5레벨 진화 시 3방향 발사!)
      p.attackAnimTimer = 0.26;
      p.attackAngle = angle;
      Sound.shoot();
      const qDmg = atk * 1.55 * p.qMult * lvScale * fusionBonus;
      const branches = evolved ? [-0.22, 0, 0.22] : [0];
      branches.forEach(off => {
        spawnPlayerProj(p.x, p.y, angle + off, 580, qDmg, evolved ? 18 : 15, '#38bdf8', 99, 1.25, evolved, true, 'q_orb');
      });
    } else if (slot === 'w') {
      // W: 여우불 (5레벨 진화 시 6개 여우불 공전)
      Sound.shoot();
      p.speedBuffTimer = Math.max(p.speedBuffTimer, 1.6);
      const count = evolved ? 6 : 3;
      for (let i = 0; i < count; i++) {
        p.ahriFoxFires.push({
          angle: (Math.PI * 2 / count) * i,
          life: 2.8,
          delay: 0.3 + i * 0.1,
          dmg: atk * 1.1 * p.wMult * lvScale
        });
      }
    } else if (slot === 'e') {
      // E: 매혹 (5레벨 진화 시 3발 관통 하트)
      p.attackAnimTimer = 0.22;
      p.attackAngle = angle;
      Sound.shoot();
      const branches = evolved ? [-0.2, 0, 0.2] : [0];
      branches.forEach(off => {
        spawnPlayerProj(p.x, p.y, angle + off, 600, atk * 1.3 * p.eMult * lvScale, 13, '#f472b6', evolved ? 3 : 1, 1.35, false, false, 'heart', { charm: true });
      });
    } else if (slot === 'r') {
      // R: 혼령 질주 (5레벨 진화 시 8발 영혼 화살)
      Sound.ult();
      if (gameOptions.screenShakeEnabled) screenShake = 6;
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      const dist = 210;
      game.effects.push({ type: 'line', x1: p.x, y1: p.y, x2: p.x + Math.cos(angle) * dist, y2: p.y + Math.sin(angle) * dist, color: '#d96bff', life: 0.3, maxLife: 0.3 });
      p.x += Math.cos(angle) * dist;
      p.y += Math.sin(angle) * dist;
      p.moveTarget = null;
      const targets = getNearestEnemies(p.x, p.y, evolved ? 8 : 4);
      targets.forEach(t => {
        const a = Math.atan2(t.y - p.y, t.x - p.x);
        spawnPlayerProj(p.x, p.y, a, 620, atk * 1.85 * p.rMult * lvScale, 12, '#f38aff', 1, 1.2, true, false, 'orb');
      });
    }
  }
}

function fireBasicAttack(forcedAngle = null) {
  const p = game.player;
  const autoLv = p.skillLevels.auto;
  const autoMult = 1 + (autoLv - 1) * 0.15;
  const atk = getPlayerAtk() * autoMult;
  const count = 1 + p.extraProj;

  let baseAngle = forcedAngle;
  if (baseAngle === null) {
    const nearest = getNearestEnemies(p.x, p.y, 1)[0];
    if (!nearest || Math.hypot(nearest.x - p.x, nearest.y - p.y) > p.attackRange + nearest.radius) {
      return false;
    }
    baseAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
  }

  // 평타 10레벨 달성 시: 평타가 Q스킬로 대체되어 나가며 평타+Q 스펙 합산!
  if (autoLv >= 10) {
    triggerSkill('q', baseAngle, true);
    return true;
  }

  p.attackAnimTimer = 0.2;
  p.attackAngle = baseAngle;
  p.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;
  Sound.shoot();

  if (p.champKey === 'garen') {
    const hitX = p.x + Math.cos(baseAngle) * 55;
    const hitY = p.y + Math.sin(baseAngle) * 55;
    dealAoeDamage(hitX, hitY, 85 + p.extraProj * 12, atk * 1.2, '#e2e8f0', false, 0, 0, 'auto');
    game.effects.push({ type: 'slash', x: p.x, y: p.y, angle: baseAngle, r: 85, color: '#f8fafc', life: 0.2, maxLife: 0.2 });
    return true;
  }

  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 0.14;
    const fireAngle = baseAngle + spread;
    if (p.champKey === 'ezreal') {
      spawnPlayerProj(p.x, p.y, fireAngle, 660, atk, 6, '#0ac8b9', 1, 1.1, false, false, 'arrow', { slotTag: 'auto' });
    } else if (p.champKey === 'ahri') {
      spawnPlayerProj(p.x, p.y, fireAngle, 580, atk, 8, '#e879f9', 1, 1.1, false, false, 'orb', { slotTag: 'auto' });
    }
  }
  return true;
}

function spawnPlayerProj(x, y, angle, speed, dmg, radius, color, pierce = 1, life = 1.5, isUlt = false, boomerang = false, shape = 'circle', extra = {}) {
  game.projectiles.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    speed,
    dmg,
    radius,
    color,
    pierce,
    life,
    maxLife: life,
    isUlt,
    boomerang,
    shape,
    slotTag: extra.slotTag || null,
    reduceCds: extra.reduceCds || 0,
    shredArmor: extra.shredArmor || 0,
    ezQPassive: !!extra.ezQPassive,
    charm: !!extra.charm,
    returned: false,
    hitIds: new Set()
  });
}

function getNearestEnemies(x, y, count) {
  return [...game.enemies]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, count);
}

function dealAoeDamage(x, y, radius, dmg, color, executeBonus = false, stunTime = 0, slowTime = 0, slotTag = null) {
  game.enemies.forEach(e => {
    const d = Math.hypot(e.x - x, e.y - y);
    if (d <= radius + e.radius) {
      let finalDmg = dmg;
      if (executeBonus) {
        const missingHpRatio = 1 - (e.hp / e.maxHp);
        finalDmg *= (1 + missingHpRatio * 0.8);
      }
      if (stunTime > 0) e.stunTimer = Math.max(e.stunTimer || 0, stunTime);
      if (slowTime > 0) e.slowTimer = Math.max(e.slowTimer || 0, slowTime);
      damageEnemy(e, finalDmg, color === '#ffd166', executeBonus, slotTag);
    }
  });
}

function spawnBurstParticles(x, y, color, count = 8, speed = 130) {
  if (!game || !game.particles) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 2.2 + Math.random() * 3,
      color,
      life: 0.28 + Math.random() * 0.25,
      maxLife: 0.53
    });
  }
}

function applyStatusEffects(e, slotTag) {
  const p = game.player;
  if (!slotTag) return;
  if (slotTag === 'auto' && p.hasRedBuff) {
    e.slowTimer = Math.max(e.slowTimer || 0, 2.5);
    e.burnTimer = Math.max(e.burnTimer || 0, 3.0);
  }
  if ((slotTag === 'q' && p.qBurn) || (slotTag === 'r' && p.rAllStatus)) {
    e.burnTimer = Math.max(e.burnTimer || 0, 3.0);
  }
  if ((slotTag === 'w' && p.wBleed) || (slotTag === 'r' && p.rAllStatus)) {
    e.bleedTimer = Math.max(e.bleedTimer || 0, 3.0);
  }
  if ((slotTag === 'e' && p.eStun) || (slotTag === 'r' && p.rAllStatus)) {
    e.stunTimer = Math.max(e.stunTimer || 0, slotTag === 'r' ? 1.5 : 1.2);
  }
}

function damageEnemy(e, dmg, isCrit = false, trueDmg = false, slotTag = null) {
  const p = game.player;
  let crit = isCrit;
  let calcDmg = dmg;
  if (!crit && p.critChance > 0 && Math.random() < p.critChance) {
    crit = true;
    calcDmg *= p.critDmgMult;
  }

  applyStatusEffects(e, slotTag);

  // 오른 유물: 원한의 화살 (3타마다 고정 피해 용암 폭발)
  if (p.hasKraken && slotTag) {
    p.krakenCounter += 1;
    if (p.krakenCounter >= 3) {
      p.krakenCounter = 0;
      trueDmg = true;
      calcDmg += getPlayerAtk() * 1.8 + e.maxHp * 0.04;
      game.effects.push({ type: 'lava_crater', x: e.x, y: e.y, r: 58, life: 0.7, maxLife: 0.7 });
      spawnBurstParticles(e.x, e.y, '#fb923c', 12, 160);
    }
  }

  // 적 방어력 및 이즈리얼 W 방어력 감소 디버프 적용
  let effectiveArmor = e.armor || 0;
  if (e.armorShredTimer > 0) {
    effectiveArmor *= (1 - (e.armorShredRatio || 0.4));
  }
  const armorMult = trueDmg ? 1 : (100 / (100 + Math.max(0, effectiveArmor)));
  const amount = Math.max(1, Math.round(calcDmg * armorMult));

  e.hp -= amount;
  e.flash = 0.1;
  if (p.hasSlow) {
    e.slowTimer = Math.max(e.slowTimer || 0, 1.5);
  }

  spawnBurstParticles(e.x, e.y, crit ? '#fbbf24' : e.color, crit ? 7 : 4, 110);

  if (gameOptions.showDamageText) {
    game.floatTexts.push({
      x: e.x + (Math.random() - 0.5) * 16,
      y: e.y - e.radius,
      text: crit ? `${amount}!` : amount.toString(),
      color: trueDmg ? '#f8fafc' : (crit ? '#ffbe0b' : '#ffffff'),
      size: crit ? 18 : 13,
      life: 0.55
    });
  }

  if (e.hp <= 0 && !e.dead) {
    e.dead = true;
    game.kills += 1;
    spawnBurstParticles(e.x, e.y, e.color, e.isBoss ? 36 : 10, e.isBoss ? 240 : 140);
    if (p.lifestealKill > 0) {
      p.hp = Math.min(p.maxHp, p.hp + p.lifestealKill);
    }

    // Drop XP gems
    const gemCount = e.isBoss ? 12 : 1;
    for (let i = 0; i < gemCount; i++) {
      game.gems.push({
        x: e.x + (Math.random() - 0.5) * (e.isBoss ? 70 : 10),
        y: e.y + (Math.random() - 0.5) * (e.isBoss ? 70 : 10),
        xp: e.isBoss ? 14 : e.xp,
        color: e.isBoss ? '#d96bff' : '#0ac8b9',
        radius: e.isBoss ? 9 : 6
      });
    }

    if (e.isBoss) {
      game.bossesKilled += 1;
      bossHud.classList.add('hidden');
      hud.classList.remove('boss-active');
      if (gameOptions.screenShakeEnabled) screenShake = 12;
      // 보스 처치 시 오른의 보물상자 드롭!
      game.chests.push({
        x: e.x,
        y: e.y,
        radius: 26,
        spawnTime: game.time
      });
      game.effects.push({ type: 'ring', x: e.x, y: e.y, r: 120, color: '#fb923c', life: 0.6, maxLife: 0.6 });
      game.floatTexts.push({ x: e.x, y: e.y - 40, text: '🔥 보물상자 출현!', color: '#fbbf24', size: 18, life: 1.5 });
    }
  }
}

// Enemy & Boss Spawning
let enemyIdCounter = 1;

// Enemy Templates: 체력(hp), 공격력(atk), 방어력(armor), 이동속도(speed), 사거리(range)
const ENEMY_TEMPLATES = {
  melee_minion:  { spriteKey: 'melee_minion',  hp: 30,  atk: 10, armor: 15, speed: 98,  range: 0,   radius: 16, color: '#e84057', xp: 2,  tier: 'normal', flying: false },
  ranged_minion: { spriteKey: 'ranged_minion', hp: 20,  atk: 11, armor: 5,  speed: 85,  range: 310, radius: 15, color: '#8b5cf6', xp: 3,  tier: 'normal', flying: false, rangedCd: 2.1 },
  cannon:        { spriteKey: 'cannon',        hp: 82,  atk: 17, armor: 35, speed: 70,  range: 220, radius: 21, color: '#f59e0b', xp: 6,  tier: 'medium', flying: false, rangedCd: 2.6 },
  raptor:        { spriteKey: 'raptor',        hp: 22,  atk: 11, armor: 8,  speed: 148, range: 0,   radius: 16, color: '#ea580c', xp: 3,  tier: 'normal', flying: true },
  wolf:          { spriteKey: 'wolf',          hp: 28,  atk: 13, armor: 12, speed: 162, range: 0,   radius: 17, color: '#6366f1', xp: 4,  tier: 'normal', flying: false },
  gromp:         { spriteKey: 'gromp',         hp: 110, atk: 16, armor: 40, speed: 78,  range: 0,   radius: 22, color: '#22c55e', xp: 8,  tier: 'elite',  flying: false },
  red_buff:      { spriteKey: 'red_buff',      hp: 185, atk: 22, armor: 55, speed: 72,  range: 0,   radius: 27, color: '#f97316', xp: 14, tier: 'elite',  flying: false },
};

function spawnEnemy() {
  const p = game.player;
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.max(canvas.width, canvas.height) * 0.6 + 60;
  const x = p.x + Math.cos(angle) * dist;
  const y = p.y + Math.sin(angle) * dist;

  const st = game.stage;
  const scale = 1 + (st - 1) * 0.35;
  const roll = Math.random();

  let type = 'melee_minion';
  if (st >= 4 && roll < 0.06) type = 'red_buff';
  else if (st >= 3 && roll < 0.14) type = 'gromp';
  else if (st >= 2 && roll < 0.24) type = 'cannon';
  else if (st >= 2 && roll < 0.38) type = 'raptor';
  else if (st >= 3 && roll < 0.50) type = 'wolf';
  else if (roll > 0.68) type = 'ranged_minion';

  const tpl = ENEMY_TEMPLATES[type];
  const hp = Math.round(tpl.hp * scale);

  game.enemies.push({
    id: enemyIdCounter++,
    type,
    spriteKey: tpl.spriteKey,
    tier: tpl.tier,
    flying: tpl.flying,
    x, y,
    hp, maxHp: hp,
    armor: tpl.armor + st * 3,
    speed: tpl.speed + Math.min(50, st * 4),
    range: tpl.range,
    rangedCd: tpl.rangedCd || 0,
    radius: tpl.radius,
    color: tpl.color,
    xp: tpl.xp,
    dmg: Math.round(tpl.atk + st * 2),
    attackTimer: tpl.range > 0 ? (1.0 + Math.random() * 0.8) : 0,
    chargeTime: 0,
    aimDx: 0,
    aimDy: 0,
    facing: 1,
    walkPhase: Math.random() * Math.PI * 2,
    isBoss: false,
    flash: 0,
    slowTimer: 0,
    stunTimer: 0,
    armorShredTimer: 0,
    armorShredRatio: 0,
    dead: false
  });
}

function spawnBoss(stage) {
  const p = game.player;
  const angle = Math.random() * Math.PI * 2;
  const x = p.x + Math.cos(angle) * 420;
  const y = p.y + Math.sin(angle) * 420;

  let bossInfo;
  if (stage === 2) {
    bossInfo = { name: '협곡의 전령', spriteKey: 'boss_herald', hp: 900, armor: 55, speed: 95, range: 0, radius: 42, color: '#a855f7', dmg: 22, pattern: 'charge', flying: false };
  } else if (stage === 4) {
    bossInfo = { name: '화염의 드래곤', spriteKey: 'boss_dragon', hp: 1950, armor: 70, speed: 90, range: 360, radius: 48, color: '#ef4444', dmg: 28, pattern: 'fireball', flying: true };
  } else {
    bossInfo = { name: `내셔 남작 (Stage ${stage})`, spriteKey: 'boss_baron', hp: 3100 + (stage - 6) * 950, armor: 90, speed: 78, range: 400, radius: 54, color: '#10b981', dmg: 35, pattern: 'baron', flying: false };
  }

  const boss = {
    id: enemyIdCounter++,
    type: 'boss',
    spriteKey: bossInfo.spriteKey,
    flying: bossInfo.flying,
    name: bossInfo.name,
    x, y,
    hp: bossInfo.hp,
    maxHp: bossInfo.hp,
    armor: bossInfo.armor,
    speed: bossInfo.speed,
    range: bossInfo.range,
    radius: bossInfo.radius,
    color: bossInfo.color,
    dmg: bossInfo.dmg,
    pattern: bossInfo.pattern,
    patternTimer: 2.5,
    charging: false,
    chargeWarn: 0,
    chargeDx: 0,
    chargeDy: 0,
    facing: 1,
    walkPhase: 0,
    isBoss: true,
    flash: 0,
    slowTimer: 0,
    stunTimer: 0,
    armorShredTimer: 0,
    armorShredRatio: 0,
    dead: false
  };

  game.enemies.push(boss);

  // Show Boss Warning & HUD
  Sound.boss();
  document.getElementById('boss-name').textContent = boss.name;
  bossHud.classList.remove('hidden');
  hud.classList.add('boss-active');

  document.getElementById('warning-boss-name').textContent = `${boss.name}이(가) 소환되었습니다!`;
  bossWarning.classList.remove('hidden');
  setTimeout(() => bossWarning.classList.add('hidden'), 2600);
}

// Level Up & Augment Selection
function triggerLevelUp() {
  const p = game.player;
  p.level += 1;
  p.xp -= p.xpNext;
  p.xpNext = Math.round(p.xpNext * 1.32 + 6);
  p.hp = Math.min(p.maxHp, p.hp + 15);
  isMouseDown = false;
  isRightMouseDown = false;
  Sound.levelup();
  spawnBurstParticles(p.x, p.y, '#fde047', 22, 180);

  state = 'paused';
  showAugmentChoices();
}

function rollAugmentTier() {
  const total = AUGMENT_TIERS.reduce((sum, t) => sum + t.weight, 0);
  let r = Math.random() * total;
  for (const t of AUGMENT_TIERS) {
    r -= t.weight;
    if (r <= 0) return t;
  }
  return AUGMENT_TIERS[0];
}

function createSkillUpgradeCard(p) {
  const base = CHAMPIONS[p.champKey];
  const upgradable = [];
  if (p.skillLevels.auto < 10) upgradable.push('auto');
  ['q', 'w', 'e', 'r'].forEach(k => {
    if (p.skillLevels[k] < 5) upgradable.push(k);
  });
  if (upgradable.length === 0) return null;

  const slot = upgradable[Math.floor(Math.random() * upgradable.length)];
  const curLv = p.skillLevels[slot];
  const nextLv = curLv + 1;

  if (slot === 'auto') {
    const isFusion = nextLv === 10;
    return {
      id: `up_auto_${nextLv}`,
      isSkillUp: true,
      name: isFusion ? '평타 최종 진화: Q 융합' : `평타 강화 (Lv.${nextLv}/10)`,
      tier: isFusion ? 'diamond' : 'platinum',
      tierLabel: isFusion ? '최종 진화' : '평타 강화',
      icon: base.autoIcon,
      desc: isFusion
        ? '평타가 Q스킬로 대체되어 발사되며 평타와 Q스킬의 스펙이 합쳐집니다!'
        : `기본 공격 피해량 +15% 및 공격 속도 +6% 증가 (Lv.${curLv} → Lv.${nextLv})`,
      apply: (pl) => { pl.skillLevels.auto = nextLv; }
    };
  }

  const sk = base.skills[slot];
  const isEvo = nextLv === 5;
  return {
    id: `up_${slot}_${nextLv}`,
    isSkillUp: true,
    name: isEvo ? `${slot.toUpperCase()} 최종 진화: ${sk.name}` : `${slot.toUpperCase()} 강화: ${sk.name} (Lv.${nextLv}/5)`,
    tier: isEvo ? 'emerald' : 'gold',
    tierLabel: isEvo ? '스킬 진화' : '스킬 레벨업',
    icon: sk.icon,
    desc: isEvo
      ? `${sk.name}이(가) 5레벨에 도달해 최종 스킬로 진화합니다! (위력 & 특수효과 대폭 강화)`
      : `${sk.name}의 피해량 및 효과가 +25% 강화됩니다. (Lv.${curLv} → Lv.${nextLv})`,
    apply: (pl) => { pl.skillLevels[slot] = nextLv; }
  };
}

function showAugmentChoices() {
  augmentCardsEl.innerHTML = '';

  const chosenIds = new Set();
  const choices = [];

  // 1번 슬롯: 스킬/평타 레벨업 카드 우선 제공
  const skillCard = createSkillUpgradeCard(game.player);
  if (skillCard) {
    chosenIds.add(skillCard.id);
    choices.push(skillCard);
  }

  // 나머지 슬롯: 총 4개 선택지가 되도록 5등급 확률 기반 마법공학 증강 추가
  while (choices.length < 4) {
    let picked = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const tierObj = rollAugmentTier();
      const candidates = AUGMENTS.filter(a => a.tier === tierObj.tier && !chosenIds.has(a.id));
      if (candidates.length > 0) {
        picked = candidates[Math.floor(Math.random() * candidates.length)];
        break;
      }
    }
    if (!picked) {
      const fallback = AUGMENTS.filter(a => !chosenIds.has(a.id));
      if (fallback.length === 0) break;
      picked = fallback[Math.floor(Math.random() * fallback.length)];
    }
    if (picked) {
      chosenIds.add(picked.id);
      choices.push(picked);
    }
  }

  choices.forEach(aug => {
    const tierMeta = AUGMENT_TIERS.find(t => t.tier === aug.tier);
    const badgeText = aug.isSkillUp ? aug.tierLabel : `${tierMeta.label} (${tierMeta.weight}%)`;
    const card = document.createElement('div');
    card.className = `aug-card tier-${aug.tier}`;
    card.innerHTML = `
      <div class="aug-tier-tag">${badgeText}</div>
      <div class="aug-icon">${aug.icon}</div>
      <h3>${aug.name}</h3>
      <p>${aug.desc}</p>
    `;
    card.addEventListener('click', () => {
      aug.apply(game.player);
      if (!aug.isSkillUp) {
        game.player.augments.push(aug);
        addAugmentChip(aug);
      }
      augmentModal.classList.add('hidden');
      state = 'playing';
      lastTime = performance.now();
    });
    augmentCardsEl.appendChild(card);
  });

  augmentModal.classList.remove('hidden');
}

function openRelicModal() {
  isMouseDown = false;
  isRightMouseDown = false;
  state = 'paused';
  Sound.levelup();
  relicCardsEl.innerHTML = '';

  const owned = new Set(game.player.relics.map(r => r.id));
  let pool = ORNN_RELICS.filter(r => !owned.has(r.id));
  if (pool.length < 3) pool = [...ORNN_RELICS];

  const choices = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    choices.push(pool.splice(idx, 1)[0]);
  }

  choices.forEach(relic => {
    const card = document.createElement('div');
    card.className = 'aug-card tier-ornn';
    card.innerHTML = `
      <div class="aug-tier-tag">오른의 걸작</div>
      <div class="aug-icon">${relic.icon}</div>
      <h3>${relic.name}</h3>
      <p>${relic.desc}</p>
    `;
    card.addEventListener('click', () => {
      relic.apply(game.player);
      game.player.relics.push(relic);
      const chip = document.createElement('div');
      chip.className = 'relic-chip';
      chip.textContent = `${relic.icon} ${relic.name}`;
      document.getElementById('active-relics').appendChild(chip);

      relicModal.classList.add('hidden');
      state = 'playing';
      lastTime = performance.now();
    });
    relicCardsEl.appendChild(card);
  });

  relicModal.classList.remove('hidden');
}

function addAugmentChip(aug) {
  const container = document.getElementById('active-augments');
  const chip = document.createElement('div');
  chip.className = `aug-chip ${aug.tier}`;
  chip.textContent = `${aug.icon} ${aug.name}`;
  container.appendChild(chip);
}

// Main Update Loop
function loop(now) {
  if (state === 'menu' || state === 'gameover') return;

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state === 'playing') {
    update(dt);
  }
  render();
  requestAnimationFrame(loop);
}

function update(dt) {
  const p = game.player;
  game.time += dt;
  game.stageTimer += dt;

  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 25);

  // Stage progression
  if (game.stageTimer >= game.stageDuration) {
    game.stageTimer -= game.stageDuration;
    game.stage += 1;
  }

  // Boss spawn every 2 stages (2, 4, 6, 8...)
  if (game.stage % 2 === 0 && !game.bossSpawnedStages.has(game.stage)) {
    game.bossSpawnedStages.add(game.stage);
    spawnBoss(game.stage);
  }

  // Player Movement (LoL Right-Click Move)
  const spd = getPlayerSpeed();
  if (p.moveTarget) {
    const dx = p.moveTarget.x - p.x;
    const dy = p.moveTarget.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 6) {
      p.moveTarget = null;
      p.isMoving = false;
    } else {
      p.x += (dx / dist) * spd * dt;
      p.y += (dy / dist) * spd * dt;
      p.isMoving = true;
      p.walkTime += dt * 13;
      if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
    }
  } else {
    p.isMoving = false;
    const aimDx = Math.cos(getAimAngle());
    if (Math.abs(aimDx) > 0.1) p.facing = aimDx > 0 ? 1 : -1;
  }

  if (p.invulnTimer > 0) p.invulnTimer -= dt;
  if (p.shieldTimer > 0) p.shieldTimer -= dt;
  if (p.speedBuffTimer > 0) p.speedBuffTimer -= dt;
  if (p.ezQStackTimer > 0) {
    p.ezQStackTimer -= dt;
    if (p.ezQStackTimer <= 0) p.ezQStacks = 0;
  }
  ['q', 'w', 'e', 'r'].forEach(k => {
    if (p.skillCds[k] > 0) p.skillCds[k] = Math.max(0, p.skillCds[k] - dt);
  });
  if (p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
  if (p.garenQTimer > 0) p.garenQTimer = Math.max(0, p.garenQTimer - dt);
  if (p.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);

  // 가렌 E (심판) 다단히트 회전 (5레벨 진화 시 범위 확대 & 타격 가속)
  if (p.garenSpinTimer > 0) {
    const eEvolved = p.skillLevels.e >= 5;
    p.garenSpinTimer -= dt;
    p.garenSpinTick -= dt;
    if (p.garenSpinTick <= 0) {
      p.garenSpinTick = eEvolved ? 0.14 : 0.22;
      const spinRadius = (eEvolved ? 148 : 115) + p.extraProj * 12;
      const eScale = getSkillLevelScale(p.skillLevels.e);
      dealAoeDamage(p.x, p.y, spinRadius, getPlayerAtk() * 0.65 * p.eMult * eScale, '#c8aa6e', false);
    }
  }

  // 아리 W (여우불) 공전 후 자동 발사
  for (let i = p.ahriFoxFires.length - 1; i >= 0; i--) {
    const ff = p.ahriFoxFires[i];
    ff.angle += dt * 5.5;
    ff.delay -= dt;
    ff.life -= dt;
    if (ff.delay <= 0) {
      const target = getNearestEnemies(p.x, p.y, 1)[0];
      if (target && Math.hypot(target.x - p.x, target.y - p.y) < 380) {
        const fx = p.x + Math.cos(ff.angle) * 42;
        const fy = p.y + Math.sin(ff.angle) * 42;
        const a = Math.atan2(target.y - fy, target.x - fx);
        spawnPlayerProj(fx, fy, a, 620, ff.dmg, 8, '#f472b6', 1, 1.0, false, false, 'orb');
        p.ahriFoxFires.splice(i, 1);
        continue;
      }
    }
    if (ff.life <= 0) p.ahriFoxFires.splice(i, 1);
  }

  // Auto Attack (미입력 시 사거리 내 가장 가까운 적 자동 공격 / 좌클릭 유지 시 커서 방향 공격)
  p.autoTimer -= dt;
  if (p.autoTimer <= 0) {
    const fired = fireBasicAttack(isMouseDown ? getAimAngle() : null);
    if (fired) {
      p.autoTimer = 1 / getPlayerAspd();
    } else {
      p.autoTimer = 0.08;
    }
  }

  // 발걸음 먼지 파티클 (Steam-grade)
  if (p.isMoving && Math.random() < 0.25) {
    game.particles.push({
      x: p.x + (Math.random() - 0.5) * 14,
      y: p.y + 18,
      vx: (Math.random() - 0.5) * 20,
      vy: -10 - Math.random() * 15,
      size: 2.5 + Math.random() * 2,
      color: 'rgba(214, 211, 209, 0.55)',
      life: 0.35,
      maxLife: 0.35
    });
  }

  // 오른 유물: 대장장이의 맹세 (6초마다 대장장이 망치 충격파)
  if (p.hasOrnnHammer) {
    p.ornnHammerTimer -= dt;
    if (p.ornnHammerTimer <= 0) {
      p.ornnHammerTimer = 6.0;
      Sound.ult();
      if (gameOptions.screenShakeEnabled) screenShake = 8;
      dealAoeDamage(p.x, p.y, 200, getPlayerAtk() * 3.0, '#fb923c', false, 1.5);
      game.effects.push({ type: 'lava_crater', x: p.x, y: p.y, r: 115, life: 1.1, maxLife: 1.1 });
      game.effects.push({ type: 'ring', x: p.x, y: p.y, r: 200, color: '#fb923c', life: 0.45, maxLife: 0.45 });
      spawnBurstParticles(p.x, p.y, '#fb923c', 22, 220);
    }
  }

  // Sunfire Aura (+ 타오르는 태양불꽃 화상 적용)
  if (p.sunfireLevel > 0) {
    p.sunfireTimer -= dt;
    if (p.sunfireTimer <= 0) {
      p.sunfireTimer = 0.5;
      const sunRadius = 115 + p.sunfireLevel * 15;
      dealAoeDamage(p.x, p.y, sunRadius, (10 + p.sunfireLevel * 8) * p.atkMult, '#ff7b00');
      if (p.forgefireLevel > 0) {
        game.enemies.forEach(e => {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= sunRadius + e.radius) {
            e.burnTimer = Math.max(e.burnTimer || 0, 2.5);
          }
        });
      }
    }
  }

  // Enemy Spawning
  const spawnInterval = Math.max(0.22, 1.15 - game.stage * 0.11);
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0 && game.enemies.length < 180) {
    game.spawnTimer = spawnInterval;
    const batch = game.stage >= 4 ? 2 : 1;
    for (let i = 0; i < batch; i++) spawnEnemy();
  }

  // Update Projectiles
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const pr = game.projectiles[i];
    pr.life -= dt;

    // Boomerang return logic (Ahri Q)
    if (pr.boomerang && !pr.returned && pr.life < pr.maxLife * 0.5) {
      pr.returned = true;
      pr.hitIds.clear();
    }
    if (pr.boomerang && pr.returned) {
      const a = Math.atan2(p.y - pr.y, p.x - pr.x);
      pr.vx = Math.cos(a) * pr.speed * 1.25;
      pr.vy = Math.sin(a) * pr.speed * 1.25;
    }

    pr.trail = pr.trail || [];
    pr.trail.push({ x: pr.x, y: pr.y });
    if (pr.trail.length > 7) pr.trail.shift();

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    // 이즈리얼 Q 마법공학 빔 비행 중 파티클 트레일 생성
    if (pr.shape === 'q_beam' && Math.random() < 0.75) {
      game.particles.push({
        x: pr.x + (Math.random() - 0.5) * 10,
        y: pr.y + (Math.random() - 0.5) * 10,
        vx: -pr.vx * 0.08,
        vy: -pr.vy * 0.08,
        size: 3.5,
        color: '#38bdf8',
        life: 0.22,
        maxLife: 0.22
      });
    }

    for (const e of game.enemies) {
      if (e.dead || pr.hitIds.has(e.id)) continue;
      if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
        pr.hitIds.add(e.id);
        if (pr.shredArmor > 0) {
          e.armorShredTimer = 5.0;
          e.armorShredRatio = pr.shredArmor;
        }
        if (pr.charm) e.charmTimer = 2.0;
        if (pr.ezQPassive) {
          p.ezQStacks = Math.min(5, (p.ezQStacks || 0) + 1);
          p.ezQStackTimer = 6.0;
        }
        if (pr.reduceCds > 0) {
          ['q', 'w', 'e', 'r'].forEach(k => {
            p.skillCds[k] = Math.max(0, p.skillCds[k] - pr.reduceCds);
          });
        }
        damageEnemy(e, pr.dmg, pr.isUlt, false, pr.slotTag);
        pr.pierce -= 1;
        if (pr.pierce <= 0) {
          pr.life = 0;
          break;
        }
      }
    }

    if (pr.life <= 0) game.projectiles.splice(i, 1);
  }

  // Update Enemy Projectiles
  for (let i = game.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = game.enemyProjectiles[i];
    ep.x += ep.vx * dt;
    ep.y += ep.vy * dt;
    ep.life -= dt;

    if (Math.hypot(ep.x - p.x, ep.y - p.y) <= ep.radius + p.radius) {
      damagePlayer(ep.dmg);
      ep.life = 0;
    }
    if (ep.life <= 0) game.enemyProjectiles.splice(i, 1);
  }

  // Update Enemies
  let activeBoss = null;
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.dead) {
      game.enemies.splice(i, 1);
      continue;
    }
    if (e.flash > 0) e.flash -= dt;
    if (e.slowTimer > 0) e.slowTimer -= dt;
    if (e.stunTimer > 0) e.stunTimer -= dt;
    if (e.armorShredTimer > 0) e.armorShredTimer -= dt;
    if (e.charmTimer > 0) e.charmTimer -= dt;

    // 화상(Burn) & 출혈(Bleed) 지속 피해 틱 처리
    if (e.burnTimer > 0 || e.bleedTimer > 0) {
      if (e.burnTimer > 0) e.burnTimer -= dt;
      if (e.bleedTimer > 0) e.bleedTimer -= dt;
      e.dotTick = (e.dotTick || 0) - dt;
      if (e.dotTick <= 0) {
        e.dotTick = 0.5;
        let dotDmg = 0;
        if (e.burnTimer > 0) dotDmg += Math.max(4, getPlayerAtk() * 0.35);
        if (e.bleedTimer > 0) dotDmg += Math.max(5, getPlayerAtk() * 0.42);
        if (dotDmg > 0) {
          damageEnemy(e, dotDmg, false, true);
          spawnBurstParticles(e.x, e.y, e.bleedTimer > 0 ? '#ef4444' : '#fb923c', 3, 60);
        }
      }
    }

    if (e.stunTimer > 0) continue;

    const slowFactor = e.slowTimer > 0 ? 0.6 : 1;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (Math.abs(dx) > 4) e.facing = dx >= 0 ? 1 : -1;
    e.walkPhase += dt * (e.flying ? 11 : (e.speed * 0.095)) * slowFactor;

    if (e.charmTimer > 0) {
      // 아리 E(매혹): 공격 못하고 아리 쪽으로 천천히 걸어옴
      e.x += (dx / dist) * (e.speed * 0.45) * dt;
      e.y += (dy / dist) * (e.speed * 0.45) * dt;
      continue;
    }

    if (e.isBoss) {
      activeBoss = e;
      updateBoss(e, dt, dx, dy, dist, slowFactor);
    } else if (e.range > 0) {
      // 원거리 미니언(310px) & 대포 미니언(220px): 사거리 밖이면 접근, 안이면 멈춰서 논타겟 탄환/포탄 발사
      if (e.chargeTime > 0) {
        e.chargeTime -= dt;
        if (e.chargeTime <= 0) {
          const isCannon = e.type === 'cannon';
          game.enemyProjectiles.push({
            x: e.x, y: e.y,
            vx: e.aimDx * (isCannon ? 230 : 265),
            vy: e.aimDy * (isCannon ? 230 : 265),
            radius: isCannon ? 10 : 7,
            color: isCannon ? '#fb923c' : '#c084fc',
            dmg: e.dmg,
            life: 2.3
          });
        }
      } else if (dist > e.range) {
        e.x += (dx / dist) * e.speed * slowFactor * dt;
        e.y += (dy / dist) * e.speed * slowFactor * dt;
      } else {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = e.rangedCd || 2.1;
          e.chargeTime = 0.35;
          e.aimDx = dx / dist;
          e.aimDy = dy / dist;
        }
      }
    } else {
      // 근거리 미니언 & 정글 몬스터: 직접 돌진
      e.x += (dx / dist) * e.speed * slowFactor * dt;
      e.y += (dy / dist) * e.speed * slowFactor * dt;
    }

    // Contact Damage
    if (dist <= e.radius + p.radius - 2) {
      damagePlayer(e.dmg);
    }
  }

  // Update Boss HUD
  if (activeBoss) {
    document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
    document.getElementById('boss-hp-text').textContent = `${Math.max(0, Math.round(activeBoss.hp))} / ${activeBoss.maxHp}`;
  }

  // Update Gems
  for (let i = game.gems.length - 1; i >= 0; i--) {
    const g = game.gems[i];
    const d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d <= p.pickupRange) {
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      g.x += Math.cos(a) * 420 * dt;
      g.y += Math.sin(a) * 420 * dt;
    }
    if (d <= p.radius + 10) {
      p.xp += g.xp;
      Sound.gem();
      game.gems.splice(i, 1);
      if (p.xp >= p.xpNext) {
        triggerLevelUp();
        break;
      }
    }
  }

  // Update Boss Treasure Chests (오른의 대장간 유물 상자)
  for (let i = game.chests.length - 1; i >= 0; i--) {
    const c = game.chests[i];
    if (Math.hypot(p.x - c.x, p.y - c.y) <= p.radius + c.radius + 14) {
      game.chests.splice(i, 1);
      openRelicModal();
      return;
    }
  }

  // Effects, Particles & Float Text
  for (let i = game.effects.length - 1; i >= 0; i--) {
    game.effects[i].life -= dt;
    if (game.effects[i].life <= 0) game.effects.splice(i, 1);
  }
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const pt = game.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.floatTexts.length - 1; i >= 0; i--) {
    const ft = game.floatTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) game.floatTexts.splice(i, 1);
  }

  updateHUD();
}

function updateBoss(b, dt, dx, dy, dist, slowFactor) {
  if (b.chargeWarn > 0) {
    b.chargeWarn -= dt;
    if (b.chargeWarn <= 0) {
      b.charging = 0.55;
    }
    return;
  }

  if (b.charging > 0) {
    b.charging -= dt;
    b.x += b.chargeDx * 480 * dt;
    b.y += b.chargeDy * 480 * dt;
    return;
  }

  // Normal chase
  b.x += (dx / dist) * b.speed * slowFactor * dt;
  b.y += (dy / dist) * b.speed * slowFactor * dt;

  b.patternTimer -= dt;
  if (b.patternTimer <= 0) {
    if (b.pattern === 'charge') {
      b.patternTimer = 4.2;
      b.chargeWarn = 0.85;
      b.chargeDx = dx / dist;
      b.chargeDy = dy / dist;
    } else if (b.pattern === 'fireball') {
      b.patternTimer = 3.2;
      const baseA = Math.atan2(dy, dx);
      for (let k = -2; k <= 2; k++) {
        const a = baseA + k * 0.22;
        game.enemyProjectiles.push({
          x: b.x, y: b.y,
          vx: Math.cos(a) * 260,
          vy: Math.sin(a) * 260,
          radius: 10, color: '#ff595e', dmg: 18, life: 2.5
        });
      }
    } else {
      // Baron: 8-way acid projectiles
      b.patternTimer = 3.0;
      const baseA = Math.atan2(dy, dx);
      for (let k = 0; k < 8; k++) {
        const a = baseA + (Math.PI * 2 / 8) * k;
        game.enemyProjectiles.push({
          x: b.x, y: b.y,
          vx: Math.cos(a) * 230,
          vy: Math.sin(a) * 230,
          radius: 11, color: '#38b000', dmg: 22, life: 2.8
        });
      }
    }
  }
}

function damagePlayer(dmg) {
  const p = game.player;
  if (p.invulnTimer > 0) return;

  let finalDmg = p.shieldTimer > 0 ? dmg * 0.45 : dmg;
  if (p.damageReduction > 0) {
    finalDmg *= Math.max(0.25, 1 - p.damageReduction);
  }
  p.hp -= finalDmg;
  p.invulnTimer = 0.45;
  if (gameOptions.screenShakeEnabled) screenShake = 6;
  Sound.hit();

  // 자크쇼의 외피: 피격 시 주변 적에게 역습 충격파
  if (p.hasJaksho) {
    dealAoeDamage(p.x, p.y, 145, getPlayerAtk() * 1.6, '#c084fc');
    game.effects.push({ type: 'ring', x: p.x, y: p.y, r: 145, color: '#c084fc', life: 0.35, maxLife: 0.35 });
  }

  if (p.hp <= 0) {
    if (p.revives > 0) {
      p.revives -= 1;
      p.hp = Math.round(p.maxHp * 0.6);
      p.invulnTimer = 2.0;
      game.effects.push({ type: 'ring', x: p.x, y: p.y, r: 160, color: '#ffd166', life: 0.6, maxLife: 0.6 });
      game.floatTexts.push({ x: p.x, y: p.y - 30, text: '수호 천사 발동!', color: '#ffd166', size: 20, life: 1.2 });
    } else {
      p.hp = 0;
      endGame();
    }
  }
}

function endGame() {
  state = 'gameover';
  document.getElementById('res-stage').textContent = game.stage;
  document.getElementById('res-time').textContent = formatTime(game.time);
  document.getElementById('res-level').textContent = game.player.level;
  document.getElementById('res-kills').textContent = game.kills;
  gameoverModal.classList.remove('hidden');
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateHUD() {
  const p = game.player;
  document.getElementById('hud-level').textContent = p.level;
  document.getElementById('hud-hp-fill').style.width = `${(p.hp / p.maxHp) * 100}%`;
  document.getElementById('hud-hp-text').textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
  document.getElementById('hud-xp-fill').style.width = `${Math.min(100, (p.xp / p.xpNext) * 100)}%`;
  document.getElementById('hud-xp-text').textContent = `XP ${p.xp} / ${p.xpNext}`;

  document.getElementById('hud-stage').textContent = game.stage;
  document.getElementById('hud-timer').textContent = formatTime(game.time);
  document.getElementById('hud-kills').textContent = game.kills;
  document.getElementById('hud-atk').textContent = getPlayerAtk();
  document.getElementById('hud-aspd').textContent = getPlayerAspd().toFixed(2);
  document.getElementById('hud-crit').textContent = `${Math.min(100, Math.round(p.critChance * 100))}%`;
  document.getElementById('hud-spd').textContent = Math.round(getPlayerSpeed());

  // Low HP Vignette Warning
  const vig = document.getElementById('low-hp-vignette');
  if (vig) vig.classList.toggle('hidden', p.hp / p.maxHp > 0.3);

  // Active Buffs (Ezreal Q Stacks with Loading/Progress Bar, Blue Buff, Red Buff)
  const buffsEl = document.getElementById('active-buffs');
  if (buffsEl) {
    let html = '';
    if (p.ezQStacks > 0) {
      const pct = Math.max(0, Math.min(100, (p.ezQStackTimer / 6.0) * 100));
      html += `
        <div class="buff-pill">
          <span>⚡ 주문의 힘 ${p.ezQStacks}/5 (+${p.ezQStacks * 6}% 공속) · ${p.ezQStackTimer.toFixed(1)}s</span>
          <div class="buff-progress-track">
            <div class="buff-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }
    if (p.hasBlueBuff) html += `<div class="buff-pill blue"><span>🔵 블루 버프 (쿨감+재생)</span></div>`;
    if (p.hasRedBuff) html += `<div class="buff-pill red"><span>🔴 레드 버프 (둔화+화상)</span></div>`;
    buffsEl.innerHTML = html;
  }

  // Right Quest Tracker Update
  const evoCount = ['q', 'w', 'e', 'r'].filter(k => p.skillLevels[k] >= 5).length;
  const qBoss = document.getElementById('q-boss');
  const qEvo = document.getElementById('q-evo');
  const qLv = document.getElementById('q-lv');
  if (qBoss) {
    document.getElementById('q-boss-cnt').textContent = Math.min(1, game.bossesKilled);
    qBoss.classList.toggle('done', game.bossesKilled >= 1);
    document.getElementById('q-evo-cnt').textContent = Math.min(2, evoCount);
    qEvo.classList.toggle('done', evoCount >= 2);
    document.getElementById('q-lv-cnt').textContent = Math.min(10, p.level);
    qLv.classList.toggle('done', p.level >= 10);
  }

  document.getElementById('slot-auto').classList.toggle('active-mode', p.attackMoveMode);
  document.getElementById('slot-auto').classList.toggle('evolved', p.skillLevels.auto >= 10);
  document.getElementById('lv-auto').textContent = p.skillLevels.auto >= 10 ? 'MAX(Q)' : `Lv.${p.skillLevels.auto}`;

  ['q', 'w', 'e', 'r'].forEach(k => {
    const lv = p.skillLevels[k];
    document.getElementById(`lv-${k}`).textContent = lv >= 5 ? 'MAX' : `Lv.${lv}`;
    document.getElementById(`slot-${k}`).classList.toggle('evolved', lv >= 5);

    const cdEl = document.getElementById(`cd-${k}`);
    if (p.skillCds[k] > 0) {
      cdEl.textContent = p.skillCds[k].toFixed(1);
      cdEl.classList.add('active');
    } else {
      cdEl.classList.remove('active');
    }
  });
}

// Rendering
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!game) return;

  const p = game.player;
  ctx.save();

  // Camera Center + Screen Shake
  const shakeAmt = gameOptions.screenShakeEnabled ? screenShake : 0;
  const shakeX = (Math.random() - 0.5) * shakeAmt;
  const shakeY = (Math.random() - 0.5) * shakeAmt;
  const camX = canvas.width / 2 - p.x + shakeX;
  const camY = canvas.height / 2 - p.y + shakeY;
  ctx.translate(camX, camY);

  // Draw Summoner's Rift Background (No square grid!)
  drawSummonersRiftBackground(p.x, p.y);

  // A키 평타 사거리 표시 (LoL Attack Range Indicator)
  if (p.attackMoveMode) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.attackRange, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 200, 185, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 200, 185, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Sunfire Aura visual (Rotating Magic Circle)
  if (p.sunfireLevel > 0) {
    const sunR = 115 + p.sunfireLevel * 15;
    drawMagicCircle(p.x, p.y, sunR, 'rgba(255, 115, 0, 0.5)', game.time * 0.8);
  }

  // Garen E (심판) 바닥 회전 마법진
  if (p.champKey === 'garen' && p.garenSpinTimer > 0) {
    const spinR = (p.skillLevels.e >= 5 ? 148 : 115) + p.extraProj * 12;
    drawMagicCircle(p.x, p.y, spinR, 'rgba(253, 224, 71, 0.55)', -game.time * 4.5);
  }

  // Draw Boss Treasure Chests (오른의 대장간 보물상자)
  for (const c of game.chests) {
    const hover = Math.sin(game.time * 4) * 5;
    // 하늘로 뻗는 황금 빛기둥
    ctx.save();
    const beamGrad = ctx.createLinearGradient(c.x, c.y - 160, c.x, c.y + 10);
    beamGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
    beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0.38)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(c.x - 24, c.y - 160, 48, 170);

    // 바닥 마법진
    drawMagicCircle(c.x, c.y + 6, 36, 'rgba(251, 146, 60, 0.75)', game.time * 1.6);

    // 보물상자 본체
    ctx.translate(c.x, c.y - 4 + hover);
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.fillRect(-20, -14, 40, 28);
    ctx.strokeRect(-20, -14, 40, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-20, -4, 40, 5);
    ctx.fillRect(-4, -6, 8, 10);

    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText('🔥 오른의 보물상자', 0, -24);
    ctx.restore();
  }

  // Draw XP Gems (Glowing Hextech Crystals)
  for (const g of game.gems) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(game.time * 2.5);
    const r = g.radius;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.25);
    ctx.lineTo(r * 0.9, 0);
    ctx.lineTo(0, r * 1.25);
    ctx.lineTo(-r * 0.9, 0);
    ctx.closePath();
    ctx.fillStyle = g.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Draw Effects (under entities)
  for (const ef of game.effects) {
    const alpha = Math.max(0, ef.life / ef.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (ef.type === 'ring') {
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (1.1 - alpha * 0.2), 0, Math.PI * 2);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (ef.type === 'spin') {
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(200, 170, 110, 0.16)';
      ctx.fill();
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (ef.type === 'line') {
      ctx.beginPath();
      ctx.moveTo(ef.x1, ef.y1);
      ctx.lineTo(ef.x2, ef.y2);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (ef.type === 'sword') {
      // 가렌 R (데마시아의 정의) 빛나는 반투명 거대 에너지 대검 낙하 + 바닥 마법진
      drawMagicCircle(ef.x, ef.y, 140, 'rgba(110, 231, 183, 0.7)', (1 - alpha) * 3);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = '#6ee7b7';
      ctx.shadowBlur = 24;
      const dropY = (1 - alpha) * 45;
      ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ef.x, ef.y + 18);
      ctx.lineTo(ef.x - 22, ef.y - 165 + dropY);
      ctx.lineTo(ef.x, ef.y - 190 + dropY);
      ctx.lineTo(ef.x + 22, ef.y - 165 + dropY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(ef.x - 42, ef.y - 168 + dropY, 84, 12);
      ctx.restore();
    } else if (ef.type === 'lava_crater') {
      // 첨부 사진 스타일의 이글거리는 용암 폭발 크레이터
      ctx.save();
      ctx.fillStyle = 'rgba(28, 25, 23, 0.88)';
      ctx.beginPath();
      ctx.ellipse(ef.x, ef.y, ef.r, ef.r * 0.72, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 16;
      for (let k = 0; k < 7; k++) {
        const a = (Math.PI * 2 / 7) * k + 0.3;
        ctx.beginPath();
        ctx.moveTo(ef.x, ef.y);
        ctx.lineTo(ef.x + Math.cos(a) * ef.r * 0.55, ef.y + Math.sin(a) * ef.r * 0.4);
        ctx.lineTo(ef.x + Math.cos(a + 0.15) * ef.r * 0.9, ef.y + Math.sin(a + 0.15) * ef.r * 0.65);
        ctx.strokeStyle = k % 2 === 0 ? '#fde047' : '#f97316';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    } else if (ef.type === 'stop_ring') {
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 26 * (1 - alpha * 0.4), 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (ef.type === 'slash') {
      // 가렌 기본 공격 부채꼴 베기 궤적
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r, ef.angle - 0.85, ef.angle + 0.85);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (ef.type === 'q_slam') {
      // 가렌 Q 결정타 황금빛 충격파 + 균열 이펙트
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r * (1.05 - alpha * 0.15), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 209, 102, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 / 6) * k;
        ctx.beginPath();
        ctx.moveTo(ef.x, ef.y);
        ctx.lineTo(ef.x + Math.cos(a) * ef.r * 0.9, ef.y + Math.sin(a) * ef.r * 0.9);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    } else if (ef.type === 'arcane_rift') {
      // 이즈리얼 E 비전 이동 공간 균열 이펙트
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 200, 185, 0.22)';
      ctx.fill();
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const a = (Math.PI * 2 / 5) * k + (1 - alpha) * 2;
        ctx.beginPath();
        ctx.moveTo(ef.x, ef.y);
        ctx.lineTo(ef.x + Math.cos(a) * ef.r * 0.85, ef.y + Math.sin(a) * ef.r * 0.85);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (ef.type === 'move_click') {
      // 우클릭 이동 마커
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, 16 * alpha, 0, Math.PI * 2);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw Enemies (Animated Full-Body LoL Monsters & Minions)
  for (const e of game.enemies) {
    // Boss Charge Telegraph
    if (e.isBoss && e.chargeWarn > 0) {
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + e.chargeDx * 320, e.y + e.chargeDy * 320);
      ctx.strokeStyle = 'rgba(255, 50, 70, 0.55)';
      ctx.lineWidth = e.radius * 1.4;
      ctx.stroke();
    }

    // Ranged Minion Non-target Telegraph
    if (e.type === 'ranged_minion' && e.chargeTime > 0) {
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + e.aimDx * 260, e.y + e.aimDy * 260);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const sprite = ENEMY_IMAGES[e.spriteKey];
    const size = e.radius * 2.5;
    const bounce = e.flying
      ? Math.sin(e.walkPhase) * 7 - 12
      : (e.type === 'gromp' ? -Math.abs(Math.sin(e.walkPhase * 0.8)) * 13 : -Math.abs(Math.sin(e.walkPhase)) * 4.5);
    const tilt = e.flying ? Math.sin(e.walkPhase * 0.5) * 0.08 : Math.sin(e.walkPhase) * 0.11;

    // 1. 2.5D Directional Cast Shadow (우하단으로 길게 드리워지는 입체 그림자)
    ctx.beginPath();
    ctx.ellipse(e.x + e.radius * 0.35, e.y + e.radius * 0.88, e.radius * 0.98, e.radius * 0.38, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8, 12, 18, 0.5)';
    ctx.fill();

    // Elite / Boss Ground Aura
    if (e.isBoss || e.tier === 'elite') {
      drawMagicCircle(e.x, e.y + e.radius * 0.65, e.radius * 1.15, e.isBoss ? 'rgba(255, 209, 102, 0.65)' : 'rgba(249, 115, 22, 0.55)', game.time * (e.isBoss ? 1.5 : 1.0));
    }

    // 2. Animated Limbs / Wings / Tentacles (생동감 있는 관절 파츠 애니메이션)
    if (e.spriteKey === 'boss_herald') {
      // 협곡의 전령: 꿈틀거리는 절지 다리 6개 & 개폐되는 양쪽 집게발
      ctx.strokeStyle = '#6b21a8';
      ctx.lineWidth = 4;
      for (let side = -1; side <= 1; side += 2) {
        for (let leg = -1; leg <= 1; leg++) {
          const swing = Math.sin(e.walkPhase + leg * 1.5 + side) * 7;
          ctx.beginPath();
          ctx.moveTo(e.x + side * 18, e.y + leg * 10);
          ctx.lineTo(e.x + side * (e.radius + 10), e.y + leg * 14 + swing);
          ctx.stroke();
        }
      }
    } else if (e.spriteKey === 'boss_baron') {
      // 내셔 남작: 사방으로 꿈틀거리는 공허 촉수 4개
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI * 2 / 4) * k + Math.sin(game.time * 3 + k) * 0.35;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + 10);
        ctx.quadraticCurveTo(
          e.x + Math.cos(a) * 45, e.y + Math.sin(a) * 45,
          e.x + Math.cos(a + 0.3) * 68, e.y + Math.sin(a + 0.3) * 60
        );
        ctx.stroke();
      }
    } else if (!e.flying && e.type !== 'cannon') {
      const legStride = Math.sin(e.walkPhase) * (e.radius * 0.36);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(3, e.radius * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(e.x - e.radius * 0.28, e.y + e.radius * 0.45);
      ctx.lineTo(e.x - e.radius * 0.28 + legStride, e.y + e.radius * 0.88);
      ctx.moveTo(e.x + e.radius * 0.28, e.y + e.radius * 0.45);
      ctx.lineTo(e.x + e.radius * 0.28 - legStride, e.y + e.radius * 0.88);
      ctx.stroke();
    }

    // 3. Sprite Body with Flip, Bounce, Tilt, Squash & Stretch
    ctx.save();
    ctx.translate(e.x, e.y + bounce);
    ctx.rotate(tilt);
    ctx.scale(e.facing, 1);

    if (e.flying) {
      // 칼날부리 / 화염 드래곤: 날갯짓 스케일 애니메이션
      const wingFlap = Math.sin(e.walkPhase * 1.8);
      ctx.scale(1 + wingFlap * 0.14, 1 - wingFlap * 0.08);
    } else if (e.type === 'gromp') {
      // 그롬프: 점프 시 세로 스트레치, 착지 시 가로 스쿼시
      const jump = Math.abs(Math.sin(e.walkPhase * 0.8));
      ctx.scale(1.08 - jump * 0.16, 0.92 + jump * 0.2);
    }

    if (sprite && sprite.complete) {
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
    }

    // 대포 미니언 바퀴 회전 애니메이션
    if (e.type === 'cannon') {
      const wheelRot = e.walkPhase * 1.4;
      [-10, 10].forEach(wx => {
        ctx.save();
        ctx.translate(wx, e.radius * 0.55);
        ctx.rotate(wheelRot);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
        ctx.moveTo(0, -5); ctx.lineTo(0, 5);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Hit Flash / Slow Tint Overlay
    if (e.flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.slowTimer > 0) {
      ctx.fillStyle = 'rgba(76, 201, 240, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Small HP bar & Status Icons (Armor Shred / Charm)
    if (!e.isBoss && e.hp < e.maxHp) {
      const w = e.radius * 2;
      ctx.fillStyle = '#1a060a';
      ctx.fillRect(e.x - w / 2, e.y - e.radius * 1.45, w, 4);
      ctx.fillStyle = '#e84057';
      ctx.fillRect(e.x - w / 2, e.y - e.radius * 1.45, w * (e.hp / e.maxHp), 4);
    }
    let statusIcons = '';
    if (e.armorShredTimer > 0) statusIcons += '🛡️↓ ';
    if (e.stunTimer > 0) statusIcons += '💫 ';
    if (e.burnTimer > 0) statusIcons += '🔥 ';
    if (e.bleedTimer > 0) statusIcons += '🩸 ';
    if (e.charmTimer > 0) statusIcons += '💖 ';
    if (statusIcons) {
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(statusIcons.trim(), e.x, e.y - e.radius * 1.65);
    }
  }

  // Draw Enemy Projectiles
  for (const ep of game.enemyProjectiles) {
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
    ctx.fillStyle = ep.color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Draw Player Projectiles (+ Glowing Motion Trails)
  for (const pr of game.projectiles) {
    if (pr.trail && pr.trail.length > 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let t = 0; t < pr.trail.length - 1; t++) {
        const pt = pr.trail[t];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(2, pr.radius * 0.45 * ((t + 1) / pr.trail.length)), 0, Math.PI * 2);
        ctx.fillStyle = pr.color;
        ctx.globalAlpha = ((t + 1) / pr.trail.length) * 0.35;
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pr.x, pr.y);
    const angle = Math.atan2(pr.vy, pr.vx);
    ctx.rotate(angle);
    ctx.shadowColor = pr.color;
    ctx.shadowBlur = 12;

    if (pr.shape === 'q_beam') {
      // 이즈리얼 Q: 평타와 완전히 구별되는 초대형 마법공학 에너지 창 + 플라즈마 코어
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      const grad = ctx.createLinearGradient(-64, 0, 34, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.45, '#0ac8b9');
      grad.addColorStop(0.85, '#7dd3fc');
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(-64, -pr.radius * 0.95);
      ctx.lineTo(-34, 0);
      ctx.lineTo(-64, pr.radius * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (pr.shape === 'w_wave') {
      // 이즈리얼 W: 경로상 방어력 감소 황금 에너지 파동
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6, 0, pr.radius * 0.7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (pr.shape === 'q_orb') {
      // 아리 Q: 화려한 별빛 회전 대옥
      const color = pr.returned ? '#34d399' : '#38bdf8';
      ctx.rotate(game.time * 12);
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(-pr.radius * 0.5, -pr.radius * 0.5, pr.radius, pr.radius);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (pr.shape === 'crescent') {
      // 이즈리얼 R: 정조준 일격 거대 초승달 에너지파
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#0ac8b9';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (pr.shape === 'arrow' || pr.isUlt) {
      // 이즈리얼 신비한 화살 (빛나는 에너지 화살 형태)
      const len = pr.isUlt ? pr.radius * 2.2 : pr.radius * 2.6;
      const w = pr.isUlt ? pr.radius * 0.9 : pr.radius * 0.7;
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(-len * 0.6, -w);
      ctx.lineTo(-len * 0.3, 0);
      ctx.lineTo(-len * 0.6, w);
      ctx.closePath();
      ctx.fillStyle = pr.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (pr.shape === 'ring') {
      // 이즈리얼 W: 정수의 흐름 노란 룬 고리
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (pr.shape === 'heart') {
      // 아리 E: 매혹 하트
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(-4, -3, 6, 0, Math.PI * 2);
      ctx.arc(4, -3, 6, 0, Math.PI * 2);
      ctx.moveTo(-10, -1);
      ctx.lineTo(0, 11);
      ctx.lineTo(10, -1);
      ctx.fill();
    } else if (pr.shape === 'orb') {
      // 아리 현혹의 구슬 / 여우불 (빛나는 구슬)
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fillStyle = pr.returned ? '#34d399' : pr.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-4, -3, pr.radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fillStyle = pr.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 아리 W 공전 중인 여우불 렌더링
  for (const ff of p.ahriFoxFires) {
    const fx = p.x + Math.cos(ff.angle) * 42;
    const fy = p.y + Math.sin(ff.angle) * 42;
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#f472b6';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Draw Player (Full-Body Vampire Survivors Style Animated Character + LoL Skill Motions)
  ctx.save();
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 20) % 2 === 0) {
    ctx.globalAlpha = 0.5;
  }

  // 가렌 W (용기) 황금 방패 오라
  if (p.shieldTimer > 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 38, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // 1. Floor Shadow
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 22, 16, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

  // 2. Animated Legs (Walking stride)
  const stride = p.isMoving ? Math.sin(p.walkTime) * 7 : 0;
  const bounceY = p.isMoving ? -Math.abs(Math.sin(p.walkTime)) * 4 : Math.sin(game.time * 3) * 1.2;
  let bodyTilt = p.isMoving ? Math.sin(p.walkTime) * 0.08 : 0;

  // 가렌 E (심판) 360도 고속 회전 모션 & Q (결정타) 내리찍기 모션
  const isGarenSpinning = p.champKey === 'garen' && p.garenSpinTimer > 0;
  if (isGarenSpinning) {
    bodyTilt = (2.2 - p.garenSpinTimer) * 24;
  } else if (p.champKey === 'garen' && p.garenQTimer > 0) {
    bodyTilt = Math.sin((p.garenQTimer / 0.35) * Math.PI) * 0.45 * p.facing;
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - 6, p.y + 10 + bounceY);
  ctx.lineTo(p.x - 6 + stride, p.y + 22);
  ctx.moveTo(p.x + 6, p.y + 10 + bounceY);
  ctx.lineTo(p.x + 6 - stride, p.y + 22);
  ctx.stroke();

  // 3. Full-Body Champion Sprite + Attack Lunge/Motion
  const champImg = CHAMPION_IMAGES[p.champKey];
  const charW = 54;
  const charH = 60;

  let lungeX = 0;
  let lungeY = 0;
  if (p.attackAnimTimer > 0 && p.champKey !== 'garen') {
    const recoil = Math.sin((p.attackAnimTimer / 0.2) * Math.PI) * 6;
    lungeX = Math.cos(p.attackAngle) * recoil;
    lungeY = Math.sin(p.attackAngle) * recoil;
  }

  ctx.save();
  ctx.translate(p.x + lungeX, p.y - 4 + bounceY + lungeY);
  ctx.rotate(bodyTilt);
  ctx.scale(p.facing, 1);

  if (champImg && champImg.complete) {
    ctx.drawImage(champImg, -charW / 2, -charH / 2, charW, charH);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }

  // 가렌 E (심판) 회전 시 빛나는 반투명 에너지 대검 & 넓은 검기 궤적
  if (isGarenSpinning) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = '#6ee7b7';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(167, 243, 208, 0.6)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.lineTo(96, -10);
    ctx.lineTo(114, 0);
    ctx.lineTo(96, 10);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 118, -0.9, 0.9);
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 챔피언 머리 위 이름표 & 슬림 체력바 (Steam-grade)
  ctx.save();
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillText(p.name, p.x + 1, p.y - 45);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(p.name, p.x, p.y - 46);
  const bw = 44;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(p.x - bw / 2 - 1, p.y - 41, bw + 2, 6);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(p.x - bw / 2, p.y - 40, bw * Math.max(0, p.hp / p.maxHp), 4);
  ctx.restore();

  // 이즈리얼/아리 공격 시 손끝 에너지 섬광 모션
  if (p.attackAnimTimer > 0 && p.champKey !== 'garen') {
    const flashX = p.x + Math.cos(p.attackAngle) * 26;
    const flashY = p.y - 4 + Math.sin(p.attackAngle) * 26;
    ctx.beginPath();
    ctx.arc(flashX, flashY, 9 * (p.attackAnimTimer / 0.2), 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }

  // Aim Reticle Indicator (A키 공격 모드일 때 밝은 조준점)
  const aimA = getAimAngle();
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(aimA) * 38, p.y + Math.sin(aimA) * 38, p.attackMoveMode ? 6 : 3.5, 0, Math.PI * 2);
  ctx.fillStyle = p.attackMoveMode ? '#fde047' : p.color;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Particles Rendering (Steam-grade hit sparks, trails, bursts)
  for (const pt of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Damage Text
  for (const ft of game.floatTexts) {
    ctx.font = `bold ${ft.size}px sans-serif`;
    ctx.fillStyle = ft.color;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  }

  ctx.restore();
}

function tileHash(gx, gy) {
  const n = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawMagicCircle(x, y, r, color, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();
  // 내접 육망성/다각형 룬
  for (let offset = 0; offset < 2; offset++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (Math.PI * 2 / 3) * i + offset * (Math.PI / 3);
      const px = Math.cos(a) * r * 0.84;
      const py = Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSummonersRiftBackground(px, py) {
  const left = px - canvas.width / 2 - 120;
  const right = px + canvas.width / 2 + 120;
  const top = py - canvas.height / 2 - 120;
  const bottom = py + canvas.height / 2 + 120;

  // 1. 첨부 이미지처럼 밝고 선명하게 몹/이펙트가 돋보이는 2.5D 협곡 고원 바탕
  ctx.fillStyle = '#335c3d';
  ctx.fillRect(left, top, right - left, bottom - top);

  // 2. 유기적인 2.5D 지형 디테일 (햇살 스팟, 바위 군락, 긴 방향성 그림자, 산호/야생 덤불, 지면 균열)
  const cell = 230;
  const sx = Math.floor(left / cell);
  const ex = Math.ceil(right / cell);
  const sy = Math.floor(top / cell);
  const ey = Math.ceil(bottom / cell);

  for (let gx = sx; gx <= ex; gx++) {
    for (let gy = sy; gy <= ey; gy++) {
      const h1 = tileHash(gx, gy);
      const h2 = tileHash(gx + 19, gy - 7);
      const ox = gx * cell + h1 * cell * 0.85;
      const oy = gy * cell + h2 * cell * 0.85;

      // 밝은 햇살 지대 & 이끼 낀 어두운 암반 패치 교차
      ctx.beginPath();
      ctx.ellipse(ox, oy, 95 + h1 * 60, 65 + h2 * 45, h1 * Math.PI, 0, Math.PI * 2);
      ctx.fillStyle = h1 > 0.45 ? 'rgba(92, 138, 92, 0.34)' : 'rgba(28, 48, 36, 0.44)';
      ctx.fill();

      // 강가나 미드 도로 위에는 장식물 제외
      const riverDist = Math.abs(oy - (ox + Math.sin(ox * 0.0025) * 140));
      const midDist = Math.abs(oy - (-ox + Math.sin(ox * 0.002) * 95));
      if (riverDist < 175 || midDist < 155) continue;

      if (h1 < 0.24) {
        // 2.5D 협곡 부시 (긴 대각선 그림자 + 입체 잎)
        ctx.fillStyle = 'rgba(10, 18, 16, 0.42)';
        ctx.beginPath();
        ctx.ellipse(ox + 20, oy + 18, 38, 20, 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1b3d22';
        ctx.beginPath();
        ctx.arc(ox, oy, 26, 0, Math.PI * 2);
        ctx.arc(ox - 18, oy + 8, 18, 0, Math.PI * 2);
        ctx.arc(ox + 18, oy + 8, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(ox - 6, oy - 8, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (h1 < 0.56) {
        // 작은 붉은 산호초/야생화 & 풀잎 (첨부 사진의 붉은 포인트 디테일)
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(ox - 8, oy, 3, 9);
        ctx.fillRect(ox - 2, oy + 2, 3, 7);
        ctx.beginPath();
        ctx.arc(ox + 12, oy - 8, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = h2 > 0.62 ? '#ef4444' : (h2 > 0.3 ? '#fde047' : '#7dd3fc');
        ctx.fill();
      } else if (h1 > 0.80) {
        // 2.5D 고대 암반 & 긴 대각선 그림자 + 자갈
        ctx.fillStyle = 'rgba(10, 15, 22, 0.45)';
        ctx.beginPath();
        ctx.ellipse(ox + 24, oy + 18, 36, 17, 0.26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3f4956';
        ctx.beginPath();
        ctx.ellipse(ox, oy, 26, 17, h2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#738296';
        ctx.beginPath();
        ctx.ellipse(ox - 5, oy - 5, 15, 10, h2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(ox - 9, oy - 4, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. 자연스럽게 굽이치는 협곡의 강 (River: y ≈ x + sin(x)*140)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const step = 80;
  ctx.beginPath();
  for (let x = left - 200; x <= right + 200; x += step) {
    const y = x + Math.sin(x * 0.0025) * 140;
    if (x === left - 200) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  // 모래/자갈 강변
  ctx.strokeStyle = '#6b654b';
  ctx.lineWidth = 240;
  ctx.stroke();
  // 푸른 강물
  ctx.strokeStyle = '#1e5b82';
  ctx.lineWidth = 195;
  ctx.stroke();
  // 반짝이는 물결
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
  ctx.lineWidth = 8;
  ctx.setLineDash([40, 35]);
  ctx.lineDashOffset = -game.time * 40;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 4. 미드 라인 고대 석재 도로 (y ≈ -x + sin(x)*95)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = left - 200; x <= right + 200; x += step) {
    const y = -x + Math.sin(x * 0.002) * 95;
    if (x === left - 200) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#525850';
  ctx.lineWidth = 170;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200, 170, 110, 0.28)';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
