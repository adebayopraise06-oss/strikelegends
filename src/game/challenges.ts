import {
  ALL_WEAPONS_ORDER,
  CHARACTER_SKINS,
  CHALLENGE_REWARD_SKINS,
  CareerChallengeStats,
  ChallengeMetric,
  CharacterSkinId,
  DailyChallengeEntry,
  DailyChallengeState,
  MAPS,
  MatchSettings,
  POWERUPS,
  SKINS,
  SkinId,
  WEAPONS,
  WeaponId,
} from './types';

const STORAGE_KEY = 'strikeline_daily_challenges_v1';
const SETTINGS_STORAGE_KEY = 'strikeline_profile_settings_v1';
export const DEFAULT_USERNAME = 'STRIKER';

export function sanitizeUsername(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, 16);
}

export function resolveOperatorName(raw: string | undefined | null): string {
  const cleaned = sanitizeUsername(raw).trim();
  return cleaned.length > 0 ? cleaned : DEFAULT_USERNAME;
}

interface ChallengeTemplate {
  id: string;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  mode: 'sum' | 'max';
}

const CHALLENGE_POOL: ChallengeTemplate[] = [
  {
    id: 'headshots_5',
    title: 'Precision Marksman',
    description: 'Get 5 headshots',
    metric: 'headshots',
    target: 5,
    mode: 'sum',
  },
  {
    id: 'elims_12',
    title: 'Arena Sweeper',
    description: 'Score 12 eliminations',
    metric: 'kills',
    target: 12,
    mode: 'sum',
  },
  {
    id: 'damage_1200',
    title: 'Heavy Ordnance',
    description: 'Deal 1,200 total damage',
    metric: 'damage',
    target: 1200,
    mode: 'sum',
  },
  {
    id: 'sniper_4',
    title: 'Long-Range Hunter',
    description: 'Get 4 sniper eliminations',
    metric: 'sniperKills',
    target: 4,
    mode: 'sum',
  },
  {
    id: 'shotgun_4',
    title: 'Breacher',
    description: 'Get 4 shotgun eliminations',
    metric: 'shotgunKills',
    target: 4,
    mode: 'sum',
  },
  {
    id: 'auto_6',
    title: 'Rapid Suppression',
    description: 'Get 6 SMG or Rifle eliminations',
    metric: 'autoKills',
    target: 6,
    mode: 'sum',
  },
  {
    id: 'movement_3',
    title: 'Kinetic Striker',
    description: 'Get 3 eliminations while sliding or airborne',
    metric: 'movementKills',
    target: 3,
    mode: 'sum',
  },
  {
    id: 'streak_3',
    title: 'Hot Streak',
    description: 'Reach a 3-kill streak in a match',
    metric: 'bestStreak',
    target: 3,
    mode: 'max',
  },
  {
    id: 'zone_20',
    title: 'Sector Anchor',
    description: 'Hold Control Zones for 20 seconds',
    metric: 'zoneSeconds',
    target: 20,
    mode: 'sum',
  },
  {
    id: 'win_1',
    title: 'Top Contender',
    description: 'Win 1 match (1st Place)',
    metric: 'wins',
    target: 1,
    mode: 'sum',
  },
];

const DEFAULT_UNLOCKED_CHARACTER_SKINS: CharacterSkinId[] = ['vanguard_cobalt', 'ghost_recon'];

const DEFAULT_CAREER_STATS: CareerChallengeStats = {
  totalKills: 0,
  totalHeadshots: 0,
  totalDamage: 0,
  totalWins: 0,
  matchesPlayed: 0,
  challengesCompleted: 0,
};

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateDailyChallenges(unlockedSkins: SkinId[]): DailyChallengeEntry[] {
  const pickedTemplates = shuffleArray(CHALLENGE_POOL).slice(0, 3);

  const lockedRewards = shuffleArray(
    CHALLENGE_REWARD_SKINS.filter((s) => !unlockedSkins.includes(s))
  );
  const alreadyUnlockedRewards = shuffleArray(
    CHALLENGE_REWARD_SKINS.filter((s) => unlockedSkins.includes(s))
  );
  const rewardQueue = [...lockedRewards, ...alreadyUnlockedRewards];

  return pickedTemplates.map((tpl, idx) => ({
    id: tpl.id,
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    target: tpl.target,
    progress: 0,
    completed: false,
    rewardSkinId: rewardQueue[idx % rewardQueue.length],
  }));
}

