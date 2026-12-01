export type WeaponId =
  // 5 Snipers
  | 'vanguard_sniper'
  | 'specter_dmr'
  | 'eclipse_rail'
  | 'solaris_longbow'
  | 'phantom_amr'
  // 4 Shotguns
  | 'scatter_shot'
  | 'hydra_auto_shot'
  | 'titan_double'
  | 'frostbite_sg'
  // 5 SMGs
  | 'pulse_smg'
  | 'viper_micro'
  | 'tempest_pdw'
  | 'inferno_smg'
  | 'zenith_burst'
  // 4 Rifles
  | 'rail_carbine'
  | 'valkyrie_ar'
  | 'ronin_rifle'
  | 'apex_laser'
  // 2 Explosive Launchers
  | 'nova_launcher'
  | 'typhoon_rpg'
  // Secret Admin Arsenal
  | 'prism_sniper'
  | 'hellfire_shotgun'
  | 'abyssal_rifle';

export type WeaponClass = 'Sniper' | 'Shotgun' | 'SMG' | 'Rifle' | 'Launcher' | 'Admin';

export type SkinId =
  | 'signature'
  | 'singularity_prism'
  | 'infernal_devil'
  | 'abyssal_tide'
  | 'cyber_prism'
  | 'gold_prestige'
  | 'crimson_tiger'
  | 'frostbite'
  | 'toxic_venom'
  | 'obsidian_carbon'
  | 'solar_flare'
  | 'celestial_void'
  | 'emerald_circuit'
  | 'crimson_eclipse'
  | 'plasma_aurora'
  | 'royal_diamond';

export interface SkinSpec {
  id: SkinId;
  name: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  pattern:
    | 'shards'
    | 'stripes'
    | 'hex'
    | 'carbon'
    | 'waves'
    | 'hazard'
    | 'singularity'
    | 'devil'
    | 'water';
  metalness: number;
  roughness: number;
  iridescent?: boolean;
  challengeReward?: boolean;
  adminExclusive?: boolean;
}

export const SKINS: Record<SkinId, SkinSpec> = {
  signature: {
    id: 'signature',
    name: 'Signature Factory',
    primaryHex: '#1e293b',
    secondaryHex: '#0f172a',
    accentHex: '#38bdf8',
    pattern: 'carbon',
    metalness: 0.78,
    roughness: 0.28,
  },
  singularity_prism: {
    id: 'singularity_prism',
    name: 'Singularity Prism',
    primaryHex: '#1e1b4b',
    secondaryHex: '#09090f',
    accentHex: '#22d3ee',
    pattern: 'singularity',
    metalness: 0.92,
    roughness: 0.85,
    iridescent: true,
    adminExclusive: true,
  },
  infernal_devil: {
    id: 'infernal_devil',
    name: 'Infernal Devil',
    primaryHex: '#450a0a',
    secondaryHex: '#09090b',
    accentHex: '#ef4444',
    pattern: 'devil',
    metalness: 0.9,
    roughness: 0.85,
    iridescent: true,
    adminExclusive: true,
  },
  abyssal_tide: {
    id: 'abyssal_tide',
    name: 'Abyssal Tide',
    primaryHex: '#0c4a6e',
    secondaryHex: '#020617',
    accentHex: '#22d3ee',
    pattern: 'water',
    metalness: 0.88,
    roughness: 0.82,
    iridescent: true,
    adminExclusive: true,
  },
  cyber_prism: {
    id: 'cyber_prism',
    name: 'Cyber Prism',
    primaryHex: '#581c87',
    secondaryHex: '#0e7490',
    accentHex: '#f0abfc',
    pattern: 'shards',
    metalness: 0.85,
    roughness: 0.16,
    iridescent: true,
  },
  gold_prestige: {
    id: 'gold_prestige',
    name: '24K Prestige Gold',
    primaryHex: '#eab308',
    secondaryHex: '#422006',
    accentHex: '#fef08a',
    pattern: 'waves',
    metalness: 0.96,
    roughness: 0.14,
  },
  crimson_tiger: {
    id: 'crimson_tiger',
    name: 'Crimson Tiger',
    primaryHex: '#dc2626',
    secondaryHex: '#18181b',
    accentHex: '#fb923c',
    pattern: 'stripes',
    metalness: 0.55,
    roughness: 0.34,
  },
  frostbite: {
    id: 'frostbite',
    name: 'Glacier Frostbite',
    primaryHex: '#0284c7',
    secondaryHex: '#e0f2fe',
    accentHex: '#67e8f9',
    pattern: 'shards',
    metalness: 0.7,
    roughness: 0.18,
    iridescent: true,
  },
  toxic_venom: {
    id: 'toxic_venom',
    name: 'Toxic Venom',
    primaryHex: '#16a34a',
    secondaryHex: '#052e16',
    accentHex: '#bef264',
    pattern: 'hazard',
    metalness: 0.62,
    roughness: 0.28,
  },
  obsidian_carbon: {
    id: 'obsidian_carbon',
    name: 'Obsidian Carbon',
    primaryHex: '#18181b',
    secondaryHex: '#09090b',
    accentHex: '#f43f5e',
    pattern: 'hex',
    metalness: 0.82,
    roughness: 0.24,
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    primaryHex: '#ea580c',
    secondaryHex: '#451a03',
    accentHex: '#fde047',
    pattern: 'waves',
    metalness: 0.88,
    roughness: 0.16,
    iridescent: true,
    challengeReward: true,
  },
  celestial_void: {
    id: 'celestial_void',
    name: 'Celestial Void',
    primaryHex: '#312e81',
    secondaryHex: '#09061a',
    accentHex: '#e879f9',
    pattern: 'shards',
    metalness: 0.86,
    roughness: 0.14,
    iridescent: true,
    challengeReward: true,
  },
  emerald_circuit: {
    id: 'emerald_circuit',
    name: 'Emerald Circuit',
    primaryHex: '#065f46',
    secondaryHex: '#022c22',
    accentHex: '#34d399',
    pattern: 'hex',
    metalness: 0.84,
    roughness: 0.2,
    challengeReward: true,
  },
  crimson_eclipse: {
    id: 'crimson_eclipse',
    name: 'Crimson Eclipse',
    primaryHex: '#991b1b',
    secondaryHex: '#09090b',
    accentHex: '#fbbf24',
    pattern: 'stripes',
    metalness: 0.82,
    roughness: 0.22,
    challengeReward: true,
  },
  plasma_aurora: {
    id: 'plasma_aurora',
    name: 'Plasma Aurora',
    primaryHex: '#0d9488',
    secondaryHex: '#1e1b4b',
    accentHex: '#5eead4',
    pattern: 'waves',
    metalness: 0.8,
    roughness: 0.15,
    iridescent: true,
    challengeReward: true,
  },
  royal_diamond: {
    id: 'royal_diamond',
    name: 'Royal Diamond',
    primaryHex: '#1d4ed8',
    secondaryHex: '#eff6ff',
    accentHex: '#93c5fd',
    pattern: 'shards',
    metalness: 0.94,
    roughness: 0.12,
    iridescent: true,
    challengeReward: true,
  },
};

