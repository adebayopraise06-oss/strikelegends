import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bot,
  Check,
  Copy,
  Crosshair,
  Eye,
  Flame,
  Globe,
  HeartPulse,
  KeyRound,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  Palette,
  Play,
  RotateCw,
  RotateCcw,
  Settings,
  Shield,
  ShieldCheck,
  Shuffle,
  Sliders,
  Trophy,
  User,
  Users,
  Vote,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { sanitizeUsername } from '../game/challenges';
import { fetchPublicRooms, LobbyJoinMode } from '../game/orchestrator';
import {
  ALL_WEAPONS_ORDER,
  CHARACTER_SKIN_ORDER,
  CHARACTER_SKINS,
  CrosshairShape,
  DailyChallengeState,
  DIFFICULTY_ORDER,
  DIFFICULTY_PROFILES,
  HudSnapshot,
  LobbyState,
  MAP_ORDER,
  MAPS,
  MapId,
  MatchMode,
  MatchSettings,
  POWERUPS,
  POWERUP_ORDER,
  PowerUpType,
  PublicRoomSummary,
  SKIN_ORDER,
  SKINS,
  SkinId,
  WEAPON_ORDER,
  WEAPONS,
  WeaponClass,
  WeaponId,
} from '../game/types';
import { CrosshairReticle } from './GameHud';

const CROSSHAIR_SHAPES: Array<{ id: CrosshairShape; label: string }> = [
  { id: 'cross', label: 'Crosshair' },
  { id: 'dot', label: 'Dot' },
  { id: 'circle', label: 'Circle' },
  { id: 't_cross', label: 'T-Bar' },
  { id: 'chevron', label: 'Chevron' },
];

const CROSSHAIR_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#ffffff', label: 'Pure White' },
  { hex: '#22d3ee', label: 'Cyber Cyan' },
  { hex: '#34d399', label: 'Emerald' },
  { hex: '#a3e635', label: 'Volt Lime' },
  { hex: '#fbbf24', label: 'Amber Gold' },
  { hex: '#f43f5e', label: 'Crimson' },
  { hex: '#e879f9', label: 'Hyper Violet' },
];