function evaluateCharacterSkinUnlocks(
  existing: Set<CharacterSkinId>,
  career: CareerChallengeStats
): CharacterSkinId[] {
  const newlyUnlocked: CharacterSkinId[] = [];
  const tryUnlock = (id: CharacterSkinId, condition: boolean) => {
    if (condition && !existing.has(id)) {
      existing.add(id);
      newlyUnlocked.push(id);
    }
  };

  tryUnlock('vanguard_cobalt', true);
  tryUnlock('ghost_recon', true);
  tryUnlock('solar_phoenix', career.challengesCompleted >= 1 || career.totalKills >= 12);
  tryUnlock('arctic_valkyrie', career.totalHeadshots >= 5);
  tryUnlock('emerald_viper', career.challengesCompleted >= 2);
  tryUnlock('hyperprism_ascendant', career.totalWins >= 1 || career.challengesCompleted >= 3);

  return newlyUnlocked;
}

function saveDailyState(state: DailyChallengeState) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadDailyChallenges(): DailyChallengeState {
  const today = getTodayDateKey();
  let unlockedSkins: SkinId[] = [];
  let unlockedCharSkins = new Set<CharacterSkinId>(DEFAULT_UNLOCKED_CHARACTER_SKINS);
  let careerStats: CareerChallengeStats = { ...DEFAULT_CAREER_STATS };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DailyChallengeState>;
        if (Array.isArray(parsed.unlockedSkins)) {
          unlockedSkins = parsed.unlockedSkins.filter((s): s is SkinId => s in SKINS);
        }
        if (Array.isArray(parsed.unlockedCharacterSkins)) {
          for (const cs of parsed.unlockedCharacterSkins) {
            if (cs in CHARACTER_SKINS) unlockedCharSkins.add(cs as CharacterSkinId);
          }
        }
        if (parsed.careerStats && typeof parsed.careerStats === 'object') {
          careerStats = {
            totalKills: Number(parsed.careerStats.totalKills) || 0,
            totalHeadshots: Number(parsed.careerStats.totalHeadshots) || 0,
            totalDamage: Number(parsed.careerStats.totalDamage) || 0,
            totalWins: Number(parsed.careerStats.totalWins) || 0,
            matchesPlayed: Number(parsed.careerStats.matchesPlayed) || 0,
            challengesCompleted: Number(parsed.careerStats.challengesCompleted) || 0,
          };
        }

        evaluateCharacterSkinUnlocks(unlockedCharSkins, careerStats);

        if (
          parsed.dateKey === today &&
          Array.isArray(parsed.challenges) &&
          parsed.challenges.length === 3
        ) {
          const valid = parsed.challenges.every(
            (c) =>
              c &&
              typeof c.id === 'string' &&
              typeof c.target === 'number' &&
              typeof c.progress === 'number' &&
              c.rewardSkinId in SKINS
          );
          if (valid) {
            return {
              dateKey: today,
              challenges: parsed.challenges,
              unlockedSkins,
              unlockedCharacterSkins: Array.from(unlockedCharSkins),
              careerStats,
            };
          }
        }
      }
    }
  } catch {
    // Fall through to generate fresh daily challenges
  }

  evaluateCharacterSkinUnlocks(unlockedCharSkins, careerStats);

  const fresh: DailyChallengeState = {
    dateKey: today,
    challenges: generateDailyChallenges(unlockedSkins),
    unlockedSkins,
    unlockedCharacterSkins: Array.from(unlockedCharSkins),
    careerStats,
  };
  saveDailyState(fresh);
  return fresh;
}