export const SKIN_ORDER: SkinId[] = [
  'signature',
  'singularity_prism',
  'infernal_devil',
  'abyssal_tide',
  'cyber_prism',
  'gold_prestige',
  'crimson_tiger',
  'frostbite',
  'toxic_venom',
  'obsidian_carbon',
  'solar_flare',
  'celestial_void',
  'emerald_circuit',
  'crimson_eclipse',
  'plasma_aurora',
  'royal_diamond',
];

export const CHALLENGE_REWARD_SKINS: SkinId[] = [
  'solar_flare',
  'celestial_void',
  'emerald_circuit',
  'crimson_eclipse',
  'plasma_aurora',
  'royal_diamond',
];

export type CharacterSkinId =
  | 'vanguard_cobalt'
  | 'ghost_recon'
  | 'solar_phoenix'
  | 'arctic_valkyrie'
  | 'emerald_viper'
  | 'hyperprism_ascendant';

export interface CharacterSkinSpec {
  id: CharacterSkinId;
  name: string;
  title: string;
  armorHex: string;
  undersuitHex: string;
  clothHex: string;
  metalHex: string;
  accentHex: string;
  skinToneHex: string;
  hairHex: string;
  iridescent?: boolean;
  starter?: boolean;
  unlockHint: string;
}

export const CHARACTER_SKINS: Record<CharacterSkinId, CharacterSkinSpec> = {
  vanguard_cobalt: {
    id: 'vanguard_cobalt',
    name: 'Vanguard Cobalt',
    title: 'Strike Specialist',
    armorHex: '#25395c',
    undersuitHex: '#0f172a',
    clothHex: '#1e293b',
    metalHex: '#cbd5e1',
    accentHex: '#38bdf8',
    skinToneHex: '#d9a482',
    hairHex: '#1e1b18',
    starter: true,
    unlockHint: 'Starter Operator Skin',
  },
  ghost_recon: {
    id: 'ghost_recon',
    name: 'Spectre Stealth',
    title: 'Night Infiltrator',
    armorHex: '#18181b',
    undersuitHex: '#09090b',
    clothHex: '#27272a',
    metalHex: '#71717a',
    accentHex: '#f43f5e',
    skinToneHex: '#b98360',
    hairHex: '#09090b',
    starter: true,
    unlockHint: 'Starter Operator Skin',
  },
  solar_phoenix: {
    id: 'solar_phoenix',
    name: 'Solar Phoenix',
    title: 'Apex Pyromancer',
    armorHex: '#7f1d1d',
    undersuitHex: '#1c1917',
    clothHex: '#9a3412',
    metalHex: '#fbbf24',
    accentHex: '#fb923c',
    skinToneHex: '#c68b67',
    hairHex: '#451a03',
    unlockHint: 'Complete 1 Daily Challenge or 12 Eliminations',
  },
  arctic_valkyrie: {
    id: 'arctic_valkyrie',
    name: 'Arctic Valkyrie',
    title: 'Glacier Recon',
    armorHex: '#e2e8f0',
    undersuitHex: '#1e293b',
    clothHex: '#0284c7',
    metalHex: '#94a3b8',
    accentHex: '#22d3ee',
    skinToneHex: '#e6b89c',
    hairHex: '#e0f2fe',
    unlockHint: 'Land 5 Total Headshots',
  },
  emerald_viper: {
    id: 'emerald_viper',
    name: 'Emerald Viper',
    title: 'Bio-Strike Operative',
    armorHex: '#064e3b',
    undersuitHex: '#052e16',
    clothHex: '#065f46',
    metalHex: '#a7f3d0',
    accentHex: '#a3e635',
    skinToneHex: '#8d5b42',
    hairHex: '#111827',
    unlockHint: 'Complete 2 Daily Challenges',
  },
  hyperprism_ascendant: {
    id: 'hyperprism_ascendant',
    name: 'Hyperprism Ascendant',
    title: 'Cosmic Paragon',
    armorHex: '#3b0764',
    undersuitHex: '#0f0720',
    clothHex: '#581c87',
    metalHex: '#f0abfc',
    accentHex: '#e879f9',
    skinToneHex: '#d49a76',
    hairHex: '#f5d0fe',
    iridescent: true,
    unlockHint: 'Win 1 Match, Complete 3 Challenges, or Unlock Admin',
  },
};

export const CHARACTER_SKIN_ORDER: CharacterSkinId[] = [
  'vanguard_cobalt',
  'ghost_recon',
  'solar_phoenix',
  'arctic_valkyrie',
  'emerald_viper',
  'hyperprism_ascendant',
];

export type PowerUpType =
  | 'overdrive'
  | 'precision'
  | 'aegis'
  | 'blink'
  | 'shockwave'
  | 'stim';

export type MatchMode = 'zone_control' | 'arena_brawl';

export type GamePhase = 'menu' | 'loadout' | 'lobby' | 'playing' | 'paused' | 'ended';