const DifficultySelector: React.FC<{
  difficulty: MatchSettings['difficulty'];
  onChange: (difficulty: MatchSettings['difficulty']) => void;
  disabled?: boolean;
  compact?: boolean;
}> = ({ difficulty, onChange, disabled = false, compact = false }) => {
  const activeProfile = DIFFICULTY_PROFILES[difficulty];
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
        <span>Bot Difficulty</span>
        {!compact && (
          <span className="text-[11px] font-normal text-slate-400 truncate">
            {activeProfile.shortDesc}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {DIFFICULTY_ORDER.map((diffKey) => {
          const prof = DIFFICULTY_PROFILES[diffKey];
          const selected = difficulty === diffKey;
          return (
            <button
              key={diffKey}
              type="button"
              disabled={disabled}
              title={prof.shortDesc}
              onClick={() => onChange(diffKey)}
              className={`py-2 px-2.5 border text-center transition-colors whitespace-nowrap ${
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
              } ${
                selected
                  ? 'bg-slate-800/95 text-white font-display font-bold'
                  : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25 font-display font-semibold'
              }`}
              style={
                selected
                  ? {
                      borderColor: prof.color,
                      color: prof.color,
                      boxShadow: `inset 0 0 0 1px ${prof.color}33`,
                    }
                  : undefined
              }
            >
              <span className="text-xs sm:text-sm tracking-wide">{prof.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const CrosshairCustomizer: React.FC<{
  settings: MatchSettings;
  onChangeSettings: (next: Partial<MatchSettings>) => void;
}> = ({ settings, onChangeSettings }) => (
  <div className="bg-slate-900/75 border border-white/10 p-3.5 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
        <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
        <span>Crosshair Customization</span>
      </div>
      <span className="font-mono-num text-[10px] text-cyan-300">
        {CROSSHAIR_SHAPES.find((s) => s.id === settings.crosshairShape)?.label ?? 'Crosshair'} ·{' '}
        {settings.crosshairSize.toFixed(2)}x
      </span>
    </div>

    {/* Live Reticle Preview */}
    <div
      className="relative h-20 w-full border border-white/12 flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at center, rgba(30,41,59,0.92) 0%, rgba(10,16,29,0.98) 100%)',
      }}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />
      <CrosshairReticle
        shape={settings.crosshairShape}
        color={settings.crosshairColor}
        size={settings.crosshairSize}
        spread={9}
      />
    </div>

    {/* Shape Picker */}
    <div>
      <div className="text-[11px] text-slate-400 mb-1.5">Reticle Shape</div>
      <div className="grid grid-cols-5 gap-1">
        {CROSSHAIR_SHAPES.map((opt) => {
          const active = settings.crosshairShape === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeSettings({ crosshairShape: opt.id })}
              className={`py-1.5 px-1 text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                active
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>

    {/* Color Swatches + Custom Color */}
    <div>
      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
        <span>Reticle Color</span>
        <span className="font-mono-num text-[10px] text-slate-300 uppercase">
          {settings.crosshairColor}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {CROSSHAIR_COLORS.map((swatch) => {
          const active = settings.crosshairColor.toLowerCase() === swatch.hex.toLowerCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              title={swatch.label}
              onClick={() => onChangeSettings({ crosshairColor: swatch.hex })}
              className={`w-6 h-6 border transition-transform cursor-pointer ${
                active ? 'scale-110 border-white ring-2 ring-cyan-400/70' : 'border-white/25 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          );
        })}
        <label
          title="Custom Crosshair Color"
          className="ml-auto flex items-center gap-1.5 px-2 py-1 bg-slate-950/80 border border-white/15 text-[10px] text-slate-300 cursor-pointer"
        >
          <Palette className="w-3 h-3 text-cyan-400" />
          <span>Custom</span>
          <input
            type="color"
            value={settings.crosshairColor}
            onChange={(e) => onChangeSettings({ crosshairColor: e.target.value })}
            className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
          />
        </label>
      </div>
    </div>

    {/* Size Slider */}
    <div>
      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
        <span>Reticle Size</span>
        <span className="font-mono-num text-cyan-400">{settings.crosshairSize.toFixed(2)}x</span>
      </div>
      <input
        type="range"
        min={0.6}
        max={2.0}
        step={0.05}
        value={settings.crosshairSize}
        onChange={(e) => onChangeSettings({ crosshairSize: parseFloat(e.target.value) })}
        className="w-full accent-cyan-400 cursor-pointer"
      />
    </div>
  </div>
);

function AbilityIcon({ type, className = 'w-3.5 h-3.5 shrink-0' }: { type: PowerUpType; className?: string }) {
  if (type === 'aegis') return <Shield className={className} />;
  if (type === 'precision') return <Crosshair className={className} />;
  if (type === 'blink') return <Wind className={className} />;
  if (type === 'shockwave') return <Flame className={className} />;
  if (type === 'stim') return <HeartPulse className={className} />;
  return <Zap className={className} />;
}

function resolveDefaultWeaponSkin(weaponId: WeaponId): SkinId {
  if (weaponId === 'hellfire_shotgun') return 'infernal_devil';
  if (weaponId === 'abyssal_rifle') return 'abyssal_tide';
  if (weaponId === 'prism_sniper') return 'singularity_prism';
  return 'signature';
}

function getSkinDisplay(weaponId: WeaponId, skinId: SkinId) {
  const w = WEAPONS[weaponId];
  if (skinId === 'signature') {
    return {
      name: w.signatureSkinName,
      primary: w.skinPalette.primary,
      secondary: w.skinPalette.secondary,
      accent: w.skinPalette.accent,
      gradient: `linear-gradient(135deg, ${w.skinPalette.primary} 45%, ${w.skinPalette.secondary} 75%, ${w.skinPalette.accent} 100%)`,
    };
  }
  const s = SKINS[skinId];
  const gradient =
    skinId === 'infernal_devil'
      ? 'linear-gradient(135deg, #140507 0%, #991b1b 42%, #ef4444 74%, #fbbf24 100%)'
      : skinId === 'abyssal_tide'
        ? 'linear-gradient(135deg, #020917 0%, #0369a1 42%, #06b6d4 74%, #a5f3fc 100%)'
        : skinId === 'singularity_prism'
          ? 'linear-gradient(135deg, #09090f 0%, #581c87 38%, #22d3ee 72%, #fbbf24 100%)'
          : `linear-gradient(135deg, ${s.primaryHex} 45%, ${s.secondaryHex} 75%, ${s.accentHex} 100%)`;
  return {
    name: s.name,
    primary: s.primaryHex,
    secondary: s.secondaryHex,
    accent: s.accentHex,
    gradient,
  };
}

interface AdminLoginModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onClose, onSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === '1234') {
      setError(null);
      onSuccess();
    } else {
      setError('Incorrect password. Access denied.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060911]/88">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-[#0c1220] border border-fuchsia-500/40 p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-fuchsia-400" />
            <h3 className="font-display font-bold text-xl text-white">Admin Login</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Enter the administrator password to unlock the Hellfire Reaper X shotgun, Hyperprism X1 sniper, Leviathan Abyss X rifle, Infernal Devil, Abyssal Tide & Singularity Prism camos, and Hyperprism Ascendant operator skin.
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="admin-pass">
            Password
          </label>
          <input
            id="admin-pass"
            type="password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Enter password"
            className="w-full bg-slate-950 border border-white/15 focus:border-fuchsia-400 outline-none px-3 py-2 text-sm font-mono-num text-white"
          />
          {error && <div className="mt-1.5 text-xs text-red-400 font-medium">{error}</div>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-display font-bold text-xs cursor-pointer transition-colors"
          >
            Unlock
          </button>
        </div>
      </form>
    </div>
  );
};

interface LaunchOverlayProps {
  settings: MatchSettings;
  dailyChallenges: DailyChallengeState;
  onChangeSettings: (next: Partial<MatchSettings>) => void;
  onOpenLoadout: () => void;
  onCreateLobby: (joinMode?: LobbyJoinMode, roomCode?: string) => void;
}

export const LaunchOverlay: React.FC<LaunchOverlayProps> = ({
  settings,
  dailyChallenges,
  onChangeSettings,
  onOpenLoadout,
  onCreateLobby,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      const list = await fetchPublicRooms();
      if (!cancelled) setPublicRooms(list);
    };
    poll();
    const id = window.setInterval(poll, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const activeMap = MAPS[settings.mapId];
  const primarySpec = WEAPONS[settings.primaryWeapon];
  const secondarySpec = WEAPONS[settings.secondaryWeapon];
  const primarySkin = getSkinDisplay(
    settings.primaryWeapon,
    settings.weaponSkins[settings.primaryWeapon] ?? resolveDefaultWeaponSkin(settings.primaryWeapon)
  );
  const secondarySkin = getSkinDisplay(
    settings.secondaryWeapon,
    settings.weaponSkins[settings.secondaryWeapon] ??
      resolveDefaultWeaponSkin(settings.secondaryWeapon)
  );

  return (
    <div className="fixed inset-0 z-20 flex justify-center p-3 md:p-5 bg-gradient-to-t from-[#080c14]/94 via-[#080c14]/70 to-[#080c14]/78 overflow-y-auto">
      <div className="w-full max-w-5xl my-auto bg-[#0c1220]/95 border border-white/14 p-4 md:p-6 shadow-2xl">
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-white/10">
          <div>
            <h1 className="font-display font-bold text-3xl md:text-4xl tracking-tight text-white">
              STRIKELINE
            </h1>
            <p className="text-xs md:text-sm text-slate-300 mt-1">
              High-speed multi-level arena shooter. Wall-run, double-jump, slide-hop, and customize your 20-gun armory.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-2 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/65 px-4 py-2 text-xs md:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Settings className="w-4 h-4 text-cyan-300" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSettings({ muted: !settings.muted })}
              className="flex items-center gap-2 bg-slate-800/90 hover:bg-slate-700 border border-white/12 px-3.5 py-2 text-xs md:text-sm font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{settings.muted ? 'Audio Muted' : 'Audio Enabled'}</span>
            </button>
          </div>
        </div>

        {/* Two-Column Match Setup & Loadout Entry */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-4">
          {/* Left: Match Rules & Tuning */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-slate-900/75 border border-white/12 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="operator-username"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
                >
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Operator Username</span>
                </label>
                <span className="font-mono-num text-[10px] text-emerald-400">
                  Auto-Saved · {dailyChallenges.careerStats.totalWins}W / {dailyChallenges.careerStats.totalKills}K
                </span>
              </div>
              <input
                id="operator-username"
                type="text"
                maxLength={16}
                value={settings.username}
                onChange={(e) => onChangeSettings({ username: sanitizeUsername(e.target.value) })}
                placeholder="STRIKER"
                className="w-full bg-slate-950/90 border border-white/15 focus:border-cyan-400 outline-none px-3 py-1.5 text-sm font-display font-bold tracking-wide text-white placeholder:text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Match Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'zone_control', label: 'Zone Control', desc: 'Capture rotating sectors' },
                    { id: 'arena_brawl', label: 'Arena Brawl', desc: 'Free-for-all eliminations' },
                  ] as Array<{ id: MatchMode; label: string; desc: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeSettings({ mode: m.id })}
                    className={`p-2.5 text-left border transition-colors cursor-pointer ${
                      settings.mode === m.id
                        ? 'bg-cyan-500/18 border-cyan-400 text-white'
                        : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display font-bold text-sm">{m.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Match Duration
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[120, 150, 180].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onChangeSettings({ durationSeconds: sec })}
                      className={`py-2 text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                        settings.durationSeconds === sec
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {Math.floor(sec / 60)}:{(sec % 60).toString().padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Lobby Size
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[4, 6, 8].map((slots) => (
                    <button
                      key={slots}
                      type="button"
                      onClick={() => onChangeSettings({ totalSlots: slots })}
                      className={`py-2 text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                        settings.totalSlots === slots
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {slots} Slots
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DifficultySelector
              difficulty={settings.difficulty}
              onChange={(difficulty) => onChangeSettings({ difficulty })}
            />

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Mouse Sensitivity</span>
                  <span className="font-mono-num text-cyan-400">{settings.sensitivity.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => onChangeSettings({ sensitivity: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Field of View</span>
                  <span className="font-mono-num text-cyan-400">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={68}
                  max={100}
                  step={2}
                  value={settings.fov}
                  onChange={(e) => onChangeSettings({ fov: parseInt(e.target.value, 10) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
                <span>Tactical Ability (6 Abilities)</span>
                <span className="text-[11px] font-normal text-cyan-300">
                  Press [F] in Match
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {POWERUP_ORDER.map((pKey) => {
                  const p = POWERUPS[pKey];
                  const selected = settings.selectedPowerUp === pKey;
                  return (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => onChangeSettings({ selectedPowerUp: pKey })}
                      title={p.description}
                      className={`px-2.5 py-1.5 text-left border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800/95 text-white'
                          : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                      style={selected ? { borderColor: p.color } : undefined}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1.5 text-xs font-semibold truncate" style={{ color: p.color }}>
                          <AbilityIcon type={pKey} />
                          <span className="truncate">{p.name}</span>
                        </span>
                        {selected && (
                          <span
                            className="font-mono-num text-[9px] font-bold px-1 border shrink-0"
                            style={{ color: p.color, borderColor: `${p.color}88` }}
                          >
                            ON
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {p.shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
                <span>Starting Arena (11 Maps)</span>
                <span className="text-[11px] font-normal text-slate-400">
                  Voteable in Lobby
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMapPickerOpen(true)}
                className="w-full flex items-center justify-between gap-3 bg-slate-900/85 hover:bg-slate-800/90 border border-white/12 hover:border-cyan-400/60 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3.5 h-8 shrink-0 border border-white/25"
                    style={{
                      background: `linear-gradient(180deg, ${activeMap.accentHex} 0%, ${activeMap.secondaryHex} 100%)`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-base text-white truncate">
                      {activeMap.name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {activeMap.layoutLabel} · {activeMap.subtitle}
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 px-2.5 py-1.5 bg-cyan-500/18 border border-cyan-400/50 text-cyan-200 text-xs font-semibold shrink-0 whitespace-nowrap">
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>All 11 Maps</span>
                </span>
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => onCreateLobby('quickplay')}
                  className="flex-1 py-3.5 px-4 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  <span>Quick Match Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCreateLobby('create')}
                  className="py-3.5 px-4 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/60 text-cyan-100 font-display font-bold text-sm tracking-wide flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-4 h-4 text-cyan-300" />
                  <span>Create Room</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="py-3.5 px-3.5 bg-slate-800/95 hover:bg-slate-700 border border-cyan-400/50 text-white font-display font-bold text-sm tracking-wide flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 text-cyan-300" />
                  <span>Settings</span>
                </button>
              </div>

              {/* Join Room by Code + Live Public Rooms */}
              <div className="bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = joinCodeInput.trim().toUpperCase();
                    if (clean) onCreateLobby('join', clean);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter Room Code (e.g. SL-4821)"
                    maxLength={12}
                    className="flex-1 bg-slate-950 border border-white/15 focus:border-cyan-400 outline-none px-2.5 py-1.5 text-xs font-mono-num text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={joinCodeInput.trim().length < 3}
                    className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-display font-bold text-xs cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    Join Room
                  </button>
                </form>

                {publicRooms.length > 0 && (
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {publicRooms.map((rm) => (
                      <div
                        key={rm.roomCode}
                        className="flex items-center justify-between gap-2 bg-slate-950/80 border border-white/8 px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-num font-bold text-cyan-300 shrink-0">
                            {rm.roomCode}
                          </span>
                          <span className="text-slate-300 truncate">{rm.hostName}</span>
                          {rm.difficulty && (
                            <span
                              className="text-[10px] font-bold uppercase shrink-0"
                              style={{
                                color: DIFFICULTY_PROFILES[rm.difficulty]?.color ?? '#94a3b8',
                              }}
                            >
                              · {DIFFICULTY_PROFILES[rm.difficulty]?.label ?? rm.difficulty}
                            </span>
                          )}
                          <span className="text-slate-500 truncate">
                            · {MAPS[rm.mapId]?.name ?? rm.mapId}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-emerald-300">
                            {rm.playerCount}/{rm.totalSlots}
                          </span>
                          <button
                            type="button"
                            onClick={() => onCreateLobby('join', rm.roomCode)}
                            className="px-2 py-0.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-[10px] cursor-pointer"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Loadout Entry Card & Active Gear Summary */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-slate-900/65 border border-white/12 p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-cyan-400">Combat Armory</div>
                  <h2 className="font-display font-bold text-2xl text-white">
                    Active Operator Loadout
                  </h2>
                </div>
                <span className="font-mono-num text-xs text-slate-400">
                  2-Gun Match Loadout
                </span>
              </div>

              <div className="space-y-2.5">
                {/* Primary Card */}
                <div className="bg-[#0a101d] border border-cyan-400/50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 border border-white/25 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${primarySkin.primary} 50%, ${primarySkin.accent} 50%)`,
                        }}
                      />
                      <div>
                        <div className="font-display font-bold text-base text-white leading-tight">
                          {primarySpec.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {primarySpec.category} · Skin:{' '}
                          <span className="text-cyan-300 font-medium">{primarySkin.name}</span>
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-cyan-400 whitespace-nowrap">
                      PRIMARY [1]
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2 border-t border-white/8 text-[11px]">
                    <div>
                      <span className="text-slate-500">DMG </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {primarySpec.pellets > 1
                          ? `${primarySpec.damage}x${primarySpec.pellets}`
                          : primarySpec.damage}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">ROF </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {primarySpec.fireRate}/s
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">MAG / RNG </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {primarySpec.magSize} / {primarySpec.range}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* Secondary Card */}
                <div className="bg-[#0a101d] border border-orange-400/45 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 border border-white/25 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${secondarySkin.primary} 50%, ${secondarySkin.accent} 50%)`,
                        }}
                      />
                      <div>
                        <div className="font-display font-bold text-base text-white leading-tight">
                          {secondarySpec.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {secondarySpec.category} · Skin:{' '}
                          <span className="text-orange-300 font-medium">{secondarySkin.name}</span>
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-orange-400 whitespace-nowrap">
                      SECONDARY [2]
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2 border-t border-white/8 text-[11px]">
                    <div>
                      <span className="text-slate-500">DMG </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {secondarySpec.pellets > 1
                          ? `${secondarySpec.damage}x${secondarySpec.pellets}`
                          : secondarySpec.damage}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">ROF </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {secondarySpec.fireRate}/s
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">MAG / RNG </span>
                      <span className="font-mono-num font-bold text-slate-200">
                        {secondarySpec.magSize} / {secondarySpec.range}m
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/75 border border-white/10 px-3.5 py-2 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Operator:{' '}
                  <span
                    className="font-semibold"
                    style={{ color: CHARACTER_SKINS[settings.characterSkin].accentHex }}
                  >
                    {CHARACTER_SKINS[settings.characterSkin].name}
                  </span>
                </span>
                <span>
                  Power-Up [F]:{' '}
                  <span
                    className="font-semibold"
                    style={{ color: POWERUPS[settings.selectedPowerUp].color }}
                  >
                    {POWERUPS[settings.selectedPowerUp].name}
                  </span>
                </span>
              </div>

              {/* Daily Challenges (3 Random Objectives / Day) */}
              <div className="bg-[#0a101d] border border-amber-400/35 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Award className="w-3.5 h-3.5" />
                    <span>Daily Challenges &amp; Career</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {dailyChallenges.challenges.filter((c) => c.completed).length}/3 Daily ·{' '}
                    {dailyChallenges.careerStats.matchesPlayed}M · {dailyChallenges.careerStats.totalWins}W ·{' '}
                    {dailyChallenges.careerStats.totalKills}K
                  </span>
                </div>

                <div className="space-y-1.5">
                  {dailyChallenges.challenges.map((ch) => {
                    const skin = SKINS[ch.rewardSkinId];
                    const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
                    return (
                      <div
                        key={ch.id}
                        className={`px-2.5 py-1.5 border ${
                          ch.completed
                            ? 'bg-emerald-500/12 border-emerald-400/50'
                            : 'bg-slate-900/80 border-white/8'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-white truncate">
                            {ch.description}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className="w-2.5 h-2.5 border border-white/30"
                              style={{
                                background: `linear-gradient(135deg, ${skin.primaryHex} 45%, ${skin.accentHex} 100%)`,
                              }}
                              title={`Reward: ${skin.name}`}
                            />
                            <span className="text-[10px] text-amber-300 font-medium">
                              {skin.name}
                            </span>
                            <span className="font-mono-num text-[10px] text-slate-300 ml-1">
                              {ch.completed ? 'DONE' : `${ch.progress}/${ch.target}`}
                            </span>
                          </div>
                        </div>
                        <div className="h-1 bg-slate-800 mt-1 overflow-hidden">
                          <div
                            className={`h-full transition-[width] duration-300 ${
                              ch.completed ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenLoadout}
              className="w-full py-3.5 px-6 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-lg tracking-wide flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <Crosshair className="w-5 h-5" />
              <span>Loadout & 3D Armory</span>
            </button>
          </div>
        </div>

        {/* Footer Controls Strip */}
        <div className="mt-5 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div>
            <span className="text-slate-200 font-medium">WASD</span> Move ·{' '}
            <span className="text-slate-200 font-medium">Shift</span> Sprint ·{' '}
            <span className="text-slate-200 font-medium">C</span> Slide ·{' '}
            <span className="text-slate-200 font-medium">Space</span> Jump / Double-Jump ·{' '}
            <span className="text-slate-200 font-medium">Jump near Cyan Walls</span> Wall-Run
          </div>
          <div>
            <span className="text-slate-200 font-medium">LMB</span> Fire ·{' '}
            <span className="text-slate-200 font-medium">RMB</span> Aim ·{' '}
            <span className="text-slate-200 font-medium">1–2 / Q / Scroll</span> Swap ·{' '}
            <span className="text-slate-200 font-medium">E</span> Inspect ·{' '}
            <span className="text-slate-200 font-medium">F</span> Power-Up ·{' '}
            <span className="text-slate-200 font-medium">R</span> Reload
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#080c14]/84">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0c1220] border border-white/15 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h2 className="font-display font-bold text-2xl text-white">Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="settings-username"
                  className="block text-xs text-slate-300 mb-1.5"
                >
                  Operator Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  maxLength={16}
                  value={settings.username}
                  onChange={(e) => onChangeSettings({ username: sanitizeUsername(e.target.value) })}
                  placeholder="STRIKER"
                  className="w-full bg-slate-950 border border-white/15 focus:border-cyan-400 outline-none px-3 py-1.5 text-sm font-display font-bold tracking-wide text-white placeholder:text-slate-600"
                />
              </div>

              <DifficultySelector
                difficulty={settings.difficulty}
                onChange={(difficulty) => onChangeSettings({ difficulty })}
                compact
              />

              <CrosshairCustomizer settings={settings} onChangeSettings={onChangeSettings} />

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Mouse Sensitivity</span>
                  <span className="font-mono-num text-cyan-400">
                    {settings.sensitivity.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => onChangeSettings({ sensitivity: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Field of View</span>
                  <span className="font-mono-num text-cyan-400">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={68}
                  max={100}
                  step={2}
                  value={settings.fov}
                  onChange={(e) => onChangeSettings({ fov: parseInt(e.target.value, 10) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-900/75 border border-white/10 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-white">Aim Assist</div>
                  <div className="text-[11px] text-slate-400">
                    Subtle tracking & reticle slowdown for players
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ aimAssist: !settings.aimAssist })}
                  className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.aimAssist
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-800 text-slate-300 border-white/12'
                  }`}
                >
                  {settings.aimAssist ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between bg-slate-900/75 border border-white/10 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-white">Admin</div>
                  <div className="text-[11px] text-slate-400">
                    {settings.adminUnlocked
                      ? 'Hellfire Reaper X, Hyperprism X1, Leviathan Abyss X & Admin Skins unlocked'
                      : 'Restricted arsenal access'}
                  </div>
                </div>
                {settings.adminUnlocked ? (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-fuchsia-300">
                    <ShieldCheck className="w-4 h-4 text-fuchsia-400" />
                    Unlocked
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAdminLoginOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border border-fuchsia-400/60 text-fuchsia-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </button>
                )}
              </div>

              {settings.adminUnlocked && (
                <div className="flex items-center justify-between bg-fuchsia-500/10 border border-fuchsia-400/40 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-semibold text-fuchsia-200">
                      Admin Weapon Aimbot
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Hellfire Reaper X, Hyperprism X1 & Abyss X: instant 360° head-lock
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSettings({ adminAimbot: !settings.adminAimbot })}
                    className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      settings.adminAimbot
                        ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-300'
                        : 'bg-slate-800 text-slate-300 border-white/12'
                    }`}
                  >
                    {settings.adminAimbot ? 'Crazy On' : 'Off'}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="w-full py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-sm cursor-pointer transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {adminLoginOpen && (
        <AdminLoginModal
          onClose={() => setAdminLoginOpen(false)}
          onSuccess={() => {
            onChangeSettings({
              adminUnlocked: true,
              primaryWeapon: 'hellfire_shotgun',
              secondaryWeapon: 'abyssal_rifle',
              characterSkin: 'hyperprism_ascendant',
              weaponSkins: {
                ...settings.weaponSkins,
                prism_sniper: 'singularity_prism',
                hellfire_shotgun: 'infernal_devil',
                abyssal_rifle: 'abyssal_tide',
              },
            });
            setAdminLoginOpen(false);
          }}
        />
      )}

      {mapPickerOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#080c14]/88 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[#0c1220] border border-white/15 p-5 md:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="text-xs font-semibold text-cyan-400">Arena Selection</div>
                <h2 className="font-display font-bold text-2xl text-white">
                  Select Arena Map (11 Solid Multi-Level Maps)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMapPickerOpen(false)}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[65vh] overflow-y-auto pr-1">
              {MAP_ORDER.map((mId) => {
                const map = MAPS[mId];
                const selected = settings.mapId === mId;
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => {
                      onChangeSettings({ mapId: mId });
                      setMapPickerOpen(false);
                    }}
                    className={`flex flex-col justify-between p-3.5 border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-cyan-500/18 border-cyan-400 text-white'
                        : 'bg-slate-900/80 border-white/10 text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 shrink-0 border border-white/30"
                            style={{
                              background: `linear-gradient(135deg, ${map.accentHex} 50%, ${map.secondaryHex} 100%)`,
                            }}
                          />
                          <span className="font-display font-bold text-base truncate">
                            {map.name}
                          </span>
                        </div>
                        {selected && (
                          <span className="text-[10px] font-mono-num font-bold text-cyan-300 shrink-0">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-slate-300 mt-1">
                        {map.layoutLabel}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {map.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface LoadoutOverlayProps {
  settings: MatchSettings;
  dailyChallenges: DailyChallengeState;
  onChangeSettings: (next: Partial<MatchSettings>) => void;
  onPreviewLoadout: (weaponId: WeaponId, skinId?: SkinId) => void;
  onInspectWeapon: () => void;
  onBack: () => void;
  onCreateLobby: () => void;
}

export const LoadoutOverlay: React.FC<LoadoutOverlayProps> = ({
  settings,
  dailyChallenges,
  onChangeSettings,
  onPreviewLoadout,
  onInspectWeapon,
  onBack,
  onCreateLobby,
}) => {
  const [activeSlot, setActiveSlot] = useState<'primary' | 'secondary'>('primary');
  const [drawerTab, setDrawerTab] = useState<'weapons' | 'skins' | 'ability'>('weapons');
  const [filterClass, setFilterClass] = useState<'All' | WeaponClass>('All');
  const [skinTab, setSkinTab] = useState<'weapon' | 'operator'>('weapon');
  const [weaponOverlayOpen, setWeaponOverlayOpen] = useState(false);
  const [inspectedWeapon, setInspectedWeapon] = useState<WeaponId>(settings.primaryWeapon);

  const visibleWeapons = settings.adminUnlocked ? ALL_WEAPONS_ORDER : WEAPON_ORDER;
  const filteredWeapons =
    filterClass === 'All'
      ? visibleWeapons
      : visibleWeapons.filter((wId) => WEAPONS[wId].weaponClass === filterClass);

  const inspectedSpec = WEAPONS[inspectedWeapon];
  const inspectedSkinId: SkinId =
    settings.weaponSkins[inspectedWeapon] ?? resolveDefaultWeaponSkin(inspectedWeapon);
  const inspectedSkinDisplay = getSkinDisplay(inspectedWeapon, inspectedSkinId);
  const activeCharSkin = CHARACTER_SKINS[settings.characterSkin];
  const activePowerUp = POWERUPS[settings.selectedPowerUp];

  const handleSelectSlotTab = (slot: 'primary' | 'secondary') => {
    setActiveSlot(slot);
    const wId = slot === 'primary' ? settings.primaryWeapon : settings.secondaryWeapon;
    setInspectedWeapon(wId);
    onPreviewLoadout(wId, settings.weaponSkins[wId] ?? resolveDefaultWeaponSkin(wId));
  };

  const handleEquipWeapon = (wId: WeaponId) => {
    setInspectedWeapon(wId);
    const skinId = settings.weaponSkins[wId] ?? resolveDefaultWeaponSkin(wId);

    if (activeSlot === 'primary') {
      if (wId === settings.secondaryWeapon) {
        onChangeSettings({
          primaryWeapon: wId,
          secondaryWeapon: settings.primaryWeapon,
        });
      } else {
        onChangeSettings({ primaryWeapon: wId });
      }
    } else {
      if (wId === settings.primaryWeapon) {
        onChangeSettings({
          secondaryWeapon: wId,
          primaryWeapon: settings.secondaryWeapon,
        });
      } else {
        onChangeSettings({ secondaryWeapon: wId });
      }
    }

    onPreviewLoadout(wId, skinId);
  };

  const handleSelectSkin = (skinId: SkinId) => {
    const nextSkins: Partial<Record<WeaponId, SkinId>> = {
      ...settings.weaponSkins,
      [inspectedWeapon]: skinId,
    };
    onChangeSettings({ weaponSkins: nextSkins });
    onPreviewLoadout(inspectedWeapon, skinId);
  };

  const classTabs: Array<{ id: 'All' | WeaponClass; label: string }> = [
    { id: 'All', label: `All (${visibleWeapons.length})` },
    { id: 'Sniper', label: 'Sniper (5)' },
    { id: 'Shotgun', label: 'Shotgun (4)' },
    { id: 'SMG', label: 'SMG (5)' },
    { id: 'Rifle', label: 'Rifle (4)' },
    { id: 'Launcher', label: 'Launcher (2)' },
  ];
  if (settings.adminUnlocked) {
    classTabs.push({ id: 'Admin', label: 'Admin (3)' });
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-5">
      {/* Top Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 bg-[#0c1220]/92 backdrop-blur-sm border border-white/14 px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-white/12 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Menu</span>
          </button>
          <div>
            <h1 className="font-display font-bold text-xl md:text-2xl text-white leading-none">
              3D LOADOUT & ARMORY
            </h1>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {visibleWeapons.length} Combat Weapons · {settings.adminUnlocked ? 16 : 13} Weapon Skins ·{' '}
              {dailyChallenges.unlockedCharacterSkins.length}/6 Operator Skins
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-300 bg-slate-900/90 border border-white/10 px-3 py-1.5">
            <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Drag character to inspect 360°</span>
          </div>
          <button
            type="button"
            onClick={onInspectWeapon}
            className={`flex items-center gap-1.5 border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              inspectedWeapon === 'hellfire_shotgun'
                ? 'bg-red-500/22 hover:bg-red-500/35 border-amber-400/70 text-amber-200'
                : inspectedWeapon === 'abyssal_rifle'
                  ? 'bg-cyan-500/22 hover:bg-cyan-500/35 border-sky-300/75 text-cyan-200'
                  : inspectedWeapon === 'prism_sniper'
                    ? 'bg-fuchsia-500/22 hover:bg-fuchsia-500/35 border-fuchsia-400/70 text-fuchsia-200'
                    : 'bg-cyan-500/18 hover:bg-cyan-500/30 border-cyan-400/60 text-cyan-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {inspectedWeapon === 'hellfire_shotgun'
                ? 'Inspect Hellfire Core [E]'
                : inspectedWeapon === 'abyssal_rifle'
                  ? 'Inspect Abyssal Core [E]'
                  : inspectedWeapon === 'prism_sniper'
                    ? 'Inspect Hyperprism Core [E]'
                    : 'Inspect Weapon [E]'}
            </span>
          </button>
          <button
            type="button"
            onClick={onCreateLobby}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-sm px-5 py-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Initiate Match Lobby</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Spacious Left Armory Drawer + Unobstructed Right 3D Character Viewport */}
      <div className="flex-1 flex items-stretch justify-between gap-5 mt-3 min-h-0">
        {/* Left Armory Drawer (Wider & Tabbed so Weapon Selection has Full Breathing Room) */}
        <div className="pointer-events-auto w-full max-w-[560px] bg-[#0c1220]/94 backdrop-blur-sm border border-white/15 flex flex-col min-h-0 shadow-2xl">
          {/* Slot Switcher + Top Workspace Tabs */}
          <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Active Loadout Slots (2 Per Match)
              </span>
              <span
                className="text-[11px] font-semibold truncate"
                style={{ color: activePowerUp.color }}
              >
                Ability [F]: {activePowerUp.name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectSlotTab('primary')}
                className={`px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                  activeSlot === 'primary'
                    ? 'bg-cyan-500/18 border-cyan-400 text-white'
                    : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-cyan-400">
                  <span>PRIMARY SLOT [1]</span>
                  {activeSlot === 'primary' && <span>EDITING</span>}
                </div>
                <div className="font-display font-bold text-sm truncate mt-0.5">
                  {WEAPONS[settings.primaryWeapon].name}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectSlotTab('secondary')}
                className={`px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                  activeSlot === 'secondary'
                    ? 'bg-orange-500/18 border-orange-400 text-white'
                    : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-orange-400">
                  <span>SECONDARY SLOT [2]</span>
                  {activeSlot === 'secondary' && <span>EDITING</span>}
                </div>
                <div className="font-display font-bold text-sm truncate mt-0.5">
                  {WEAPONS[settings.secondaryWeapon].name}
                </div>
              </button>
            </div>

            {/* Clean Segmented Workspace Tabs (Prevents Crowding or Overlap) */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950/85 border border-white/10 p-1">
              <button
                type="button"
                onClick={() => setDrawerTab('weapons')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  drawerTab === 'weapons'
                    ? 'bg-cyan-500/22 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span>Weapons ({visibleWeapons.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('skins')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  drawerTab === 'skins'
                    ? 'bg-cyan-500/22 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Palette className="w-3.5 h-3.5 shrink-0" />
                <span>Skins &amp; Suit</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('ability')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  drawerTab === 'ability'
                    ? 'bg-cyan-500/22 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>Ability [F]</span>
              </button>
            </div>
          </div>

          {/* Tab 1: Dedicated Spacious Weapon Selection */}
          {drawerTab === 'weapons' && (
            <>
              <div className="px-4 py-3 border-b border-white/10 bg-slate-900/45 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap gap-1.5">
                  {classTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterClass(tab.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        filterClass === tab.id
                          ? 'bg-slate-700 border-cyan-400/75 text-white'
                          : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setWeaponOverlayOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/18 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Expand Armory</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 min-h-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredWeapons.map((wId) => {
                    const w = WEAPONS[wId];
                    const isPrimary = settings.primaryWeapon === wId;
                    const isSecondary = settings.secondaryWeapon === wId;
                    const isInspected = inspectedWeapon === wId;
                    const wSkin = getSkinDisplay(
                      wId,
                      settings.weaponSkins[wId] ?? resolveDefaultWeaponSkin(wId)
                    );
                    const dmgText = w.pellets > 1 ? `${w.damage}x${w.pellets}` : `${w.damage}`;

                    return (
                      <button
                        key={wId}
                        type="button"
                        onClick={() => handleEquipWeapon(wId)}
                        className={`w-full text-left p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                          isInspected
                            ? 'bg-cyan-500/16 border-cyan-400'
                            : isPrimary
                              ? 'bg-slate-800/90 border-cyan-400/55'
                              : isSecondary
                                ? 'bg-slate-800/90 border-orange-400/55'
                                : 'bg-slate-900/75 border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-3.5 h-3.5 border border-white/25 shrink-0"
                              style={{ background: wSkin.gradient }}
                            />
                            <div className="min-w-0">
                              <div className="font-display font-bold text-base text-white truncate">
                                {w.name}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {w.weaponClass} · {wSkin.name}
                              </div>
                            </div>
                          </div>

                          <span
                            className="font-mono-num text-[10px] font-bold shrink-0"
                            style={{
                              color: isPrimary
                                ? '#22d3ee'
                                : isSecondary
                                  ? '#fb923c'
                                  : w.accentHex,
                            }}
                          >
                            {isPrimary ? 'SLOT 1' : isSecondary ? 'SLOT 2' : w.weaponClass.toUpperCase()}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/10 text-[11px] text-slate-400">
                          <div>
                            DMG <span className="font-mono-num text-slate-200 font-bold">{dmgText}</span>
                          </div>
                          <div>
                            ROF{' '}
                            <span className="font-mono-num text-slate-200 font-bold">
                              {w.fireRate}/s
                            </span>
                          </div>
                          <div>
                            MAG{' '}
                            <span className="font-mono-num text-slate-200 font-bold">
                              {w.magSize}/{w.range}m
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Tab 2: Spacious Weapon Camos & Operator Suits */}
          {drawerTab === 'skins' && (
            <div className="flex-1 flex flex-col min-h-0 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1 bg-slate-900 border border-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setSkinTab('weapon')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      skinTab === 'weapon'
                        ? 'bg-cyan-500/25 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Weapon Camos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkinTab('operator')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      skinTab === 'operator'
                        ? 'bg-cyan-500/25 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Operator Suits ({dailyChallenges.unlockedCharacterSkins.length}/6)</span>
                  </button>
                </div>
                <span className="text-xs text-cyan-300 font-medium truncate">
                  {skinTab === 'weapon'
                    ? `${inspectedSpec.shortName}: ${inspectedSkinDisplay.name}`
                    : activeCharSkin.name}
                </span>
              </div>

              {skinTab === 'weapon' ? (
                <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1 content-start min-h-0">
                  {SKIN_ORDER.filter(
                    (skinId) => !SKINS[skinId].adminExclusive || settings.adminUnlocked
                  ).map((skinId) => {
                    const skinSpec = SKINS[skinId];
                    const isAdminSkin = Boolean(skinSpec.adminExclusive);
                    const isChallengeSkin = Boolean(skinSpec.challengeReward);
                    const isUnlocked = isAdminSkin
                      ? settings.adminUnlocked
                      : !isChallengeSkin || dailyChallenges.unlockedSkins.includes(skinId);
                    const matchingChallenge = dailyChallenges.challenges.find(
                      (c) => c.rewardSkinId === skinId
                    );
                    const display = getSkinDisplay(inspectedWeapon, skinId);
                    const selected = inspectedSkinId === skinId;

                    return (
                      <button
                        key={skinId}
                        type="button"
                        disabled={!isUnlocked}
                        title={
                          isUnlocked
                            ? display.name
                            : matchingChallenge
                              ? `Unlock today: ${matchingChallenge.description}`
                              : 'Unlock via Daily Challenges'
                        }
                        onClick={() => isUnlocked && handleSelectSkin(skinId)}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 border text-left text-xs transition-colors ${
                          !isUnlocked
                            ? 'bg-slate-950/70 border-white/6 text-slate-500 cursor-not-allowed opacity-75'
                            : selected
                              ? isAdminSkin
                                ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white font-semibold cursor-pointer'
                                : 'bg-cyan-500/20 border-cyan-400 text-white font-semibold cursor-pointer'
                              : isAdminSkin
                                ? 'bg-fuchsia-950/35 border-fuchsia-400/40 text-fuchsia-100 hover:border-fuchsia-300 cursor-pointer'
                                : 'bg-slate-900/90 border-white/10 text-slate-300 hover:border-white/30 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-4 h-4 border border-white/30 shrink-0"
                            style={{ background: display.gradient }}
                          />
                          <span className="truncate">{display.name}</span>
                        </div>
                        {!isUnlocked ? (
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        ) : isAdminSkin ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
                        ) : isChallengeSkin ? (
                          <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto grid grid-cols-1 gap-2.5 pr-1 content-start min-h-0">
                  {CHARACTER_SKIN_ORDER.map((cId) => {
                    const cSpec = CHARACTER_SKINS[cId];
                    const isUnlocked =
                      dailyChallenges.unlockedCharacterSkins.includes(cId) ||
                      (cId === 'hyperprism_ascendant' && settings.adminUnlocked);
                    const selected = settings.characterSkin === cId;

                    return (
                      <button
                        key={cId}
                        type="button"
                        disabled={!isUnlocked}
                        title={isUnlocked ? `${cSpec.name} — ${cSpec.title}` : cSpec.unlockHint}
                        onClick={() => isUnlocked && onChangeSettings({ characterSkin: cId })}
                        className={`flex items-center justify-between gap-3 px-3.5 py-3 border text-left text-xs transition-colors ${
                          !isUnlocked
                            ? 'bg-slate-950/70 border-white/6 text-slate-500 cursor-not-allowed opacity-80'
                            : selected
                              ? 'bg-cyan-500/20 border-cyan-400 text-white cursor-pointer'
                              : 'bg-slate-900/90 border-white/10 text-slate-200 hover:border-white/30 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-5 h-5 border border-white/30 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${cSpec.armorHex} 45%, ${cSpec.clothHex} 75%, ${cSpec.accentHex} 100%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm truncate">{cSpec.name}</div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {isUnlocked ? cSpec.title : cSpec.unlockHint}
                            </div>
                          </div>
                        </div>
                        {!isUnlocked ? (
                          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : selected ? (
                          <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                        ) : !cSpec.starter ? (
                          <Award className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Spacious Tactical Abilities [F] */}
          {drawerTab === 'ability' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-0">
              <div className="text-xs text-slate-300 pb-1">
                Select your combat ability for the match. Activate anytime by pressing{' '}
                <span className="font-mono-num font-bold text-cyan-300">[F]</span>.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {POWERUP_ORDER.map((pKey) => {
                  const p = POWERUPS[pKey];
                  const selected = settings.selectedPowerUp === pKey;
                  return (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => onChangeSettings({ selectedPowerUp: pKey })}
                      className={`p-3.5 border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        selected
                          ? 'bg-slate-800/95 text-white'
                          : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                      style={selected ? { borderColor: p.color } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex items-center gap-2 font-display font-bold text-sm"
                          style={{ color: p.color }}
                        >
                          <AbilityIcon type={pKey} className="w-4 h-4 shrink-0" />
                          <span>{p.name}</span>
                        </span>
                        {selected && (
                          <span
                            className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 border shrink-0"
                            style={{ color: p.color, borderColor: `${p.color}88` }}
                          >
                            EQUIPPED
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-300 leading-snug">{p.description}</div>
                      <div className="font-mono-num text-[11px] text-slate-400 pt-1.5 border-t border-white/8">
                        {p.shortDesc} · Cooldown {p.cooldown}s
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Right Subtle Equipped Gun & Operator Plaque (Viewport Stays Clear) */}
        <div className="hidden lg:flex flex-col justify-end items-end pb-2 shrink-0">
          <div className="pointer-events-auto bg-[#0c1220]/88 backdrop-blur-sm border border-white/14 px-4 py-3.5 text-right min-w-[270px] space-y-2">
            <div>
              <div
                className="text-[10px] font-semibold tracking-wider"
                style={{ color: activeCharSkin.accentHex }}
              >
                OPERATOR: {activeCharSkin.name.toUpperCase()} · {activeCharSkin.title.toUpperCase()}
              </div>
              <div className="font-display font-bold text-xl text-white mt-0.5">
                {inspectedSpec.name}
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                {inspectedSpec.category} ·{' '}
                <span style={{ color: inspectedSkinDisplay.accent }} className="font-semibold">
                  {inspectedSkinDisplay.name}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Power-Up [F]:{' '}
                <span className="font-semibold" style={{ color: activePowerUp.color }}>
                  {activePowerUp.name}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onInspectWeapon}
              className={`w-full py-2 px-3 border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                inspectedWeapon === 'hellfire_shotgun'
                  ? 'bg-red-500/20 hover:bg-red-500/35 border-amber-400/60 text-amber-200'
                  : inspectedWeapon === 'abyssal_rifle'
                    ? 'bg-cyan-500/20 hover:bg-cyan-500/35 border-sky-300/60 text-cyan-200'
                    : inspectedWeapon === 'prism_sniper'
                      ? 'bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border-fuchsia-400/60 text-fuchsia-200'
                      : 'bg-slate-800/90 hover:bg-slate-700 border-white/15 text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {inspectedWeapon === 'hellfire_shotgun'
                  ? 'Open Hellfire Interior'
                  : inspectedWeapon === 'abyssal_rifle'
                    ? 'Open Hydro Interior'
                    : inspectedWeapon === 'prism_sniper'
                      ? 'Open Hyperprism Interior'
                      : 'Inspect Held Weapon'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Overlaying Full Armory Browser */}
      {weaponOverlayOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 md:p-8 bg-[#060911]/88 backdrop-blur-sm"
          onClick={() => setWeaponOverlayOpen(false)}
        >
          <div
            className="w-full max-w-6xl max-h-[88vh] bg-[#0c1220] border border-white/18 shadow-2xl flex flex-col min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
              <div>
                <div className="text-xs font-semibold text-cyan-400">Expanded Combat Armory</div>
                <h2 className="font-display font-bold text-2xl text-white">
                  Select {activeSlot === 'primary' ? 'Primary [1]' : 'Secondary [2]'} Weapon
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectSlotTab('primary')}
                  className={`px-3.5 py-2 border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlot === 'primary'
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-white/12 text-slate-300 hover:border-white/30'
                  }`}
                >
                  Primary [1]: {WEAPONS[settings.primaryWeapon].shortName}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSlotTab('secondary')}
                  className={`px-3.5 py-2 border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlot === 'secondary'
                      ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                      : 'bg-slate-900 border-white/12 text-slate-300 hover:border-white/30'
                  }`}
                >
                  Secondary [2]: {WEAPONS[settings.secondaryWeapon].shortName}
                </button>
                <button
                  type="button"
                  onClick={() => setWeaponOverlayOpen(false)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>Done</span>
                </button>
              </div>
            </div>

            <div className="px-6 py-3 border-b border-white/10 bg-slate-900/55 flex flex-wrap items-center gap-2 shrink-0">
              {classTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterClass(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    filterClass === tab.id
                      ? 'bg-slate-700 border-cyan-400/75 text-white'
                      : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 min-h-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredWeapons.map((wId) => {
                  const w = WEAPONS[wId];
                  const isPrimary = settings.primaryWeapon === wId;
                  const isSecondary = settings.secondaryWeapon === wId;
                  const isInspected = inspectedWeapon === wId;
                  const wSkin = getSkinDisplay(
                    wId,
                    settings.weaponSkins[wId] ?? resolveDefaultWeaponSkin(wId)
                  );
                  const dmgText = w.pellets > 1 ? `${w.damage}x${w.pellets}` : `${w.damage}`;

                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => {
                        handleEquipWeapon(wId);
                        setWeaponOverlayOpen(false);
                      }}
                      className={`p-4 border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3.5 ${
                        isPrimary
                          ? 'bg-cyan-500/15 border-cyan-400'
                          : isSecondary
                            ? 'bg-orange-500/15 border-orange-400'
                            : isInspected
                              ? 'bg-slate-800/95 border-white/40'
                              : 'bg-slate-900/85 border-white/10 hover:border-white/35'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-4 h-4 border border-white/30 shrink-0"
                              style={{ background: wSkin.gradient }}
                            />
                            <div className="font-display font-bold text-base text-white truncate">
                              {w.name}
                            </div>
                          </div>
                          <span
                            className="font-mono-num text-[10px] font-bold shrink-0"
                            style={{
                              color: isPrimary
                                ? '#22d3ee'
                                : isSecondary
                                  ? '#fb923c'
                                  : w.accentHex,
                            }}
                          >
                            {isPrimary ? 'PRIMARY' : isSecondary ? 'SECONDARY' : w.weaponClass}
                          </span>
                        </div>

                        <div className="text-xs text-slate-400">
                          {w.category} · <span className="text-slate-300">{wSkin.name}</span>
                        </div>

                        <div className="text-xs text-slate-300">
                          {w.fireMode.toUpperCase()} · Headshot{' '}
                          <span className="font-mono-num font-semibold text-white">
                            {w.headshotMult}x
                          </span>{' '}
                          · Reload{' '}
                          <span className="font-mono-num font-semibold text-white">
                            {w.reloadTime}s
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs text-slate-400">
                        <div>
                          DMG <span className="font-mono-num text-white font-bold">{dmgText}</span>
                        </div>
                        <div>
                          ROF{' '}
                          <span className="font-mono-num text-white font-bold">{w.fireRate}/s</span>
                        </div>
                        <div>
                          MAG{' '}
                          <span className="font-mono-num text-white font-bold">
                            {w.magSize}/{w.range}m
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface LobbyOverlayProps {
  lobby: LobbyState;
  settings: MatchSettings;
  onChangeSettings: (next: Partial<MatchSettings>) => void;
  onOpenLoadout: () => void;
  onVoteMap: (mapId: MapId) => void;
  onRerollMaps: () => void;
  onLaunchNow: () => void;
  onCancelLobby: () => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  lobby,
  settings,
  onChangeSettings,
  onOpenLoadout,
  onVoteMap,
  onRerollMaps,
  onLaunchNow,
  onCancelLobby,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const visibleWeapons = settings.adminUnlocked ? ALL_WEAPONS_ORDER : WEAPON_ORDER;
  const primarySkin = getSkinDisplay(
    settings.primaryWeapon,
    settings.weaponSkins[settings.primaryWeapon] ?? resolveDefaultWeaponSkin(settings.primaryWeapon)
  );
  const totalVotes = lobby.mapVotes.reduce((sum, opt) => sum + opt.votes, 0);
  const winningSpec = MAPS[lobby.winningMap];

  return (
    <div className="fixed inset-0 z-25 flex justify-center p-4 md:p-6 bg-[#080c14]/86 overflow-y-auto">
      <div className="w-full max-w-5xl my-auto bg-[#0c1220] border border-white/15 p-5 md:p-6 shadow-2xl">
        {/* Top Lobby Orchestration Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
              <span className="font-mono-num text-cyan-400 font-bold">ROOM {lobby.lobbyCode}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(lobby.lobbyCode);
                  setCopiedCode(true);
                  window.setTimeout(() => setCopiedCode(false), 1800);
                }}
                className="flex items-center gap-1 px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 border border-white/12 text-[10px] text-slate-200 cursor-pointer"
                title="Copy Room Code to invite players"
              >
                <Copy className="w-3 h-3 text-cyan-400" />
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-semibold border ${
                  lobby.onlineConnected
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-800 border-white/15 text-slate-400'
                }`}
              >
                {lobby.onlineConnected ? 'ONLINE MULTIPLAYER' : 'LOCAL SOLO'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{settings.mode === 'zone_control' ? 'Zone Control' : 'Arena Brawl'}</span>
              <span aria-hidden="true">·</span>
              <span
                className="font-semibold"
                style={{
                  color:
                    DIFFICULTY_PROFILES[lobby.difficulty ?? settings.difficulty]?.color ?? '#38bdf8',
                }}
              >
                {DIFFICULTY_PROFILES[lobby.difficulty ?? settings.difficulty]?.label ?? 'Normal'} Bots
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {Math.floor(settings.durationSeconds / 60)}:
                {(settings.durationSeconds % 60).toString().padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200 font-medium">
                Leading Map:{' '}
                <span style={{ color: winningSpec.accentHex }} className="font-semibold">
                  {winningSpec.name}
                </span>
              </span>
            </div>
            <h2 className="font-display font-bold text-3xl text-white mt-0.5">
              {lobby.roomError
                ? 'Room Join Notice'
                : lobby.phase === 'waiting'
                  ? 'Waiting for Players & Map Vote'
                  : `Deploying to ${winningSpec.name}`}
            </h2>
            {lobby.roomError && (
              <div className="mt-1.5 text-xs text-red-400 font-medium">{lobby.roomError}</div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Auto-Fill Countdown</div>
              <div className="font-mono-num font-bold text-2xl text-orange-400">
                {lobby.phase === 'waiting' ? `${lobby.waitSecondsRemaining}s` : 'DEPLOYING'}
              </div>
            </div>
            <button
              type="button"
              onClick={onCancelLobby}
              className="p-2 bg-slate-800 hover:bg-slate-700 border border-white/12 text-slate-300 cursor-pointer"
              title="Leave Lobby"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 bg-slate-800 overflow-hidden mt-3">
          <div
            className="h-full bg-cyan-400 transition-[width] duration-300"
            style={{
              width: `${
                lobby.phase === 'waiting'
                  ? ((lobby.totalWaitSeconds - lobby.waitSecondsRemaining) / lobby.totalWaitSeconds) * 100
                  : 100
              }%`,
            }}
          />
        </div>

        {/* Live Map Voting Ballot */}
        <div className="mt-4 bg-slate-900/60 border border-white/10 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Vote className="w-4 h-4 text-cyan-400" />
              <span>Map Vote ({totalVotes} Votes Cast · Bots Vote Live)</span>
            </div>
            <button
              type="button"
              disabled={lobby.phase !== 'waiting'}
              onClick={onRerollMaps}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-white/12 text-[11px] font-medium text-slate-200 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reroll Ballot</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {lobby.mapVotes.map((opt) => {
              const map = MAPS[opt.mapId];
              const isPlayerVote = lobby.playerVotedMap === opt.mapId;
              const isWinning = lobby.winningMap === opt.mapId;
              const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

              return (
                <button
                  key={opt.mapId}
                  type="button"
                  disabled={lobby.phase !== 'waiting'}
                  onClick={() => onVoteMap(opt.mapId)}
                  className={`flex flex-col justify-between p-3 border text-left transition-colors cursor-pointer disabled:cursor-default ${
                    isPlayerVote
                      ? 'bg-cyan-500/18 border-cyan-400 text-white'
                      : isWinning
                        ? 'bg-slate-800/95 border-orange-400/65 text-white'
                        : 'bg-slate-950/75 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-4 shrink-0"
                          style={{
                            background: `linear-gradient(180deg, ${map.accentHex} 0%, ${map.secondaryHex} 100%)`,
                          }}
                        />
                        <span className="font-display font-bold text-base truncate">
                          {map.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-cyan-300 shrink-0">
                        {opt.votes}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                      {map.layoutLabel} · {map.subtitle}
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    <div className="h-1 bg-slate-800 overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isPlayerVote ? '#22d3ee' : map.accentHex,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-slate-400 truncate">
                        {opt.voterNames.length > 0 ? opt.voterNames.join(', ') : 'No votes yet'}
                      </span>
                      <span
                        className={`font-semibold shrink-0 ${
                          isPlayerVote
                            ? 'text-cyan-300'
                            : isWinning
                              ? 'text-orange-300'
                              : 'text-slate-500'
                        }`}
                      >
                        {isPlayerVote ? 'Your Vote' : isWinning ? 'Leading' : 'Vote'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-4">
          {/* Lobby Slots Roster */}
          <div className="md:col-span-7">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Match Roster ({lobby.slots.length} Slots)</span>
              <span className="font-mono-num">
                {lobby.humanCount} Player · {lobby.slots.length - lobby.humanCount}{' '}
                {lobby.phase === 'waiting' ? 'Open' : 'AI Bots'}
              </span>
            </div>

            <div className="space-y-1.5">
              {lobby.slots.map((slot) => (
                <div
                  key={slot.slotIndex}
                  className={`flex items-center justify-between px-3 py-2 border text-xs ${
                    slot.status === 'human'
                      ? 'bg-cyan-500/14 border-cyan-400/50 text-white'
                      : slot.status === 'bot'
                        ? 'bg-slate-900/90 border-orange-500/35 text-slate-200'
                        : 'bg-slate-900/50 border-white/8 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num text-slate-500 w-4">
                      {slot.slotIndex + 1}
                    </span>
                    {slot.status === 'human' ? (
                      <User className="w-3.5 h-3.5 text-cyan-400" />
                    ) : slot.status === 'bot' ? (
                      <Bot className="w-3.5 h-3.5 text-orange-400" />
                    ) : (
                      <span className="w-3.5 h-3.5 border border-dashed border-slate-600 inline-block" />
                    )}
                    <span className="font-semibold">{slot.name}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {slot.status !== 'waiting' ? (
                      <>
                        <span className="text-[11px] text-slate-300">
                          {WEAPONS[slot.weapon].shortName}
                        </span>
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                          <Check className="w-3.5 h-3.5" />
                          Ready
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-500">Auto-fills on start</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Loadout Adjustments While Waiting */}
          <div className="md:col-span-5 flex flex-col justify-between bg-slate-900/70 border border-white/10 p-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-xs font-semibold text-slate-300">
                  Quick Primary Swap
                </div>
                <span className="text-[11px] text-cyan-300 truncate">
                  {primarySkin.name}
                </span>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {visibleWeapons.map((wId) => {
                  const w = WEAPONS[wId];
                  const isPrimary = settings.primaryWeapon === wId;
                  const isSecondary = settings.secondaryWeapon === wId;
                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => {
                        if (wId === settings.secondaryWeapon) {
                          onChangeSettings({
                            primaryWeapon: wId,
                            secondaryWeapon: settings.primaryWeapon,
                          });
                        } else {
                          onChangeSettings({ primaryWeapon: wId });
                        }
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 border text-xs transition-colors cursor-pointer ${
                        isPrimary
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : isSecondary
                            ? 'bg-orange-500/12 border-orange-400/60 text-slate-200'
                            : 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-display font-bold truncate">
                        {w.shortName}{' '}
                        <span className="font-sans font-normal text-[10px] text-slate-400">
                          ({w.weaponClass})
                        </span>
                      </span>
                      <span className="font-mono-num text-[10px] shrink-0">
                        {isPrimary ? 'PRIMARY [1]' : isSecondary ? 'SECONDARY [2]' : 'Equip'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/10">
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                  Tactical Ability [F]
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {POWERUP_ORDER.map((pKey) => {
                    const p = POWERUPS[pKey];
                    const selected = settings.selectedPowerUp === pKey;
                    return (
                      <button
                        key={pKey}
                        type="button"
                        onClick={() => onChangeSettings({ selectedPowerUp: pKey })}
                        title={p.description}
                        className={`px-2 py-1 border text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                          selected
                            ? 'bg-slate-800 text-white'
                            : 'bg-slate-950/60 border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                        style={selected ? { borderColor: p.color, color: p.color } : undefined}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/10">
                <DifficultySelector
                  difficulty={lobby.difficulty ?? settings.difficulty}
                  onChange={(difficulty) => onChangeSettings({ difficulty })}
                  disabled={lobby.onlineConnected && !lobby.isHost}
                  compact
                />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={onOpenLoadout}
                className="w-full py-2 bg-cyan-500/18 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Open 3D Loadout & Skins
              </button>
              <button
                type="button"
                onClick={onLaunchNow}
                className="w-full py-3 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Fill AI Bots & Launch Now</span>
              </button>
              <button
                type="button"
                onClick={onCancelLobby}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                Back to Setup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PauseOverlayProps {
  settings: MatchSettings;
  onChangeSettings: (next: Partial<MatchSettings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  settings,
  onChangeSettings,
  onResume,
  onRestart,
  onExit,
}) => {
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-6 bg-[#080c14]/82">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0c1220] border border-white/15 p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display font-bold text-2xl text-white">Settings & Pause</h2>
          </div>
          <button
            type="button"
            onClick={() => onChangeSettings({ muted: !settings.muted })}
            className="p-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="pause-username" className="block text-xs text-slate-300 mb-1.5">
              Operator Username
            </label>
            <input
              id="pause-username"
              type="text"
              maxLength={16}
              value={settings.username}
              onChange={(e) => onChangeSettings({ username: sanitizeUsername(e.target.value) })}
              placeholder="STRIKER"
              className="w-full bg-slate-950 border border-white/15 focus:border-cyan-400 outline-none px-3 py-1.5 text-sm font-display font-bold tracking-wide text-white placeholder:text-slate-600"
            />
          </div>

          <DifficultySelector
            difficulty={settings.difficulty}
            onChange={(difficulty) => onChangeSettings({ difficulty })}
            compact
          />

          <CrosshairCustomizer settings={settings} onChangeSettings={onChangeSettings} />

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Mouse Sensitivity</span>
              <span className="font-mono-num text-cyan-400">{settings.sensitivity.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={2.5}
              step={0.1}
              value={settings.sensitivity}
              onChange={(e) => onChangeSettings({ sensitivity: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Field of View</span>
              <span className="font-mono-num text-cyan-400">{settings.fov}°</span>
            </div>
            <input
              type="range"
              min={68}
              max={100}
              step={2}
              value={settings.fov}
              onChange={(e) => onChangeSettings({ fov: parseInt(e.target.value, 10) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between bg-slate-900/75 border border-white/10 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-white">Aim Assist</div>
              <div className="text-[11px] text-slate-400">
                Subtle tracking & slowdown for players
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSettings({ aimAssist: !settings.aimAssist })}
              className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                settings.aimAssist
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-800 text-slate-300 border-white/12'
              }`}
            >
              {settings.aimAssist ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between bg-slate-900/75 border border-white/10 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-white">Admin</div>
              <div className="text-[11px] text-slate-400">
                {settings.adminUnlocked
                  ? 'Hellfire Reaper X, Hyperprism X1, Leviathan Abyss X & Admin Skins unlocked'
                  : 'Password required'}
              </div>
            </div>
            {settings.adminUnlocked ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-fuchsia-300">
                <ShieldCheck className="w-4 h-4 text-fuchsia-400" />
                Unlocked
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAdminLoginOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border border-fuchsia-400/60 text-fuchsia-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}
          </div>

          {settings.adminUnlocked && (
            <div className="flex items-center justify-between bg-fuchsia-500/10 border border-fuchsia-400/40 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-fuchsia-200">Admin Weapon Aimbot</div>
                <div className="text-[11px] text-slate-300">
                  Hellfire Reaper X, Hyperprism X1 & Abyss X: instant 360° head-lock
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChangeSettings({ adminAimbot: !settings.adminAimbot })}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  settings.adminAimbot
                    ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-300'
                    : 'bg-slate-800 text-slate-300 border-white/12'
                }`}
              >
                {settings.adminAimbot ? 'Crazy On' : 'Off'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-base cursor-pointer transition-colors"
          >
            Resume Match
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-sm font-medium cursor-pointer transition-colors"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onExit}
              className="py-2 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-sm font-medium cursor-pointer transition-colors"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>

      {adminLoginOpen && (
        <AdminLoginModal
          onClose={() => setAdminLoginOpen(false)}
          onSuccess={() => {
            onChangeSettings({
              adminUnlocked: true,
              primaryWeapon: 'hellfire_shotgun',
              secondaryWeapon: 'abyssal_rifle',
              characterSkin: 'hyperprism_ascendant',
              weaponSkins: {
                ...settings.weaponSkins,
                prism_sniper: 'singularity_prism',
                hellfire_shotgun: 'infernal_devil',
                abyssal_rifle: 'abyssal_tide',
              },
            });
            setAdminLoginOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface EndMatchOverlayProps {
  hud: HudSnapshot;
  dailyChallenges: DailyChallengeState;
  onPlayAgain: () => void;
  onVoteNextMap: () => void;
  onMainMenu: () => void;
}

export const EndMatchOverlay: React.FC<EndMatchOverlayProps> = ({
  hud,
  dailyChallenges,
  onPlayAgain,
  onVoteNextMap,
  onMainMenu,
}) => {
  const playerRank = hud.leaderboard.findIndex((c) => c.isPlayer) + 1;
  const playerStats = hud.leaderboard.find((c) => c.isPlayer);
  const accuracy =
    hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#080c14]/88">
      <div className="w-full max-w-3xl bg-[#0c1220] border border-white/15 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Trophy
              className={`w-8 h-8 ${playerRank === 1 ? 'text-amber-400' : 'text-cyan-400'}`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-400">
                Match Complete · {hud.mode === 'zone_control' ? 'Zone Control' : 'Arena Brawl'} ·{' '}
                <span className="text-cyan-300">{hud.mapName}</span>
              </div>
              <h2 className="font-display font-bold text-3xl text-white">
                {playerRank === 1 ? 'Victory — 1st Place' : `Finished #${playerRank}`}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-5 text-right">
            <div>
              <div className="text-[11px] text-slate-400">Accuracy</div>
              <div className="font-mono-num font-bold text-lg text-cyan-400">{accuracy}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Best Streak</div>
              <div className="font-mono-num font-bold text-lg text-orange-400">
                {hud.bestStreak}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Damage</div>
              <div className="font-mono-num font-bold text-lg text-white">
                {playerStats?.damageDealt ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Standings Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Combatant</th>
                <th className="py-2 px-3 text-right">Kills</th>
                <th className="py-2 px-3 text-right">Deaths</th>
                <th className="py-2 px-3 text-right">K/D</th>
                <th className="py-2 px-3 text-right">Damage</th>
                <th className="py-2 pl-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {hud.leaderboard.map((c, idx) => {
                const kd = c.deaths > 0 ? (c.kills / c.deaths).toFixed(2) : c.kills.toFixed(2);
                return (
                  <tr
                    key={c.id}
                    className={c.isPlayer ? 'bg-cyan-500/15 text-white font-semibold' : 'text-slate-300'}
                  >
                    <td className="py-2.5 pr-3 font-mono-num text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5" style={{ backgroundColor: c.color }} />
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{c.kills}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-400">
                      {c.deaths}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{kd}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-300">
                      {c.damageDealt}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono-num font-bold text-amber-400">
                      {c.score}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Daily Challenges Summary */}
        <div className="mt-5 bg-slate-900/70 border border-amber-400/30 p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Award className="w-4 h-4" />
              <span>Daily Challenges Progress</span>
            </div>
            <span className="font-mono-num text-[11px] text-slate-400">
              {dailyChallenges.challenges.filter((c) => c.completed).length}/3 Daily ·{' '}
              {dailyChallenges.unlockedCharacterSkins.length}/6 Operator Skins
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {dailyChallenges.challenges.map((ch) => {
              const skin = SKINS[ch.rewardSkinId];
              const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
              return (
                <div
                  key={ch.id}
                  className={`p-2.5 border ${
                    ch.completed
                      ? 'bg-emerald-500/12 border-emerald-400/50'
                      : 'bg-slate-950/75 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white truncate">{ch.description}</span>
                    <span className="font-mono-num text-[11px] text-amber-300 shrink-0">
                      {ch.completed ? 'UNLOCKED' : `${ch.progress}/${ch.target}`}
                    </span>
                  </div>
                  <div className="h-1 bg-slate-800 mt-1.5 overflow-hidden">
                    <div
                      className={`h-full ${ch.completed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-300">
                    <span
                      className="w-2.5 h-2.5 border border-white/30 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${skin.primaryHex} 45%, ${skin.accentHex} 100%)`,
                      }}
                    />
                    <span className="truncate">Reward: {skin.name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onMainMenu}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-white/12 text-slate-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Change Setup
          </button>
          <button
            type="button"
            onClick={onVoteNextMap}
            className="px-5 py-2.5 bg-cyan-500/18 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 font-display font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Vote className="w-4 h-4" />
            <span>Vote Next Map</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-6 py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
