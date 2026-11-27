export interface ChatMessage {
  id: string;
  sender: 'prana' | 'user';
  text: string;
  visualState?: 'safe' | 'warning' | 'hazard';
  safeWindow?: string;
  suggestedActions?: string[];
  timestamp: string;
}

export interface Particle3D {
  x: number;
  y: number;
  z: number;
  radius: number;
  baseColor: string;
  angleX: number;
  angleY: number;
  speed: number;
  orbitRadius: number;
}

export const BCP47_MAP: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
};

export const PRANA_ELDER_QUICK_PROMPTS = [
  {
    icon: '🛡️',
    title: 'What is AtmoShieldAI?',
    prompt: 'What is AtmoShieldAI and how does diurnal temperature inversion protection work?',
  },
  {
    icon: '👴',
    title: 'Morning Walk Safety',
    prompt: 'When is it safe for an elder with heart or lung sensitivity to go for an outdoor walk today?',
  },
  {
    icon: '🌬️',
    title: 'Smog Lid Opening',
    prompt: 'At what time will the thermal inversion lid open and disperse the ground smog today?',
  },
  {
    icon: '📦',
    title: 'Clean Room Protocol',
    prompt: 'How do I set up a low-cost Corsi-Rosenthal clean room in my bedroom with 5 air changes?',
  },
  {
    icon: '🚨',
    title: 'Breathing Emergency',
    prompt: 'What are the immediate clinical red flags and emergency actions for acute breathlessness?',
  },
];

export const PRANA_GUIDED_STEPS = [
  {
    step: 1,
    tabId: 'chronometer',
    title: '1. Thermal Convective Valley',
    description: 'Learn why the afternoon (12:30 PM - 3:30 PM) offers 60% cleaner air than early morning.',
  },
  {
    step: 2,
    tabId: 'family-radar',
    title: '2. Family Respiratory Vulnerability',
    description: 'See personalized ICRP 66 lung minute volume scaling for infants and elders.',
  },
  {
    step: 3,
    tabId: 'routine-shifter',
    title: '3. Routine Chrono-Optimization',
    description: 'Shift outdoor market visits or commutes to avoid peak nocturnal inversion trapping.',
  },
  {
    step: 4,
    tabId: 'iaq-studio',
    title: '4. DIY Corsi-Rosenthal Purifier',
    description: 'Build a 320 CFM MERV-13 air purifier for ₹3,400 with a 15-inch laminar shroud.',
  },
  {
    step: 5,
    tabId: 'impact-ledger',
    title: '5. Cryptographic Health Receipts',
    description: 'Inspect HMAC-SHA256 verified receipts proving avoided particulate mass and cigarettes.',
  },
];