export type LoadoutMode = 'custom' | 'all';

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  shortName: string;
  weaponClass: WeaponClass;
  category: string;
  signatureSkinName: string;
  skinPalette: {
    primary: string;
    secondary: string;
    accent: string;
    pattern: 'shards' | 'stripes' | 'hex' | 'carbon' | 'waves' | 'hazard';
  };
  fireMode: 'auto' | 'semi' | 'projectile';
  fireRate: number; // rounds per second
  damage: number;
  headshotMult: number;
  magSize: number;
  reloadTime: number; // seconds
  spreadHip: number; // radians
  spreadAds: number; // radians
  pellets: number;
  range: number;
  adsFov: number;
  recoilPitch: number;
  recoilYaw: number;
  tracerColor: string;
  accentHex: string;
  projectileSpeed?: number;
  splashRadius?: number;
  selfImpulse?: number;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  // ================= 5 SNIPERS =================
  vanguard_sniper: {
    id: 'vanguard_sniper',
    slot: 1,
    name: 'Vanguard Bolt-50',
    shortName: 'Vanguard-50',
    weaponClass: 'Sniper',
    category: 'Bolt-Action Sniper',
    signatureSkinName: 'Arctic Striker',
    skinPalette: { primary: '#334155', secondary: '#e2e8f0', accent: '#38bdf8', pattern: 'shards' },
    fireMode: 'semi',
    fireRate: 0.95,
    damage: 85,
    headshotMult: 2.0,
    magSize: 5,
    reloadTime: 1.6,
    spreadHip: 0.028,
    spreadAds: 0.0002,
    pellets: 1,
    range: 180,
    adsFov: 34,
    recoilPitch: 0.052,
    recoilYaw: 0.006,
    tracerColor: '#38bdf8',
    accentHex: '#0ea5e9',
  },
  specter_dmr: {
    id: 'specter_dmr',
    slot: 2,
    name: 'Specter Semi-DMR',
    shortName: 'Specter DMR',
    weaponClass: 'Sniper',
    category: 'Marksman Sniper',
    signatureSkinName: 'Nightshade Crimson',
    skinPalette: { primary: '#18181b', secondary: '#7f1d1d', accent: '#f43f5e', pattern: 'hex' },
    fireMode: 'semi',
    fireRate: 2.3,
    damage: 54,
    headshotMult: 1.85,
    magSize: 8,
    reloadTime: 1.45,
    spreadHip: 0.018,
    spreadAds: 0.0004,
    pellets: 1,
    range: 165,
    adsFov: 40,
    recoilPitch: 0.036,
    recoilYaw: 0.005,
    tracerColor: '#fb7185',
    accentHex: '#f43f5e',
  },
  eclipse_rail: {
    id: 'eclipse_rail',
    slot: 3,
    name: 'Eclipse Gauss Sniper',
    shortName: 'Eclipse Gauss',
    weaponClass: 'Sniper',
    category: 'Gauss Rail Sniper',
    signatureSkinName: 'Violet Nebula',
    skinPalette: { primary: '#4c1d95', secondary: '#0f172a', accent: '#c084fc', pattern: 'waves' },
    fireMode: 'semi',
    fireRate: 0.85,
    damage: 94,
    headshotMult: 2.1,
    magSize: 4,
    reloadTime: 1.7,
    spreadHip: 0.025,
    spreadAds: 0.0001,
    pellets: 1,
    range: 200,
    adsFov: 30,
    recoilPitch: 0.058,
    recoilYaw: 0.005,
    tracerColor: '#c084fc',
    accentHex: '#a855f7',
  },
  solaris_longbow: {
    id: 'solaris_longbow',
    slot: 4,
    name: 'Solaris Lance-X',
    shortName: 'Solaris Lance',
    weaponClass: 'Sniper',
    category: 'Solar Precision Sniper',
    signatureSkinName: 'Sunburst Ivory',
    skinPalette: { primary: '#fef3c7', secondary: '#b45309', accent: '#fbbf24', pattern: 'shards' },
    fireMode: 'semi',
    fireRate: 1.2,
    damage: 76,
    headshotMult: 1.95,
    magSize: 6,
    reloadTime: 1.5,
    spreadHip: 0.022,
    spreadAds: 0.0002,
    pellets: 1,
    range: 185,
    adsFov: 32,
    recoilPitch: 0.046,
    recoilYaw: 0.004,
    tracerColor: '#fbbf24',
    accentHex: '#f59e0b',
  },
  phantom_amr: {
    id: 'phantom_amr',
    slot: 5,
    name: 'Phantom .50 AMR',
    shortName: 'Phantom AMR',
    weaponClass: 'Sniper',
    category: 'Anti-Materiel Sniper',
    signatureSkinName: 'Venom Hazard',
    skinPalette: { primary: '#14532d', secondary: '#09090b', accent: '#4ade80', pattern: 'hazard' },
    fireMode: 'semi',
    fireRate: 0.72,
    damage: 105,
    headshotMult: 2.2,
    magSize: 4,
    reloadTime: 1.85,
    spreadHip: 0.032,
    spreadAds: 0.0001,
    pellets: 1,
    range: 210,
    adsFov: 28,
    recoilPitch: 0.068,
    recoilYaw: 0.008,
    tracerColor: '#4ade80',
    accentHex: '#22c55e',
  },

  // ================= 4 SHOTGUNS =================
  scatter_shot: {
    id: 'scatter_shot',
    slot: 6,
    name: 'Kestrel Scattergun',
    shortName: 'Scattergun',
    weaponClass: 'Shotgun',
    category: 'Tactical Pump Shotgun',
    signatureSkinName: 'Crimson Forge',
    skinPalette: { primary: '#991b1b', secondary: '#1e293b', accent: '#f43f5e', pattern: 'stripes' },
    fireMode: 'semi',
    fireRate: 1.5,
    damage: 11,
    headshotMult: 1.45,
    magSize: 6,
    reloadTime: 1.4,
    spreadHip: 0.058,
    spreadAds: 0.036,
    pellets: 8,
    range: 42,
    adsFov: 65,
    recoilPitch: 0.044,
    recoilYaw: 0.012,
    tracerColor: '#f43f5e',
    accentHex: '#ef4444',
  },
  hydra_auto_shot: {
    id: 'hydra_auto_shot',
    slot: 7,
    name: 'Hydra Drum-12',
    shortName: 'Hydra-12',
    weaponClass: 'Shotgun',
    category: 'Full-Auto Shotgun',
    signatureSkinName: 'Bio-Acid Grid',
    skinPalette: { primary: '#166534', secondary: '#0f172a', accent: '#a3e635', pattern: 'hex' },
    fireMode: 'auto',
    fireRate: 3.1,
    damage: 7,
    headshotMult: 1.35,
    magSize: 12,
    reloadTime: 1.65,
    spreadHip: 0.072,
    spreadAds: 0.048,
    pellets: 6,
    range: 34,
    adsFov: 66,
    recoilPitch: 0.032,
    recoilYaw: 0.014,
    tracerColor: '#a3e635',
    accentHex: '#84cc16',
  },
  titan_double: {
    id: 'titan_double',
    slot: 8,
    name: 'Titan Twin-Barrel',
    shortName: 'Titan Twin',
    weaponClass: 'Shotgun',
    category: 'Double-Barrel Shotgun',
    signatureSkinName: 'Molten Copper',
    skinPalette: { primary: '#9a3412', secondary: '#27272a', accent: '#fb923c', pattern: 'carbon' },
    fireMode: 'semi',
    fireRate: 1.9,
    damage: 13,
    headshotMult: 1.5,
    magSize: 2,
    reloadTime: 1.15,
    spreadHip: 0.064,
    spreadAds: 0.04,
    pellets: 10,
    range: 38,
    adsFov: 64,
    recoilPitch: 0.062,
    recoilYaw: 0.016,
    tracerColor: '#fb923c',
    accentHex: '#f97316',
  },
  frostbite_sg: {
    id: 'frostbite_sg',
    slot: 9,
    name: 'Glacier Cryo-8',
    shortName: 'Glacier-8',
    weaponClass: 'Shotgun',
    category: 'Tight-Choke Shotgun',
    signatureSkinName: 'Cryo Shard',
    skinPalette: { primary: '#0369a1', secondary: '#e0f2fe', accent: '#22d3ee', pattern: 'shards' },
    fireMode: 'semi',
    fireRate: 1.4,
    damage: 12,
    headshotMult: 1.55,
    magSize: 8,
    reloadTime: 1.45,
    spreadHip: 0.042,
    spreadAds: 0.022,
    pellets: 7,
    range: 52,
    adsFov: 62,
    recoilPitch: 0.04,
    recoilYaw: 0.009,
    tracerColor: '#22d3ee',
    accentHex: '#06b6d4',
  },

  // ================= 5 SMGs =================
  pulse_smg: {
    id: 'pulse_smg',
    slot: 10,
    name: 'VX-9 Pulse SMG',
    shortName: 'Pulse SMG',
    weaponClass: 'SMG',
    category: 'Rapid Blaster',
    signatureSkinName: 'Volt Cobalt',
    skinPalette: { primary: '#0f172a', secondary: '#1e3a8a', accent: '#38bdf8', pattern: 'carbon' },
    fireMode: 'auto',
    fireRate: 12.2,
    damage: 14,
    headshotMult: 1.5,
    magSize: 32,
    reloadTime: 1.15,
    spreadHip: 0.022,
    spreadAds: 0.008,
    pellets: 1,
    range: 90,
    adsFov: 64,
    recoilPitch: 0.011,
    recoilYaw: 0.006,
    tracerColor: '#38bdf8',
    accentHex: '#06b6d4',
  },
  viper_micro: {
    id: 'viper_micro',
    slot: 11,
    name: 'Viper Micro-9',
    shortName: 'Viper-9',
    weaponClass: 'SMG',
    category: 'Ultra-RPM Micro SMG',
    signatureSkinName: 'Hornet Volt',
    skinPalette: { primary: '#ca8a04', secondary: '#18181b', accent: '#fde047', pattern: 'hazard' },
    fireMode: 'auto',
    fireRate: 15.5,
    damage: 11,
    headshotMult: 1.45,
    magSize: 36,
    reloadTime: 1.05,
    spreadHip: 0.028,
    spreadAds: 0.012,
    pellets: 1,
    range: 75,
    adsFov: 65,
    recoilPitch: 0.009,
    recoilYaw: 0.008,
    tracerColor: '#fde047',
    accentHex: '#eab308',
  },
  tempest_pdw: {
    id: 'tempest_pdw',
    slot: 12,
    name: 'Tempest Vector PDW',
    shortName: 'Tempest PDW',
    weaponClass: 'SMG',
    category: 'Stabilized PDW',
    signatureSkinName: 'Storm Digital',
    skinPalette: { primary: '#1d4ed8', secondary: '#0f172a', accent: '#60a5fa', pattern: 'hex' },
    fireMode: 'auto',
    fireRate: 11.0,
    damage: 16,
    headshotMult: 1.55,
    magSize: 28,
    reloadTime: 1.2,
    spreadHip: 0.016,
    spreadAds: 0.005,
    pellets: 1,
    range: 95,
    adsFov: 60,
    recoilPitch: 0.009,
    recoilYaw: 0.004,
    tracerColor: '#60a5fa',
    accentHex: '#3b82f6',
  },
  inferno_smg: {
    id: 'inferno_smg',
    slot: 13,
    name: 'Inferno Blaze-45',
    shortName: 'Inferno-45',
    weaponClass: 'SMG',
    category: 'Heavy Submachine Gun',
    signatureSkinName: 'Magma Core',
    skinPalette: { primary: '#7c2d12', secondary: '#09090b', accent: '#fb923c', pattern: 'waves' },
    fireMode: 'auto',
    fireRate: 9.6,
    damage: 18,
    headshotMult: 1.55,
    magSize: 26,
    reloadTime: 1.22,
    spreadHip: 0.02,
    spreadAds: 0.007,
    pellets: 1,
    range: 88,
    adsFov: 62,
    recoilPitch: 0.013,
    recoilYaw: 0.006,
    tracerColor: '#fb923c',
    accentHex: '#f97316',
  },
  zenith_burst: {
    id: 'zenith_burst',
    slot: 14,
    name: 'Zenith Pulse-X',
    shortName: 'Zenith-X',
    weaponClass: 'SMG',
    category: 'Luxury Tactical SMG',
    signatureSkinName: 'Pearl Rose-Gold',
    skinPalette: { primary: '#f1f5f9', secondary: '#9f1239', accent: '#fda4af', pattern: 'waves' },
    fireMode: 'auto',
    fireRate: 10.5,
    damage: 17,
    headshotMult: 1.6,
    magSize: 30,
    reloadTime: 1.1,
    spreadHip: 0.017,
    spreadAds: 0.006,
    pellets: 1,
    range: 92,
    adsFov: 62,
    recoilPitch: 0.01,
    recoilYaw: 0.005,
    tracerColor: '#fda4af',
    accentHex: '#ec4899',
  },

  // ================= 4 RIFLES =================
  rail_carbine: {
    id: 'rail_carbine',
    slot: 15,
    name: 'Aegis Rail Carbine',
    shortName: 'Rail Carbine',
    weaponClass: 'Rifle',
    category: 'Precision Rail Rifle',
    signatureSkinName: 'Sapphire Arc',
    skinPalette: { primary: '#1e3a8a', secondary: '#0f172a', accent: '#22d3ee', pattern: 'shards' },
    fireMode: 'semi',
    fireRate: 3.4,
    damage: 38,
    headshotMult: 1.7,
    magSize: 12,
    reloadTime: 1.35,
    spreadHip: 0.009,
    spreadAds: 0.0008,
    pellets: 1,
    range: 140,
    adsFov: 48,
    recoilPitch: 0.028,
    recoilYaw: 0.004,
    tracerColor: '#22d3ee',
    accentHex: '#3b82f6',
  },
  valkyrie_ar: {
    id: 'valkyrie_ar',
    slot: 16,
    name: 'Valkyrie Assault-7',
    shortName: 'Valkyrie-7',
    weaponClass: 'Rifle',
    category: 'Automatic Assault Rifle',
    signatureSkinName: 'Sandstorm Tiger',
    skinPalette: { primary: '#d97706', secondary: '#292524', accent: '#fde047', pattern: 'stripes' },
    fireMode: 'auto',
    fireRate: 7.8,
    damage: 22,
    headshotMult: 1.6,
    magSize: 24,
    reloadTime: 1.35,
    spreadHip: 0.015,
    spreadAds: 0.003,
    pellets: 1,
    range: 125,
    adsFov: 54,
    recoilPitch: 0.016,
    recoilYaw: 0.005,
    tracerColor: '#fde047',
    accentHex: '#f59e0b',
  },
  ronin_rifle: {
    id: 'ronin_rifle',
    slot: 17,
    name: 'Ronin Katana-Rifle',
    shortName: 'Ronin Rifle',
    weaponClass: 'Rifle',
    category: 'Heavy Strike Rifle',
    signatureSkinName: 'Sakura Ink',
    skinPalette: { primary: '#be123c', secondary: '#09090b', accent: '#f472b6', pattern: 'waves' },
    fireMode: 'auto',
    fireRate: 6.2,
    damage: 26,
    headshotMult: 1.7,
    magSize: 22,
    reloadTime: 1.4,
    spreadHip: 0.014,
    spreadAds: 0.0022,
    pellets: 1,
    range: 135,
    adsFov: 52,
    recoilPitch: 0.02,
    recoilYaw: 0.006,
    tracerColor: '#f472b6',
    accentHex: '#e11d48',
  },
  apex_laser: {
    id: 'apex_laser',
    slot: 18,
    name: 'Apex Beam Carbine',
    shortName: 'Apex Beam',
    weaponClass: 'Rifle',
    category: 'Laser Pulse Rifle',
    signatureSkinName: 'Ultraviolet Grid',
    skinPalette: { primary: '#6d28d9', secondary: '#111827', accent: '#e879f9', pattern: 'hex' },
    fireMode: 'auto',
    fireRate: 8.8,
    damage: 19,
    headshotMult: 1.65,
    magSize: 28,
    reloadTime: 1.25,
    spreadHip: 0.012,
    spreadAds: 0.0015,
    pellets: 1,
    range: 130,
    adsFov: 54,
    recoilPitch: 0.012,
    recoilYaw: 0.004,
    tracerColor: '#e879f9',
    accentHex: '#a855f7',
  },

  // ================= 2 EXPLOSIVE LAUNCHERS =================
  nova_launcher: {
    id: 'nova_launcher',
    slot: 19,
    name: 'Helios Nova Launcher',
    shortName: 'Nova Launcher',
    weaponClass: 'Launcher',
    category: 'Explosive Plasma Launcher',
    signatureSkinName: 'Solar Flare',
    skinPalette: { primary: '#ea580c', secondary: '#1e293b', accent: '#fbbf24', pattern: 'hazard' },
    fireMode: 'projectile',
    fireRate: 1.15,
    damage: 82,
    headshotMult: 1.1,
    magSize: 4,
    reloadTime: 1.65,
    spreadHip: 0.004,
    spreadAds: 0.001,
    pellets: 1,
    range: 110,
    adsFov: 62,
    recoilPitch: 0.048,
    recoilYaw: 0.008,
    tracerColor: '#fb923c',
    accentHex: '#f97316',
    projectileSpeed: 44,
    splashRadius: 6.8,
    selfImpulse: 36.0,
  },
  typhoon_rpg: {
    id: 'typhoon_rpg',
    slot: 20,
    name: 'Typhoon Twin-Pod',
    shortName: 'Typhoon RPG',
    weaponClass: 'Launcher',
    category: 'High-Velocity Rocket Pod',
    signatureSkinName: 'Emerald Stealth',
    skinPalette: { primary: '#065f46', secondary: '#18181b', accent: '#34d399', pattern: 'carbon' },
    fireMode: 'projectile',
    fireRate: 1.4,
    damage: 74,
    headshotMult: 1.1,
    magSize: 5,
    reloadTime: 1.75,
    spreadHip: 0.005,
    spreadAds: 0.001,
    pellets: 1,
    range: 125,
    adsFov: 60,
    recoilPitch: 0.044,
    recoilYaw: 0.007,
    tracerColor: '#34d399',
    accentHex: '#10b981',
    projectileSpeed: 54,
    splashRadius: 5.0,
    selfImpulse: 24.5,
  },

  // ================= SECRET ADMIN ONE-SHOT SNIPER =================
  prism_sniper: {
    id: 'prism_sniper',
    slot: 21,
    name: 'Hyperprism X1 Sniper',
    shortName: 'Prism Sniper',
    weaponClass: 'Admin',
    category: 'Admin One-Shot Sniper',
    signatureSkinName: 'Chromatic Hyperprism',
    skinPalette: { primary: '#6b21a8', secondary: '#0e7490', accent: '#f0abfc', pattern: 'shards' },
    fireMode: 'semi',
    fireRate: 1.05,
    damage: 250,
    headshotMult: 2.0,
    magSize: 5,
    reloadTime: 1.45,
    spreadHip: 0.008,
    spreadAds: 0.0001,
    pellets: 1,
    range: 220,
    adsFov: 30,
    recoilPitch: 0.055,
    recoilYaw: 0.005,
    tracerColor: '#e879f9',
    accentHex: '#d946ef',
  },
  hellfire_shotgun: {
    id: 'hellfire_shotgun',
    slot: 22,
    name: 'Hellfire Reaper X',
    shortName: 'Hellfire SG',
    weaponClass: 'Admin',
    category: 'Admin One-Shot Shotgun',
    signatureSkinName: 'Infernal Devil',
    skinPalette: { primary: '#7f1d1d', secondary: '#09090b', accent: '#ef4444', pattern: 'shards' },
    fireMode: 'auto',
    fireRate: 2.6,
    damage: 65,
    headshotMult: 2.5,
    magSize: 10,
    reloadTime: 1.15,
    spreadHip: 0.018,
    spreadAds: 0.0002,
    pellets: 8,
    range: 240,
    adsFov: 32,
    recoilPitch: 0.036,
    recoilYaw: 0.004,
    tracerColor: '#ef4444',
    accentHex: '#dc2626',
  },
  abyssal_rifle: {
    id: 'abyssal_rifle',
    slot: 23,
    name: 'Leviathan Abyss X',
    shortName: 'Abyss X',
    weaponClass: 'Admin',
    category: 'Admin Hydro Rifle',
    signatureSkinName: 'Abyssal Tide',
    skinPalette: { primary: '#0c4a6e', secondary: '#020617', accent: '#22d3ee', pattern: 'waves' },
    fireMode: 'auto',
    fireRate: 9.2,
    damage: 36,
    headshotMult: 1.55,
    magSize: 44,
    reloadTime: 1.25,
    spreadHip: 0.011,
    spreadAds: 0.0012,
    pellets: 1,
    range: 205,
    adsFov: 50,
    recoilPitch: 0.011,
    recoilYaw: 0.003,
    tracerColor: '#06b6d4',
    accentHex: '#22d3ee',
  },
};