export function applyChallengeProgress(
  current: DailyChallengeState,
  deltas: Partial<Record<ChallengeMetric, number>>,
  maxValues?: Partial<Record<ChallengeMetric, number>>
): {
  nextState: DailyChallengeState;
  newlyCompleted: DailyChallengeEntry[];
  newlyUnlockedCharacters: CharacterSkinId[];
} {
  const today = getTodayDateKey();
  const baseState = current.dateKey === today ? current : loadDailyChallenges();

  const newlyCompleted: DailyChallengeEntry[] = [];
  const nextUnlocked = new Set<SkinId>(baseState.unlockedSkins);

  const nextChallenges = baseState.challenges.map((ch) => {
    if (ch.completed) {
      nextUnlocked.add(ch.rewardSkinId);
      return ch;
    }

    const tpl = CHALLENGE_POOL.find((t) => t.id === ch.id);
    const mode = tpl?.mode ?? 'sum';
    let nextProgress = ch.progress;

    if (mode === 'sum') {
      const inc = deltas[ch.metric] ?? 0;
      if (inc > 0) {
        nextProgress = Math.min(ch.target, ch.progress + inc);
      }
    } else {
      const maxVal = maxValues?.[ch.metric] ?? deltas[ch.metric] ?? 0;
      if (maxVal > ch.progress) {
        nextProgress = Math.min(ch.target, maxVal);
      }
    }

    const completedNow = nextProgress >= ch.target;
    const updated: DailyChallengeEntry = {
      ...ch,
      progress: nextProgress,
      completed: completedNow,
    };

    if (completedNow) {
      newlyCompleted.push(updated);
      nextUnlocked.add(ch.rewardSkinId);
    }

    return updated;
  });

  const nextCareer: CareerChallengeStats = {
    totalKills: baseState.careerStats.totalKills + (deltas.kills ?? 0),
    totalHeadshots: baseState.careerStats.totalHeadshots + (deltas.headshots ?? 0),
    totalDamage: baseState.careerStats.totalDamage + Math.round(deltas.damage ?? 0),
    totalWins: baseState.careerStats.totalWins + (deltas.wins ?? 0),
    matchesPlayed: baseState.careerStats.matchesPlayed + (deltas.matches ?? 0),
    challengesCompleted: baseState.careerStats.challengesCompleted + newlyCompleted.length,
  };

  const nextCharSet = new Set<CharacterSkinId>(baseState.unlockedCharacterSkins);
  const newlyUnlockedCharacters = evaluateCharacterSkinUnlocks(nextCharSet, nextCareer);

  const nextState: DailyChallengeState = {
    dateKey: today,
    challenges: nextChallenges,
    unlockedSkins: Array.from(nextUnlocked),
    unlockedCharacterSkins: Array.from(nextCharSet),
    careerStats: nextCareer,
  };
  saveDailyState(nextState);
  return { nextState, newlyCompleted, newlyUnlockedCharacters };
}

export function unlockAdminCharacterSkin(current: DailyChallengeState): DailyChallengeState {
  if (current.unlockedCharacterSkins.includes('hyperprism_ascendant')) {
    return current;
  }
  const nextState: DailyChallengeState = {
    ...current,
    unlockedCharacterSkins: [...current.unlockedCharacterSkins, 'hyperprism_ascendant'],
  };
  saveDailyState(nextState);
  return nextState;
}

function isAdminWeaponId(id: WeaponId): boolean {
  return id === 'prism_sniper' || id === 'hellfire_shotgun' || id === 'abyssal_rifle';
}