export const WEAPON_ORDER: WeaponId[] = [
  // 5 Snipers
  'vanguard_sniper',
  'specter_dmr',
  'eclipse_rail',
  'solaris_longbow',
  'phantom_amr',
  // 4 Shotguns
  'scatter_shot',
  'hydra_auto_shot',
  'titan_double',
  'frostbite_sg',
  // 5 SMGs
  'pulse_smg',
  'viper_micro',
  'tempest_pdw',
  'inferno_smg',
  'zenith_burst',
  // 4 Rifles
  'rail_carbine',
  'valkyrie_ar',
  'ronin_rifle',
  'apex_laser',
  // 2 Launchers
  'nova_launcher',
  'typhoon_rpg',
];

export const ALL_WEAPONS_ORDER: WeaponId[] = [
  ...WEAPON_ORDER,
  'prism_sniper',
  'hellfire_shotgun',
  'abyssal_rifle',
];

export interface PowerUpSpec {
  type: PowerUpType;
  name: string;
  shortDesc: string;
  description: string;
  duration: number;
  cooldown: number;
  color: string;
}

export const POWERUP_ORDER: PowerUpType[] = [
  'overdrive',
  'precision',
  'aegis',
  'blink',
  'shockwave',
  'stim',
];

export const POWERUPS: Record<PowerUpType, PowerUpSpec> = {
  overdrive: {
    type: 'overdrive',
    name: 'Overdrive',
    shortDesc: '+35% Spd · +22% ROF',
    description: '+35% Speed & +22% Fire Rate',
    duration: 10,
    cooldown: 14,
    color: '#f59e0b',
  },
  precision: {
    type: 'precision',
    name: 'Deadeye',
    shortDesc: '0 Spread · +25% DMG',
    description: 'Zero Spread, +25% DMG & +35% Reload',
    duration: 10,
    cooldown: 14,
    color: '#06b6d4',
  },
  aegis: {
    type: 'aegis',
    name: 'Aegis Shield',
    shortDesc: '+75 Shield · -20% DMG',
    description: '+75 Energy Shield & 20% Armor',
    duration: 12,
    cooldown: 15,
    color: '#10b981',
  },
  blink: {
    type: 'blink',
    name: 'Blink Surge',
    shortDesc: 'Dash · Refill Jumps',
    description: 'Forward Dash, Refill Air-Jumps & +25% Spd',
    duration: 4.5,
    cooldown: 8,
    color: '#a855f7',
  },
  shockwave: {
    type: 'shockwave',
    name: 'Nova Pulse',
    shortDesc: '10m Blast · Refill Mag',
    description: '10m Knockback Blast, Instant Mag & +20% DMG',
    duration: 7,
    cooldown: 13,
    color: '#ef4444',
  },
  stim: {
    type: 'stim',
    name: 'Nano Stim',
    shortDesc: '+45 HP · Regen · Reload',
    description: 'Instant +45 HP, 8/s Regen & +45% Reload',
    duration: 9,
    cooldown: 14,
    color: '#ec4899',
  },
};

export type MapId =
  | 'neon_nexus'
  | 'solar_spire'
  | 'glacier_outpost'
  | 'crimson_foundry'
  | 'emerald_vault'
  | 'obsidian_citadel'
  | 'skyline_helipad'
  | 'circuit_grid'
  | 'canyon_reactor'
  | 'zenith_temple'
  | 'toxic_refinery';

export type MapLayoutId = 'citadel' | 'ziggurat' | 'canyon' | 'quad_forge' | 'skydeck';

export interface MapSpec {
  id: MapId;
  name: string;
  subtitle: string;
  layout: MapLayoutId;
  layoutLabel: string;
  skyHex: string;
  floorHex: string;
  accentHex: string;
  secondaryHex: string;
}

export const MAPS: Record<MapId, MapSpec> = {
  neon_nexus: {
    id: 'neon_nexus',
    name: 'Neon Nexus',
    subtitle: 'Stepped cyber-stadium citadel with wall-run flanks',
    layout: 'citadel',
    layoutLabel: 'Twin Bastion',
    skyHex: '#0b1220',
    floorHex: '#161f30',
    accentHex: '#22d3ee',
    secondaryHex: '#f97316',
  },
  solar_spire: {
    id: 'solar_spire',
    name: 'Solar Spire',
    subtitle: 'Sunlit sandstone ziggurat & golden collector towers',
    layout: 'ziggurat',
    layoutLabel: '3-Tier Ziggurat',
    skyHex: '#2b1b12',
    floorHex: '#6b4c35',
    accentHex: '#fbbf24',
    secondaryHex: '#f59e0b',
  },
  glacier_outpost: {
    id: 'glacier_outpost',
    name: 'Glacier Outpost',
    subtitle: 'Arctic cryo-research ridges with crystalline ice spires',
    layout: 'canyon',
    layoutLabel: 'Split Trench',
    skyHex: '#0d2238',
    floorHex: '#cbd5e1',
    accentHex: '#38bdf8',
    secondaryHex: '#a5f3fc',
  },
  crimson_foundry: {
    id: 'crimson_foundry',
    name: 'Crimson Foundry',
    subtitle: 'Heavy volcanic forge ringed by glowing magma vents',
    layout: 'quad_forge',
    layoutLabel: 'Quad Bastion',
    skyHex: '#1a0b0d',
    floorHex: '#272226',
    accentHex: '#ef4444',
    secondaryHex: '#fb923c',
  },
  emerald_vault: {
    id: 'emerald_vault',
    name: 'Emerald Vault',
    subtitle: 'Bioluminescent jade sanctum & overgrown monoliths',
    layout: 'canyon',
    layoutLabel: 'Split Trench',
    skyHex: '#071c17',
    floorHex: '#1f362d',
    accentHex: '#34d399',
    secondaryHex: '#a3e635',
  },
  obsidian_citadel: {
    id: 'obsidian_citadel',
    name: 'Obsidian Citadel',
    subtitle: 'Night-ops volcanic glass keep with plasma pylons',
    layout: 'citadel',
    layoutLabel: 'Twin Bastion',
    skyHex: '#0b0817',
    floorHex: '#151226',
    accentHex: '#c084fc',
    secondaryHex: '#f43f5e',
  },
  skyline_helipad: {
    id: 'skyline_helipad',
    name: 'Skyline Helipad',
    subtitle: 'High-altitude skyscraper rooftop deck at dusk',
    layout: 'skydeck',
    layoutLabel: 'Helipad Deck',
    skyHex: '#161e2e',
    floorHex: '#293242',
    accentHex: '#60a5fa',
    secondaryHex: '#facc15',
  },
  circuit_grid: {
    id: 'circuit_grid',
    name: 'Circuit Grid',
    subtitle: 'Hyper-digital telemetry core & luminous server pillars',
    layout: 'skydeck',
    layoutLabel: 'Telemetry Deck',
    skyHex: '#040b17',
    floorHex: '#091526',
    accentHex: '#00f5d4',
    secondaryHex: '#3b82f6',
  },
  canyon_reactor: {
    id: 'canyon_reactor',
    name: 'Canyon Reactor',
    subtitle: 'Red-rock desert bunker with cobalt fusion conduits',
    layout: 'ziggurat',
    layoutLabel: '3-Tier Ziggurat',
    skyHex: '#3b1d14',
    floorHex: '#7c3f2c',
    accentHex: '#38bdf8',
    secondaryHex: '#fb7185',
  },
  zenith_temple: {
    id: 'zenith_temple',
    name: 'Zenith Temple',
    subtitle: 'Ivory marble & vermilion sky-pagoda stepped shrine',
    layout: 'ziggurat',
    layoutLabel: '3-Tier Ziggurat',
    skyHex: '#231728',
    floorHex: '#d6d3d1',
    accentHex: '#f43f5e',
    secondaryHex: '#fbbf24',
  },
  toxic_refinery: {
    id: 'toxic_refinery',
    name: 'Toxic Refinery',
    subtitle: 'Bio-hazard chemical plant with acid containment vats',
    layout: 'quad_forge',
    layoutLabel: 'Quad Bastion',
    skyHex: '#0b1812',
    floorHex: '#222b26',
    accentHex: '#a3e635',
    secondaryHex: '#facc15',
  },
};