export function loadSavedSettings(defaults: MatchSettings): MatchSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...defaults };
    }
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw) as Partial<MatchSettings>;
    if (!parsed || typeof parsed !== 'object') return { ...defaults };

    const adminUnlocked =
      typeof parsed.adminUnlocked === 'boolean' ? parsed.adminUnlocked : defaults.adminUnlocked;

    const validWeapon = (w: unknown, fallback: WeaponId): WeaponId => {
      if (typeof w !== 'string' || !(w in WEAPONS)) return fallback;
      const wId = w as WeaponId;
      if (!adminUnlocked && isAdminWeaponId(wId)) return fallback;
      return wId;
    };

    const primaryWeapon = validWeapon(parsed.primaryWeapon, defaults.primaryWeapon);
    let secondaryWeapon = validWeapon(parsed.secondaryWeapon, defaults.secondaryWeapon);
    if (secondaryWeapon === primaryWeapon) {
      secondaryWeapon =
        ALL_WEAPONS_ORDER.find(
          (w) => w !== primaryWeapon && (adminUnlocked || !isAdminWeaponId(w))
        ) ?? defaults.secondaryWeapon;
    }

    const weaponSkins: Partial<Record<WeaponId, SkinId>> = {};
    if (parsed.weaponSkins && typeof parsed.weaponSkins === 'object') {
      for (const [k, v] of Object.entries(parsed.weaponSkins)) {
        if (k in WEAPONS && typeof v === 'string' && v in SKINS) {
          weaponSkins[k as WeaponId] = v as SkinId;
        }
      }
    }

    const usernameRaw =
      typeof parsed.username === 'string' ? sanitizeUsername(parsed.username) : defaults.username;

    return {
      username: usernameRaw.trim().length > 0 ? usernameRaw : defaults.username,
      mode:
        parsed.mode === 'zone_control' || parsed.mode === 'arena_brawl'
          ? parsed.mode
          : defaults.mode,
      difficulty:
        parsed.difficulty === 'easy' ||
        parsed.difficulty === 'normal' ||
        parsed.difficulty === 'hard'
          ? parsed.difficulty
          : defaults.difficulty,
      mapId:
        typeof parsed.mapId === 'string' && parsed.mapId in MAPS
          ? parsed.mapId
          : defaults.mapId,
      durationSeconds:
        typeof parsed.durationSeconds === 'number' &&
        [120, 150, 180].includes(parsed.durationSeconds)
          ? parsed.durationSeconds
          : defaults.durationSeconds,
      totalSlots:
        typeof parsed.totalSlots === 'number' && [4, 6, 8].includes(parsed.totalSlots)
          ? parsed.totalSlots
          : defaults.totalSlots,
      loadoutMode: 'custom',
      primaryWeapon,
      secondaryWeapon,
      selectedPowerUp:
        typeof parsed.selectedPowerUp === 'string' && parsed.selectedPowerUp in POWERUPS
          ? parsed.selectedPowerUp
          : defaults.selectedPowerUp,
      weaponSkins,
      characterSkin:
        typeof parsed.characterSkin === 'string' && parsed.characterSkin in CHARACTER_SKINS
          ? parsed.characterSkin
          : defaults.characterSkin,
      sensitivity:
        typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)
          ? Math.min(2.5, Math.max(0.3, parsed.sensitivity))
          : defaults.sensitivity,
      fov:
        typeof parsed.fov === 'number' && Number.isFinite(parsed.fov)
          ? Math.min(100, Math.max(68, Math.round(parsed.fov)))
          : defaults.fov,
      aimAssist:
        typeof parsed.aimAssist === 'boolean' ? parsed.aimAssist : defaults.aimAssist,
      adminUnlocked,
      adminAimbot:
        typeof parsed.adminAimbot === 'boolean' ? parsed.adminAimbot : defaults.adminAimbot,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      crosshairShape:
        parsed.crosshairShape === 'cross' ||
        parsed.crosshairShape === 'dot' ||
        parsed.crosshairShape === 'circle' ||
        parsed.crosshairShape === 't_cross' ||
        parsed.crosshairShape === 'chevron'
          ? parsed.crosshairShape
          : defaults.crosshairShape,
      crosshairColor:
        typeof parsed.crosshairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.crosshairColor)
          ? parsed.crosshairColor
          : defaults.crosshairColor,
      crosshairSize:
        typeof parsed.crosshairSize === 'number' && Number.isFinite(parsed.crosshairSize)
          ? Math.min(2.0, Math.max(0.6, Math.round(parsed.crosshairSize * 20) / 20))
          : defaults.crosshairSize,
    };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: MatchSettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Ignore storage quota or private-mode failures
  }
}