export const MAP_ORDER: MapId[] = [
  'neon_nexus',
  'solar_spire',
  'glacier_outpost',
  'crimson_foundry',
  'emerald_vault',
  'obsidian_citadel',
  'skyline_helipad',
  'circuit_grid',
  'canyon_reactor',
  'zenith_temple',
  'toxic_refinery',
];

export type CrosshairShape = 'cross' | 'dot' | 'circle' | 't_cross' | 'chevron';

export type BotDifficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyProfile {
  id: BotDifficulty;
  label: string;
  shortDesc: string;
  color: string;
  skillMult: number;
  maxHealth: number;
  startShield: number;
  sightRange: number;
  turnSpeed: number;
  leadFactor: number;
  fireCooldownMult: number;
  speedMult: number;
  evasionMult: number;
  hitChanceMult: number;
  damageMult: number;
  headshotChanceMult: number;
  aegisTriggerHp: number;
}

export const DIFFICULTY_ORDER: BotDifficulty[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_PROFILES: Record<BotDifficulty, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    shortDesc: 'Relaxed bots · slower aim & lighter damage',
    color: '#34d399',
    skillMult: 0.68,
    maxHealth: 90,
    startShield: 0,
    sightRange: 26,
    turnSpeed: 5.2,
    leadFactor: 0.25,
    fireCooldownMult: 1.55,
    speedMult: 0.85,
    evasionMult: 0.35,
    hitChanceMult: 0.62,
    damageMult: 0.65,
    headshotChanceMult: 0.25,
    aegisTriggerHp: 0,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortDesc: 'Balanced bots · standard arena pace',
    color: '#38bdf8',
    skillMult: 0.88,
    maxHealth: 105,
    startShield: 10,
    sightRange: 44,
    turnSpeed: 8.5,
    leadFactor: 0.65,
    fireCooldownMult: 1.22,
    speedMult: 0.96,
    evasionMult: 0.7,
    hitChanceMult: 0.84,
    damageMult: 0.85,
    headshotChanceMult: 0.6,
    aegisTriggerHp: 35,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    shortDesc: 'Ruthless bots · fast snaps, evasion & heavy fire',
    color: '#f43f5e',
    skillMult: 1.0,
    maxHealth: 120,
    startShield: 25,
    sightRange: 66,
    turnSpeed: 13.0,
    leadFactor: 1.0,
    fireCooldownMult: 0.95,
    speedMult: 1.08,
    evasionMult: 1.15,
    hitChanceMult: 1.05,
    damageMult: 1.05,
    headshotChanceMult: 1.15,
    aegisTriggerHp: 60,
  },
};

export interface MatchSettings {
  username: string;
  mode: MatchMode;
  difficulty: BotDifficulty;
  mapId: MapId;
  durationSeconds: number;
  totalSlots: number;
  loadoutMode: LoadoutMode;
  primaryWeapon: WeaponId;
  secondaryWeapon: WeaponId;
  selectedPowerUp: PowerUpType;
  weaponSkins: Partial<Record<WeaponId, SkinId>>;
  characterSkin: CharacterSkinId;
  sensitivity: number;
  fov: number;
  aimAssist: boolean;
  adminUnlocked: boolean;
  adminAimbot: boolean;
  muted: boolean;
  crosshairShape: CrosshairShape;
  crosshairColor: string;
  crosshairSize: number;
}

export type LobbySlotStatus = 'human' | 'waiting' | 'bot';

export interface LobbySlot {
  slotIndex: number;
  status: LobbySlotStatus;
  id: string;
  name: string;
  color: string;
  weapon: WeaponId;
  ready: boolean;
}

export interface MapVoteOption {
  mapId: MapId;
  votes: number;
  voterNames: string[];
}

export interface RemotePeerLaunchInfo {
  id: string;
  name: string;
  weapon: WeaponId;
  characterSkin: CharacterSkinId;
  color: string;
  isHost: boolean;
}

export interface PublicRoomSummary {
  roomCode: string;
  hostName: string;
  mode: MatchMode;
  difficulty?: BotDifficulty;
  mapId: MapId;
  playerCount: number;
  totalSlots: number;
  phase: string;
  waitRemaining: number;
}

export interface LobbyState {
  lobbyCode: string;
  phase: 'waiting' | 'filling' | 'ready';
  waitSecondsRemaining: number;
  totalWaitSeconds: number;
  slots: LobbySlot[];
  humanCount: number;
  botCount: number;
  mapVotes: MapVoteOption[];
  playerVotedMap: MapId | null;
  winningMap: MapId;
  difficulty?: BotDifficulty;
  isHost?: boolean;
  onlineConnected?: boolean;
  roomError?: string | null;
}

export interface CombatantStats {
  id: string;
  name: string;
  isPlayer: boolean;
  color: string;
  kills: number;
  deaths: number;
  score: number;
  damageDealt: number;
  alive: boolean;
}

export interface KillFeedItem {
  id: number;
  killerName: string;
  killerIsPlayer: boolean;
  victimName: string;
  victimIsPlayer: boolean;
  weaponId?: WeaponId;
  weaponName: string;
  headshot: boolean;
  timestamp: number;
}

export interface DamageMarker {
  id: number;
  x: number;
  y: number;
  amount: number;
  headshot: boolean;
  shielded: boolean;
  age: number;
}

export interface EnemyIndicator {
  id: string;
  name: string;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  shield: number;
  distance: number;
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  pointerLocked: boolean;
  timeRemaining: number;
  totalDuration: number;
  mode: MatchMode;
  mapId: MapId;
  mapName: string;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  respawnTimer: number;
  killerName: string | null;
  killerWeapon: string | null;
  currentWeapon: WeaponId;
  availableWeapons: WeaponId[];
  ammo: Record<WeaponId, number>;
  reloading: boolean;
  reloadProgress: number;
  isSprinting: boolean;
  isSliding: boolean;
  isWallRunning: boolean;
  wallRunSide: 'left' | 'right' | null;
  airJumpsLeft: number;
  maxAirJumps: number;
  isGrounded: boolean;
  isAds: boolean;
  speed: number;
  crosshairSpread: number;
  hitmarkerType: 'none' | 'body' | 'shield' | 'head' | 'kill';
  hitmarkerAge: number;
  hitmarkerSeq: number;
  damageFlash: number;
  damageAngle: number | null;
  activePowerUps: Array<{
    type: PowerUpType;
    name: string;
    remaining: number;
    duration: number;
    color: string;
  }>;
  equippedPowerUp: {
    type: PowerUpType;
    name: string;
    description: string;
    color: string;
    activeRemaining: number;
    activeDuration: number;
    cooldownRemaining: number;
    cooldownDuration: number;
  };
  zoneStatus: {
    active: boolean;
    label: string;
    holderName: string | null;
    holderIsPlayer: boolean;
    contested: boolean;
    playerInside: boolean;
    rotateTimer: number;
  };
  streakCount: number;
  streakBanner: string | null;
  elimBanner: { victim: string; points: number; headshot: boolean } | null;
  objectiveBanner: string | null;
  leaderboard: CombatantStats[];
  killFeed: KillFeedItem[];
  damageMarkers: DamageMarker[];
  enemyIndicators: EnemyIndicator[];
  shotsFired: number;
  shotsHit: number;
  bestStreak: number;
  adminAimbotActive: boolean;
  aimbotTarget: string | null;
  challengeBanner: string | null;
}

export type ChallengeMetric =
  | 'headshots'
  | 'kills'
  | 'damage'
  | 'sniperKills'
  | 'shotgunKills'
  | 'autoKills'
  | 'movementKills'
  | 'bestStreak'
  | 'zoneSeconds'
  | 'wins'
  | 'matches';

export interface DailyChallengeEntry {
  id: string;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  progress: number;
  completed: boolean;
  rewardSkinId: SkinId;
}

export interface CareerChallengeStats {
  totalKills: number;
  totalHeadshots: number;
  totalDamage: number;
  totalWins: number;
  matchesPlayed: number;
  challengesCompleted: number;
}

export interface DailyChallengeState {
  dateKey: string;
  challenges: DailyChallengeEntry[];
  unlockedSkins: SkinId[];
  unlockedCharacterSkins: CharacterSkinId[];
  careerStats: CareerChallengeStats;
}
