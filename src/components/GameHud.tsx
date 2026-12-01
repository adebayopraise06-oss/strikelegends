import React from 'react';
import {
  Crosshair,
  Flame,
  HeartPulse,
  Pause,
  Shield,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { CrosshairShape, HudSnapshot, WEAPONS } from '../game/types';

export interface CrosshairReticleProps {
  shape: CrosshairShape;
  color: string;
  size: number;
  spread?: number;
}

export const CrosshairReticle: React.FC<CrosshairReticleProps> = ({
  shape,
  color,
  size,
  spread = 10,
}) => {
  const s = Math.max(0.6, Math.min(2.0, size));
  const tickLen = Math.round(10 * s);
  const tickThick = Math.max(1.5, Math.round(2 * s * 10) / 10);
  const dotSize = Math.max(3, Math.round(4 * s));
  const gap = Math.round(spread * (0.75 + s * 0.25));
  const shadow = '0 0 3px rgba(0, 0, 0, 0.95)';

  if (shape === 'dot') {
    return (
      <div
        className="rounded-full"
        style={{
          width: `${Math.max(4, Math.round(5.5 * s))}px`,
          height: `${Math.max(4, Math.round(5.5 * s))}px`,
          backgroundColor: color,
          boxShadow: `0 0 4px rgba(0,0,0,0.95), 0 0 6px ${color}66`,
        }}
      />
    );
  }

  if (shape === 'circle') {
    const ringSize = Math.round((18 + spread * 0.75) * s);
    return (
      <div className="relative flex items-center justify-center">
        <div
          className="rounded-full"
          style={{
            width: `${dotSize}px`,
            height: `${dotSize}px`,
            backgroundColor: color,
            boxShadow: shadow,
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            border: `${tickThick}px solid ${color}`,
            opacity: 0.9,
            boxShadow: shadow,
          }}
        />
      </div>
    );
  }

  if (shape === 'chevron') {
    const svgW = Math.round(32 * s);
    return (
      <div className="relative flex items-center justify-center">
        <svg
          width={svgW}
          height={svgW}
          viewBox="0 0 32 32"
          style={{ filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.95))' }}
        >
          <polyline
            points="7,21 16,12 25,21"
            fill="none"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="1.6" fill={color} />
        </svg>
      </div>
    );
  }

  // 'cross' or 't_cross'
  return (
    <div className="relative flex items-center justify-center">
      <div
        className="rounded-full"
        style={{
          width: `${dotSize}px`,
          height: `${dotSize}px`,
          backgroundColor: color,
          boxShadow: shadow,
        }}
      />
      {shape === 'cross' && (
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            width: `${tickThick}px`,
            height: `${tickLen}px`,
            bottom: `${gap}px`,
            backgroundColor: color,
            boxShadow: shadow,
          }}
        />
      )}
      <div
        className="absolute left-1/2 -translate-x-1/2"
        style={{
          width: `${tickThick}px`,
          height: `${tickLen}px`,
          top: `${gap}px`,
          backgroundColor: color,
          boxShadow: shadow,
        }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2"
        style={{
          height: `${tickThick}px`,
          width: `${tickLen}px`,
          right: `${gap}px`,
          backgroundColor: color,
          boxShadow: shadow,
        }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2"
        style={{
          height: `${tickThick}px`,
          width: `${tickLen}px`,
          left: `${gap}px`,
          backgroundColor: color,
          boxShadow: shadow,
        }}
      />
    </div>
  );
};

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  crosshairShape: CrosshairShape;
  crosshairColor: string;
  crosshairSize: number;
  onToggleMute: () => void;
  onPause: () => void;
  onRequestLock: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  crosshairShape,
  crosshairColor,
  crosshairSize,
  onToggleMute,
  onPause,
  onRequestLock,
}) => {
  const spec = WEAPONS[hud.currentWeapon];
  const currentAmmo = hud.ammo[hud.currentWeapon];
  const lowAmmo = currentAmmo <= Math.ceil(spec.magSize * 0.25);

  const hitColor =
    hud.hitmarkerType === 'kill'
      ? '#ef4444'
      : hud.hitmarkerType === 'head'
        ? '#fbbf24'
        : hud.hitmarkerType === 'shield'
          ? '#34d399'
          : '#f8fafc';

  const hitOpacity =
    hud.hitmarkerType !== 'none' ? Math.max(0, 1 - Math.pow(hud.hitmarkerAge / 0.26, 1.5)) : 0;
  const hitScale =
    hud.hitmarkerType !== 'none'
      ? (hud.hitmarkerType === 'kill' ? 1.18 : hud.hitmarkerType === 'head' ? 1.1 : 1.0) *
        (1 + Math.max(0, 1 - hud.hitmarkerAge / 0.08) * 0.35)
      : 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {/* Damage Vignette */}
      {hud.damageFlash > 0.01 && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={{
            opacity: hud.damageFlash * 0.55,
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(239, 68, 68, 0.72) 100%)',
          }}
        />
      )}

      {/* Directional Damage Indicator */}
      {hud.damageFlash > 0.05 && hud.damageAngle !== null && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56"
          style={{
            transform: `translate(-50%, -50%) rotate(${hud.damageAngle}rad)`,
            opacity: hud.damageFlash,
          }}
        >
          <div className="mx-auto w-14 h-2.5 bg-red-500 rounded-sm shadow-[0_0_12px_rgba(239,68,68,0.9)]" />
        </div>
      )}

      {/* Subtle Sprint / Slide / Wall-Run Edge Speed Lines */}
      {(hud.isSliding || hud.isSprinting || hud.isWallRunning) && hud.alive && (
        <div
          className="absolute inset-0"
          style={{
            opacity: hud.isWallRunning || hud.isSliding ? 0.36 : 0.18,
            background:
              'radial-gradient(circle at center, transparent 62%, rgba(56, 189, 248, 0.38) 100%)',
          }}
        />
      )}

      {/* World-Projected Enemy Health Indicators */}
      {hud.enemyIndicators.map((enemy) => (
        <div
          key={enemy.id}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
          style={{ left: `${enemy.x}px`, top: `${enemy.y}px` }}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            <span style={{ color: enemy.color }}>{enemy.name}</span>
            <span className="font-mono-num text-slate-300 text-[10px]">{enemy.distance}m</span>
          </div>
          <div className="mt-0.5 w-14 h-1.5 bg-black/75 border border-white/20 overflow-hidden">
            <div
              className="h-full bg-red-500 transition-[width] duration-75"
              style={{ width: `${Math.max(0, (enemy.health / enemy.maxHealth) * 100)}%` }}
            />
          </div>
          {enemy.shield > 0 && (
            <div className="mt-0.5 w-14 h-1 bg-black/75 overflow-hidden">
              <div
                className="h-full bg-emerald-400"
                style={{ width: `${Math.min(100, (enemy.shield / 75) * 100)}%` }}
              />
            </div>
          )}
        </div>
      ))}

      {/* Floating Damage Numbers */}
      {hud.damageMarkers.map((dm) => (
        <div
          key={dm.id}
          className="absolute -translate-x-1/2 -translate-y-1/2 font-mono-num font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
          style={{
            left: `${dm.x}px`,
            top: `${dm.y - dm.age * 28}px`,
            opacity: Math.max(0, 1 - dm.age / 0.75),
            color: dm.headshot ? '#fbbf24' : dm.shielded ? '#34d399' : '#f8fafc',
            fontSize: dm.headshot ? '20px' : '15px',
          }}
        >
          {dm.amount}
        </div>
      ))}

      {/* TOP-LEFT: Compact Live Standings */}
      <div className="absolute top-4 left-4 w-56 bg-[#0a0e17]/82 border border-white/12 p-3">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 pb-1.5 mb-1.5 border-b border-white/10">
          <span>Standings</span>
          <span className="font-mono-num">K / PTS</span>
        </div>
        <div className="space-y-1">
          {hud.leaderboard.slice(0, 4).map((c, idx) => (
            <div
              key={c.id}
              className={`flex items-center justify-between text-xs px-1.5 py-1 ${
                c.isPlayer ? 'bg-cyan-500/18 text-white font-semibold' : 'text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <span className="font-mono-num text-slate-500 w-3">{idx + 1}</span>
                <span
                  className="w-2 h-2 shrink-0"
                  style={{ backgroundColor: c.color }}
                />
                <span className="truncate">{c.name}</span>
              </div>
              <div className="font-mono-num text-[11px] shrink-0">
                <span className="text-slate-400 mr-2">{c.kills}</span>
                <span className="text-white font-bold">{c.score}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* TOP-CENTER: Match Timer & Active Objective */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-5 bg-[#0a0e17]/86 border border-white/15 px-5 py-2">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-medium text-slate-400">Your Score</span>
            <span className="font-display font-bold text-xl text-cyan-400 tabular-nums leading-none">
              {hud.leaderboard.find((c) => c.isPlayer)?.score ?? 0}
            </span>
          </div>

          <div className="h-7 w-px bg-white/12" />

          <div className="flex flex-col items-center min-w-[110px]">
            <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
              {hud.mode === 'zone_control' ? 'Zone Control' : 'Arena Brawl'} · {hud.mapName}
            </span>
            <span
              className={`font-mono-num font-bold text-2xl leading-none ${
                hud.timeRemaining <= 15 ? 'text-red-400' : 'text-white'
              }`}
            >
              {formatTime(hud.timeRemaining)}
            </span>
          </div>

          <div className="h-7 w-px bg-white/12" />

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-medium text-slate-400">Leader</span>
            <span className="font-display font-bold text-xl text-orange-400 tabular-nums leading-none">
              {hud.leaderboard[0]?.score ?? 0}
            </span>
          </div>
        </div>

        {/* Active Control Zone Bar */}
        {hud.zoneStatus.active && (
          <div className="flex items-center gap-3 bg-[#0a0e17]/82 border border-white/12 px-4 py-1 text-xs">
            <span className="font-semibold text-white">{hud.zoneStatus.label}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span
              className={`font-semibold ${
                hud.zoneStatus.contested
                  ? 'text-amber-400'
                  : hud.zoneStatus.holderIsPlayer
                    ? 'text-emerald-400'
                    : hud.zoneStatus.holderName
                      ? 'text-red-400'
                      : 'text-cyan-400'
              }`}
            >
              {hud.zoneStatus.contested
                ? 'Contested'
                : hud.zoneStatus.holderIsPlayer
                  ? 'Controlled (+15/s)'
                  : hud.zoneStatus.holderName
                    ? `Held by ${hud.zoneStatus.holderName}`
                    : 'Open'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num text-slate-400">
              Shift {Math.ceil(hud.zoneStatus.rotateTimer)}s
            </span>
          </div>
        )}

        {/* Pointer Lock / Pause Prompt when unlocked */}
        {!hud.pointerLocked && hud.alive && (
          <button
            type="button"
            onClick={onRequestLock}
            className="pointer-events-auto mt-1 bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-xs px-4 py-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            Click Viewport to Lock Aim (ESC or P to Pause)
          </button>
        )}
      </div>

      {/* TOP-RIGHT: Quick Utility Controls & Live Kill Feed */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="bg-[#0a0e17]/82 hover:bg-slate-800 border border-white/12 text-slate-200 p-2 transition-colors cursor-pointer"
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="bg-[#0a0e17]/82 hover:bg-slate-800 border border-white/12 text-slate-200 px-3 py-2 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
        </div>

        <div className="flex flex-col items-end gap-1.5 mt-1">
          {hud.killFeed.map((item) => {
            const isDevilKill =
              item.weaponId === 'hellfire_shotgun' || item.weaponName === 'Hellfire SG';
            const isPrismKill =
              item.weaponId === 'prism_sniper' || item.weaponName === 'Hyperprism';
            const isAbyssKill =
              item.weaponId === 'abyssal_rifle' || item.weaponName === 'Abyss X';

            if (isDevilKill) {
              return (
                <div
                  key={item.id}
                  className="relative flex items-center gap-2.5 pl-3 pr-3.5 py-1.5 text-xs border border-red-500/85 overflow-hidden"
                  style={{
                    background:
                      'linear-gradient(95deg, #050203 0%, #190307 48%, #36070f 85%, #4b0a14 100%)',
                    boxShadow:
                      '0 0 18px rgba(220, 38, 38, 0.45), inset 0 0 12px rgba(153, 27, 27, 0.4)',
                  }}
                >
                  {/* Left Red-Gold Devil Prestige Edge Accent */}
                  <span
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{
                      background: 'linear-gradient(180deg, #fbbf24 0%, #ef4444 55%, #7f1d1d 100%)',
                    }}
                  />
                  {/* Inline SVG Devil Crown / Horn Prestige Emblem */}
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 shrink-0 text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.85)]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M4 5c0 4.5 2.4 7.5 4.5 8.8L7 19l5-2.6L17 19l-1.5-5.2C17.6 12.5 20 9.5 20 5c-1.8 2.4-3.7 3.7-5.5 4.2L12 5.5 9.5 9.2C7.7 8.7 5.8 7.4 4 5z" />
                  </svg>
                  <span className="font-display font-bold tracking-wide text-amber-300">
                    {item.killerName}
                  </span>
                  <span className="px-1.5 py-0.5 bg-black/75 border border-red-500/75 text-red-400 font-mono-num font-bold text-[10px] tracking-wider uppercase">
                    HELLFIRE{item.headshot ? ' · HS' : ''}
                  </span>
                  <span className={item.victimIsPlayer ? 'text-red-300 font-bold' : 'text-red-100 font-semibold'}>
                    {item.victimName}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 px-3 py-1 text-xs border ${
                  isPrismKill
                    ? 'bg-[#0e081a]/88 border-fuchsia-400/55'
                    : isAbyssKill
                      ? 'bg-[#061320]/88 border-cyan-400/55'
                      : 'bg-[#0a0e17]/82 border-white/10'
                }`}
              >
                <span className={item.killerIsPlayer ? 'text-cyan-400 font-bold' : 'text-slate-200 font-medium'}>
                  {item.killerName}
                </span>
                <span
                  className={`font-mono-num text-[11px] ${
                    isPrismKill
                      ? 'text-fuchsia-300'
                      : isAbyssKill
                        ? 'text-cyan-300'
                        : 'text-slate-500'
                  }`}
                >
                  [{item.weaponName}{item.headshot ? ' HS' : ''}]
                </span>
                <span className={item.victimIsPlayer ? 'text-red-400 font-bold' : 'text-slate-300 font-medium'}>
                  {item.victimName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* PRESTIGE, ASSAULT RIFLE & SNIPER SCOPE OVERLAY */}
      {hud.alive &&
        hud.isAds &&
        (hud.currentWeapon === 'hellfire_shotgun' ||
          hud.currentWeapon === 'prism_sniper' ||
          hud.currentWeapon === 'abyssal_rifle' ||
          spec.weaponClass === 'Sniper' ||
          spec.weaponClass === 'Rifle') &&
        (() => {
          const isHellfire = hud.currentWeapon === 'hellfire_shotgun';
          const isPrism = hud.currentWeapon === 'prism_sniper';
          const isAbyss = hud.currentWeapon === 'abyssal_rifle';
          const isRifle = spec.weaponClass === 'Rifle';
          const isPrestigeAdmin = isHellfire || isPrism || isAbyss;

          const rifleThemes: Record<
            string,
            {
              primary: string;
              secondary: string;
              glow: string;
              border: string;
              title: string;
              badgeBorder: string;
              badgeText: string;
            }
          > = {
            rail_carbine: {
              primary: 'rgba(34, 211, 238, 0.92)',
              secondary: 'rgba(59, 130, 246, 0.85)',
              glow: '0 0 28px rgba(34, 211, 238, 0.25), inset 0 0 22px rgba(37, 99, 235, 0.2)',
              border: 'rgba(34, 211, 238, 0.65)',
              title: 'AEGIS RAIL CARBINE · 140M ELECTROMAGNETIC OPTIC',
              badgeBorder: 'border-cyan-400/55 text-cyan-200 bg-[#061224]/88',
              badgeText: 'border-blue-400/50 text-cyan-300 bg-[#061224]/88',
            },
            valkyrie_ar: {
              primary: 'rgba(251, 191, 36, 0.92)',
              secondary: 'rgba(245, 158, 11, 0.8)',
              glow: '0 0 26px rgba(245, 158, 11, 0.24), inset 0 0 20px rgba(217, 119, 6, 0.18)',
              border: 'rgba(251, 191, 36, 0.62)',
              title: 'VALKYRIE ASSAULT-7 · 125M TACTICAL ACOG',
              badgeBorder: 'border-amber-400/55 text-amber-200 bg-[#140e06]/88',
              badgeText: 'border-amber-500/50 text-amber-300 bg-[#140e06]/88',
            },
            ronin_rifle: {
              primary: 'rgba(244, 114, 182, 0.92)',
              secondary: 'rgba(225, 29, 72, 0.85)',
              glow: '0 0 28px rgba(244, 63, 94, 0.28), inset 0 0 22px rgba(190, 18, 60, 0.22)',
              border: 'rgba(244, 114, 182, 0.65)',
              title: 'RONIN KATANA-RIFLE · 135M SAKURA REFLEX',
              badgeBorder: 'border-rose-400/55 text-rose-200 bg-[#16060d]/88',
              badgeText: 'border-pink-400/50 text-pink-300 bg-[#16060d]/88',
            },
            apex_laser: {
              primary: 'rgba(232, 121, 249, 0.92)',
              secondary: 'rgba(168, 85, 247, 0.85)',
              glow: '0 0 28px rgba(192, 132, 252, 0.28), inset 0 0 22px rgba(109, 40, 217, 0.22)',
              border: 'rgba(232, 121, 249, 0.65)',
              title: 'APEX BEAM CARBINE · 130M ULTRAVIOLET OPTIC',
              badgeBorder: 'border-fuchsia-400/55 text-fuchsia-200 bg-[#10061c]/88',
              badgeText: 'border-purple-400/50 text-fuchsia-300 bg-[#10061c]/88',
            },
          };
          const rifleTheme = rifleThemes[hud.currentWeapon] || rifleThemes.rail_carbine;

          const primaryColor = isHellfire
            ? 'rgba(251, 191, 36, 0.92)'
            : isPrism
              ? 'rgba(232, 121, 249, 0.88)'
              : isAbyss
                ? 'rgba(34, 211, 238, 0.96)'
                : isRifle
                  ? rifleTheme.primary
                  : 'rgba(56, 189, 248, 0.78)';
          const accentColor = isHellfire
            ? 'rgba(239, 68, 68, 0.92)'
            : isPrism
              ? 'rgba(34, 211, 238, 0.85)'
              : isAbyss
                ? 'rgba(125, 211, 252, 0.95)'
                : isRifle
                  ? rifleTheme.secondary
                  : 'rgba(125, 211, 252, 0.65)';
          const bezelGlow = isHellfire
            ? '0 0 42px rgba(245, 158, 11, 0.28), inset 0 0 36px rgba(185, 28, 28, 0.34)'
            : isPrism
              ? '0 0 40px rgba(34, 211, 238, 0.28), 0 0 26px rgba(232, 121, 249, 0.26), inset 0 0 28px rgba(56, 189, 248, 0.16)'
              : isAbyss
                ? '0 0 56px rgba(6, 182, 212, 0.42), 0 0 24px rgba(56, 189, 248, 0.36), inset 0 0 44px rgba(2, 132, 199, 0.32)'
                : isRifle
                  ? rifleTheme.glow
                  : '0 0 22px rgba(56, 189, 248, 0.22)';

          const scopeSizeClass = isAbyss
            ? 'w-[min(80vh,80vw)] h-[min(80vh,80vw)]'
            : isRifle
              ? 'w-[min(66vh,66vw)] h-[min(66vh,66vw)]'
              : 'w-[min(74vh,74vw)] h-[min(74vh,74vw)]';

          return (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: isHellfire
                  ? 'radial-gradient(circle at center, rgba(220, 38, 38, 0.03) 0%, transparent 31%, rgba(28, 8, 8, 0.55) 36%, rgba(8, 5, 10, 0.9) 46%, rgba(3, 3, 6, 0.985) 60%)'
                  : isPrism
                    ? 'radial-gradient(circle at center, rgba(56, 189, 248, 0.02) 0%, transparent 33%, rgba(12, 10, 26, 0.65) 40%, rgba(5, 7, 14, 0.95) 52%, rgba(2, 4, 9, 0.985) 64%)'
                    : isAbyss
                      ? 'radial-gradient(circle at center, rgba(6, 182, 212, 0.03) 0%, rgba(14, 165, 233, 0.04) 26%, rgba(8, 145, 178, 0.2) 34%, rgba(4, 34, 62, 0.72) 41%, rgba(2, 14, 30, 0.94) 51%, rgba(1, 5, 14, 0.985) 64%)'
                      : isRifle
                        ? 'radial-gradient(circle at center, transparent 32%, rgba(8, 13, 24, 0.55) 42%, rgba(4, 7, 14, 0.88) 58%, rgba(2, 4, 9, 0.96) 72%)'
                        : 'radial-gradient(circle at center, transparent 34%, rgba(10, 14, 23, 0.74) 44%, rgba(4, 6, 12, 0.97) 62%)',
              }}
            >
              {/* Outer Machined Optic Bezel */}
              <div
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${scopeSizeClass} rounded-full`}
                style={{
                  border: isHellfire
                    ? '2px solid rgba(245, 158, 11, 0.68)'
                    : isPrism || isAbyss
                      ? '2px solid transparent'
                      : isRifle
                        ? `1.5px solid ${rifleTheme.border}`
                        : `1.5px solid ${primaryColor}`,
                  boxShadow: bezelGlow,
                }}
              >
                {/* ABYSSAL WATER-THEMED MULTI-RING SONAR & CAUSTIC BEZEL */}
                {isAbyss && (
                  <>
                    {/* Outer Bioluminescent Aqua-Sapphire Chromatic Ring */}
                    <div
                      className="absolute -inset-[2px] rounded-full opacity-95"
                      style={{
                        background:
                          'conic-gradient(from 0deg, #06b6d4, #38bdf8, #0284c7, #14b8a6, #a5f3fc, #0ea5e9, #06b6d4)',
                        WebkitMaskImage:
                          'radial-gradient(circle at center, transparent 69.0%, black 69.4%, black 71.1%, transparent 71.3%)',
                        maskImage:
                          'radial-gradient(circle at center, transparent 69.0%, black 69.4%, black 71.1%, transparent 71.3%)',
                      }}
                    />
                    {/* Graduated Hydro-Sonar Azimuth Degree Dial */}
                    <div
                      className="absolute inset-2 rounded-full opacity-90"
                      style={{
                        background:
                          'conic-gradient(from 15deg, #22d3ee, #7dd3fc, #2dd4bf, #38bdf8, #0284c7, #67e8f9, #22d3ee)',
                        WebkitMaskImage:
                          'repeating-conic-gradient(from -1deg, black 0deg 1.1deg, transparent 1.1deg 7.5deg), radial-gradient(circle at center, transparent 64.5%, black 65%, black 68.2%, transparent 68.7%)',
                        WebkitMaskComposite: 'source-in',
                        maskImage:
                          'repeating-conic-gradient(from -1deg, black 0deg 1.1deg, transparent 1.1deg 7.5deg), radial-gradient(circle at center, transparent 64.5%, black 65%, black 68.2%, transparent 68.7%)',
                        maskComposite: 'intersect',
                      }}
                    />
                    {/* Inner Hydro Caustic Refraction Halo */}
                    <div
                      className="absolute inset-5 rounded-full pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle at center, transparent 58%, rgba(34, 211, 238, 0.08) 74%, rgba(56, 189, 248, 0.22) 90%, rgba(103, 232, 249, 0.34) 100%)',
                        border: '1px solid rgba(103, 232, 249, 0.45)',
                      }}
                    />
                  </>
                )}

                {isPrism && (
                  <>
                    {/* Outer Sleek Rainbow Chromatic Ring */}
                    <div
                      className="absolute -inset-[2px] rounded-full opacity-95"
                      style={{
                        background:
                          'conic-gradient(from 0deg, #ef4444, #f97316, #eab308, #22c55e, #06b6d4, #6366f1, #d946ef, #ef4444)',
                        WebkitMaskImage:
                          'radial-gradient(circle at center, transparent 69.2%, black 69.5%, black 71%, transparent 71.2%)',
                        maskImage:
                          'radial-gradient(circle at center, transparent 69.2%, black 69.5%, black 71%, transparent 71.2%)',
                      }}
                    />
                    {/* Rainbow Degree Tick Dial */}
                    <div
                      className="absolute inset-2 rounded-full opacity-85"
                      style={{
                        background:
                          'conic-gradient(from 20deg, #ef4444, #f59e0b, #10b981, #06b6d4, #8b5cf6, #ec4899, #ef4444)',
                        WebkitMaskImage:
                          'repeating-conic-gradient(from -1.5deg, black 0deg 1.3deg, transparent 1.3deg 10deg), radial-gradient(circle at center, transparent 65%, black 65.5%, black 68%, transparent 68.5%)',
                        WebkitMaskComposite: 'source-in',
                        maskImage:
                          'repeating-conic-gradient(from -1.5deg, black 0deg 1.3deg, transparent 1.3deg 10deg), radial-gradient(circle at center, transparent 65%, black 65.5%, black 68%, transparent 68.5%)',
                        maskComposite: 'intersect',
                      }}
                    />
                  </>
                )}

                {isHellfire && (
                  <div
                    className="absolute inset-1.5 rounded-full opacity-75"
                    style={{
                      background:
                        'repeating-conic-gradient(from -2deg, rgba(251, 191, 36, 0.62) 0deg 1.4deg, transparent 1.4deg 10deg)',
                      WebkitMaskImage:
                        'radial-gradient(circle at center, transparent 67.5%, black 68%, black 70.5%, transparent 71%)',
                      maskImage:
                        'radial-gradient(circle at center, transparent 67.5%, black 68%, black 70.5%, transparent 71%)',
                    }}
                  />
                )}

                {isRifle && (
                  <div
                    className="absolute inset-1.5 rounded-full opacity-70"
                    style={{
                      background: `repeating-conic-gradient(from -1.5deg, ${rifleTheme.primary} 0deg 1deg, transparent 1deg 15deg)`,
                      WebkitMaskImage:
                        'radial-gradient(circle at center, transparent 67.8%, black 68.2%, black 70.4%, transparent 70.8%)',
                      maskImage:
                        'radial-gradient(circle at center, transparent 67.8%, black 68.2%, black 70.4%, transparent 70.8%)',
                    }}
                  />
                )}

                {/* Inner Optical Lens Ring */}
                <div
                  className="absolute inset-4 rounded-full border"
                  style={{
                    borderColor: isHellfire
                      ? 'rgba(239, 68, 68, 0.5)'
                      : isPrism
                        ? 'rgba(56, 189, 248, 0.42)'
                        : isAbyss
                          ? 'rgba(34, 211, 238, 0.65)'
                          : isRifle
                            ? rifleTheme.border
                            : 'rgba(56, 189, 248, 0.3)',
                  }}
                />

                {/* Precision SVG Ballistic / Hydro-Sonar / Tactical Rifle Reticle */}
                <svg
                  viewBox="0 0 400 400"
                  className="absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  {isPrism && (
                    <defs>
                      <linearGradient id="prism-rainbow-scope" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#ef4444" />
                        <stop offset="22%" stopColor="#f59e0b" />
                        <stop offset="44%" stopColor="#22c55e" />
                        <stop offset="68%" stopColor="#06b6d4" />
                        <stop offset="86%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                      <linearGradient id="prism-rainbow-cross" x1="100%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="35%" stopColor="#a855f7" />
                        <stop offset="70%" stopColor="#f43f5e" />
                        <stop offset="100%" stopColor="#facc15" />
                      </linearGradient>
                    </defs>
                  )}

                  {isAbyss && (
                    <defs>
                      <linearGradient id="abyss-hydro-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#a5f3fc" />
                        <stop offset="32%" stopColor="#22d3ee" />
                        <stop offset="68%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#2dd4bf" />
                      </linearGradient>
                      <linearGradient id="abyss-trident-grad" x1="0%" y1="100%" x2="0%" y2="0%">
                        <stop offset="0%" stopColor="#0284c7" />
                        <stop offset="55%" stopColor="#22d3ee" />
                        <stop offset="100%" stopColor="#ecfeff" />
                      </linearGradient>
                      <radialGradient id="abyss-sonar-glow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="rgba(165, 243, 252, 0.22)" />
                        <stop offset="55%" stopColor="rgba(6, 182, 212, 0.08)" />
                        <stop offset="100%" stopColor="rgba(2, 132, 199, 0)" />
                      </radialGradient>
                    </defs>
                  )}

                  {/* ABYSSAL CRAZY WATER-THEMED OPTIC LAYERS */}
                  {isAbyss && (
                    <g>
                      <circle cx="200" cy="200" r="158" fill="url(#abyss-sonar-glow)" />
                      {/* Flowing Sinusoidal Water Wave Crests (Top & Bottom Lens) */}
                      <path
                        d="M 66 96 Q 110 78 155 96 T 245 96 T 334 96"
                        fill="none"
                        stroke="url(#abyss-hydro-grad)"
                        strokeWidth="1.7"
                        opacity="0.72"
                      />
                      <path
                        d="M 82 108 Q 124 94 166 108 T 234 108 T 318 108"
                        fill="none"
                        stroke="#67e8f9"
                        strokeWidth="1"
                        strokeDasharray="5 4"
                        opacity="0.55"
                      />
                      <path
                        d="M 66 304 Q 110 322 155 304 T 245 304 T 334 304"
                        fill="none"
                        stroke="url(#abyss-hydro-grad)"
                        strokeWidth="1.7"
                        opacity="0.72"
                      />
                      <path
                        d="M 82 292 Q 124 306 166 292 T 234 292 T 318 292"
                        fill="none"
                        stroke="#67e8f9"
                        strokeWidth="1"
                        strokeDasharray="5 4"
                        opacity="0.55"
                      />

                      {/* Left & Right Hydrostatic Depth Pressure Gauges */}
                      <g stroke="#22d3ee" strokeWidth="1.3" opacity="0.82">
                        <path d="M 64 148 A 145 145 0 0 0 64 252" fill="none" strokeWidth="2.2" />
                        <path d="M 336 148 A 145 145 0 0 1 336 252" fill="none" strokeWidth="2.2" />
                        {[158, 172, 186, 200, 214, 228, 242].map((yPos, idx) => (
                          <React.Fragment key={yPos}>
                            <line
                              x1={idx === 3 ? 52 : 57}
                              y1={yPos}
                              x2={68}
                              y2={yPos}
                              stroke={idx === 3 ? '#ecfeff' : '#38bdf8'}
                            />
                            <line
                              x1={332}
                              y1={yPos}
                              x2={idx === 3 ? 348 : 343}
                              y2={yPos}
                              stroke={idx === 3 ? '#ecfeff' : '#38bdf8'}
                            />
                          </React.Fragment>
                        ))}
                      </g>

                      {/* Calibrated Hydro Bubble / Pressure Nodes on Diagonal Axes */}
                      {[
                        [112, 112],
                        [288, 112],
                        [112, 288],
                        [288, 288],
                      ].map(([cx, cy], idx) => (
                        <g key={idx}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r="5.5"
                            fill="rgba(6, 182, 212, 0.25)"
                            stroke="#a5f3fc"
                            strokeWidth="1.2"
                          />
                          <circle cx={cx} cy={cy} r="1.8" fill="#ecfeff" />
                        </g>
                      ))}

                      {/* Segmented Sonar Wave Sweep Arcs */}
                      <circle
                        cx="200"
                        cy="200"
                        r="116"
                        fill="none"
                        stroke="url(#abyss-hydro-grad)"
                        strokeWidth="1.4"
                        strokeDasharray="24 14 8 14"
                        opacity="0.68"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="72"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.2"
                        strokeDasharray="16 10"
                        opacity="0.72"
                      />
                    </g>
                  )}

                  {/* 45-degree Prestige Corner Rangefinder Brackets (Hellfire, Prism & Abyss) */}
                  {isPrestigeAdmin && (
                    <g
                      stroke={
                        isPrism
                          ? 'url(#prism-rainbow-scope)'
                          : isAbyss
                            ? 'url(#abyss-hydro-grad)'
                            : primaryColor
                      }
                      strokeWidth={isHellfire ? '2.2' : '2.1'}
                      fill="none"
                      opacity="0.92"
                    >
                      <path d="M 92 118 L 92 92 L 118 92" />
                      <path d="M 282 92 L 308 92 L 308 118" />
                      <path d="M 92 282 L 92 308 L 118 308" />
                      <path d="M 282 308 L 308 308 L 308 282" />
                    </g>
                  )}

                  {/* Outer Heavy Stadia Posts (for Snipers & Prestige Admin) */}
                  {!isRifle && (
                    <g
                      stroke={
                        isHellfire
                          ? 'rgba(245, 158, 11, 0.85)'
                          : isPrism
                            ? 'url(#prism-rainbow-scope)'
                            : isAbyss
                              ? 'url(#abyss-hydro-grad)'
                              : primaryColor
                      }
                      strokeWidth={isHellfire ? '3' : isPrism || isAbyss ? '2.6' : '2'}
                    >
                      <line x1="22" y1="200" x2="112" y2="200" />
                      <line x1="288" y1="200" x2="378" y2="200" />
                      <line x1="200" y1="22" x2="200" y2="112" />
                      <line x1="200" y1="288" x2="200" y2="378" />
                    </g>
                  )}

                  {/* Fine Ballistic Hairlines */}
                  {!isRifle && (
                    <g
                      stroke={
                        isPrism
                          ? 'url(#prism-rainbow-cross)'
                          : isAbyss
                            ? '#a5f3fc'
                            : accentColor
                      }
                      strokeWidth="1.1"
                      opacity="0.86"
                    >
                      <line x1="112" y1="200" x2="184" y2="200" />
                      <line x1="216" y1="200" x2="288" y2="200" />
                      <line x1="200" y1="112" x2="200" y2="184" />
                      <line x1="200" y1="216" x2="200" y2="288" />
                    </g>
                  )}

                  {/* Mil-Dot Windage & Elevation Ticks */}
                  {!isRifle && (
                    <g
                      stroke={
                        isPrism
                          ? 'url(#prism-rainbow-cross)'
                          : isAbyss
                            ? '#67e8f9'
                            : primaryColor
                      }
                      strokeWidth="1.3"
                    >
                      {[132, 152, 172, 228, 248, 268].map((pos) => (
                        <React.Fragment key={pos}>
                          <line x1={pos} y1="196" x2={pos} y2="204" />
                          <line x1="196" y1={pos} x2="204" y2={pos} />
                        </React.Fragment>
                      ))}
                    </g>
                  )}

                  {/* Center Illuminated Reticle per Weapon */}
                  {isHellfire ? (
                    <g>
                      <circle
                        cx="200"
                        cy="200"
                        r="26"
                        fill="none"
                        stroke="rgba(239, 68, 68, 0.72)"
                        strokeWidth="1.2"
                        strokeDasharray="6 4"
                      />
                      <polygon
                        points="200,189 211,200 200,211 189,200"
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.8"
                      />
                      <circle cx="200" cy="200" r="2.6" fill="#ef4444" />
                    </g>
                  ) : isPrism ? (
                    <g>
                      <circle
                        cx="200"
                        cy="200"
                        r="24"
                        fill="none"
                        stroke="url(#prism-rainbow-scope)"
                        strokeWidth="1.5"
                        strokeDasharray="8 4"
                      />
                      <polygon
                        points="200,188 212,200 200,212 188,200"
                        fill="none"
                        stroke="url(#prism-rainbow-cross)"
                        strokeWidth="1.7"
                      />
                      <circle cx="200" cy="200" r="2.5" fill="#ffffff" />
                    </g>
                  ) : isAbyss ? (
                    <g>
                      {/* Abyssal Hydro Trident Crest & Concentric Sonar Cross */}
                      <circle
                        cx="200"
                        cy="200"
                        r="32"
                        fill="none"
                        stroke="url(#abyss-hydro-grad)"
                        strokeWidth="1.6"
                        strokeDasharray="10 5"
                      />
                      {/* Trident Side Prongs & Hydro Wave Wings */}
                      <path
                        d="M 176 206 L 176 184 L 184 191 M 224 206 L 224 184 L 216 191"
                        fill="none"
                        stroke="#a5f3fc"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 176 206 Q 200 218 224 206"
                        fill="none"
                        stroke="url(#abyss-trident-grad)"
                        strokeWidth="2"
                      />
                      {/* Central Hydro-Diamond & Trident Spear Tip */}
                      <polygon
                        points="200,183 213,200 200,217 187,200"
                        fill="rgba(34, 211, 238, 0.12)"
                        stroke="url(#abyss-trident-grad)"
                        strokeWidth="1.9"
                      />
                      <circle cx="200" cy="200" r="2.8" fill="#ecfeff" />
                    </g>
                  ) : hud.currentWeapon === 'rail_carbine' ? (
                    <g>
                      {/* Aegis Rail Carbine: Twin Vertical Rail Bars + Sapphire Diamond */}
                      <path
                        d="M 110 155 L 92 200 L 110 245 M 290 155 L 308 200 L 290 245"
                        fill="none"
                        stroke={rifleTheme.secondary}
                        strokeWidth="2.4"
                      />
                      <line x1="128" y1="200" x2="178" y2="200" stroke={rifleTheme.primary} strokeWidth="1.4" />
                      <line x1="222" y1="200" x2="272" y2="200" stroke={rifleTheme.primary} strokeWidth="1.4" />
                      <line x1="200" y1="138" x2="200" y2="180" stroke={rifleTheme.primary} strokeWidth="1.2" />
                      <line x1="200" y1="220" x2="200" y2="270" stroke={rifleTheme.primary} strokeWidth="1.4" />
                      {[232, 246, 260].map((yPos) => (
                        <line key={yPos} x1="194" y1={yPos} x2="206" y2={yPos} stroke={rifleTheme.primary} strokeWidth="1.3" />
                      ))}
                      <polygon
                        points="200,189 211,200 200,211 189,200"
                        fill="none"
                        stroke="#67e8f9"
                        strokeWidth="1.8"
                      />
                      <circle cx="200" cy="200" r="2.4" fill="#ecfeff" />
                    </g>
                  ) : hud.currentWeapon === 'valkyrie_ar' ? (
                    <g>
                      {/* Valkyrie-7: Tactical Amber ACOG Horseshoe + BDC Ladder */}
                      <path
                        d="M 164 214 A 38 38 0 1 1 236 214"
                        fill="none"
                        stroke={rifleTheme.primary}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                      <line x1="98" y1="200" x2="152" y2="200" stroke={rifleTheme.secondary} strokeWidth="1.8" />
                      <line x1="248" y1="200" x2="302" y2="200" stroke={rifleTheme.secondary} strokeWidth="1.8" />
                      <line x1="200" y1="214" x2="200" y2="286" stroke={rifleTheme.primary} strokeWidth="1.5" />
                      {[228, 244, 260, 276].map((yPos, idx) => (
                        <line
                          key={yPos}
                          x1={194 - idx * 1.5}
                          y1={yPos}
                          x2={206 + idx * 1.5}
                          y2={yPos}
                          stroke={rifleTheme.primary}
                          strokeWidth="1.4"
                        />
                      ))}
                      <polyline
                        points="192,206 200,197 208,206"
                        fill="none"
                        stroke="#fef08a"
                        strokeWidth="2"
                      />
                      <circle cx="200" cy="200" r="2.2" fill="#fde047" />
                    </g>
                  ) : hud.currentWeapon === 'ronin_rifle' ? (
                    <g>
                      {/* Ronin Katana-Rifle: Diagonal Crimson Slash Brackets & Sakura Diamond */}
                      <path
                        d="M 116 144 L 146 144 M 116 144 L 116 174 M 284 144 L 254 144 M 284 144 L 284 174 M 116 256 L 146 256 M 116 256 L 116 226 M 284 256 L 254 256 M 284 256 L 284 226"
                        fill="none"
                        stroke={rifleTheme.secondary}
                        strokeWidth="2.2"
                      />
                      <line x1="158" y1="158" x2="184" y2="184" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <line x1="242" y1="158" x2="216" y2="184" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <line x1="158" y1="242" x2="184" y2="216" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <line x1="242" y1="242" x2="216" y2="216" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <circle cx="200" cy="200" r="22" fill="none" stroke="#f472b6" strokeWidth="1.3" strokeDasharray="8 6" />
                      <circle cx="200" cy="200" r="2.6" fill="#fda4af" />
                    </g>
                  ) : hud.currentWeapon === 'apex_laser' ? (
                    <g>
                      {/* Apex Beam Carbine: Hexagonal Ultraviolet Prism Sight */}
                      <polygon
                        points="200,164 231,182 231,218 200,236 169,218 169,182"
                        fill="none"
                        stroke={rifleTheme.secondary}
                        strokeWidth="1.8"
                      />
                      <line x1="94" y1="200" x2="162" y2="200" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <line x1="238" y1="200" x2="306" y2="200" stroke={rifleTheme.primary} strokeWidth="1.6" />
                      <line x1="200" y1="112" x2="200" y2="156" stroke={rifleTheme.primary} strokeWidth="1.3" />
                      <line x1="200" y1="244" x2="200" y2="288" stroke={rifleTheme.primary} strokeWidth="1.3" />
                      <circle cx="200" cy="200" r="12" fill="none" stroke="#f0abfc" strokeWidth="1.4" />
                      <circle cx="200" cy="200" r="2.5" fill="#fae8ff" />
                    </g>
                  ) : (
                    <g>
                      <circle
                        cx="200"
                        cy="200"
                        r="18"
                        fill="none"
                        stroke={primaryColor}
                        strokeWidth="1.1"
                        strokeDasharray="4 4"
                      />
                      <circle cx="200" cy="200" r="2.2" fill={primaryColor} />
                    </g>
                  )}
                </svg>
              </div>

              {/* Top Optic Banner */}
              <div
                className={`absolute left-1/2 top-[11%] -translate-x-1/2 px-3.5 py-1 border font-mono-num text-[11px] font-bold tracking-widest ${
                  isHellfire
                    ? 'bg-[#14070a]/90 border-amber-400/65 text-amber-200'
                    : isPrism
                      ? 'bg-[#090915]/90 border-cyan-400/65 text-white'
                      : isAbyss
                        ? 'bg-[#041423]/92 border-cyan-300/75 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                        : isRifle
                          ? rifleTheme.badgeBorder
                          : 'bg-[#0a0e17]/84 border-cyan-400/45 text-cyan-200'
                }`}
                style={
                  isPrism
                    ? {
                        borderImage:
                          'linear-gradient(90deg, #ef4444, #f59e0b, #22c55e, #06b6d4, #d946ef) 1',
                      }
                    : isAbyss
                      ? {
                          borderImage:
                            'linear-gradient(90deg, #0284c7, #22d3ee, #a5f3fc, #2dd4bf, #0284c7) 1',
                        }
                      : undefined
                }
              >
                {isHellfire
                  ? 'HELLFIRE REAPER X · PRESTIGE 8X INFERNAL OPTIC'
                  : isPrism
                    ? 'HYPERPRISM X1 · RAINBOW PRESTIGE OPTIC'
                    : isAbyss
                      ? 'LEVIATHAN ABYSS X · ABYSSAL HYDRO-SONAR OPTIC'
                      : isRifle
                        ? rifleTheme.title
                        : `${spec.shortName.toUpperCase()} · ${spec.range}M OPTIC`}
              </div>

              {/* Bottom Range, Hydro Pressure & Aimbot Telemetry Readout */}
              <div
                className={`absolute left-1/2 bottom-[12%] -translate-x-1/2 px-3.5 py-1 border font-mono-num text-[11px] font-bold tracking-wider ${
                  isHellfire
                    ? 'bg-[#14070a]/90 border-red-500/65 text-red-300'
                    : isPrism
                      ? 'bg-[#090915]/90 border-fuchsia-400/65 text-cyan-200'
                      : isAbyss
                        ? 'bg-[#041423]/92 border-sky-400/75 text-cyan-200 shadow-[0_0_18px_rgba(6,182,212,0.28)]'
                        : isRifle
                          ? rifleTheme.badgeText
                          : 'bg-[#0a0e17]/84 border-cyan-400/40 text-cyan-300'
                }`}
              >
                {isPrestigeAdmin
                  ? hud.adminAimbotActive
                    ? hud.aimbotTarget
                      ? isAbyss
                        ? `HYDRO HEADLOCK: ${hud.aimbotTarget} · ${spec.damage} DMG`
                        : `HEADLOCK ENGAGED: ${hud.aimbotTarget} · 1-SHOT`
                      : isAbyss
                        ? `SONAR AIMBOT SCANNING · ${spec.range}M · ${spec.damage} DMG`
                        : `AIMBOT SCANNING · ${spec.range}M · 1-SHOT`
                    : isAbyss
                      ? `ABYSSAL ZEROED · ${spec.range}M · ${spec.damage} DMG`
                      : `${isHellfire ? '8-PELLET 1-SHOT · ' : '1-SHOT · '}${spec.range}M`
                  : `ZEROED ${spec.range}M · ${spec.damage} DMG`}
              </div>
            </div>
          );
        })()}

      {/* ADMIN AIMBOT LOCK INDICATOR (HIPFIRE / ACTIVE) */}
      {hud.alive && hud.adminAimbotActive && !hud.isAds && (
        <div
          className={`absolute left-1/2 top-[16%] -translate-x-1/2 px-3 py-1 font-mono-num text-[11px] font-bold tracking-wide border ${
            hud.currentWeapon === 'hellfire_shotgun'
              ? 'bg-[#14070a]/88 border-red-500/65 text-amber-300'
              : hud.currentWeapon === 'abyssal_rifle'
                ? 'bg-[#061422]/88 border-cyan-400/65 text-cyan-200'
                : 'bg-[#0a0e17]/86 border-fuchsia-500/50 text-fuchsia-300'
          }`}
        >
          {hud.aimbotTarget
            ? `AIMBOT LOCK: ${hud.aimbotTarget}`
            : hud.currentWeapon === 'hellfire_shotgun'
              ? 'HELLFIRE AIMBOT ARMED'
              : hud.currentWeapon === 'abyssal_rifle'
                ? 'ABYSSAL AIMBOT ARMED'
                : 'CRAZY AIMBOT ARMED'}
        </div>
      )}

      {/* CENTER: Dynamic Crosshair & Hitmarkers */}
      {hud.alive && (() => {
        const hasScopedOverlay =
          hud.isAds &&
          (hud.currentWeapon === 'hellfire_shotgun' ||
            hud.currentWeapon === 'prism_sniper' ||
            hud.currentWeapon === 'abyssal_rifle' ||
            spec.weaponClass === 'Sniper' ||
            spec.weaponClass === 'Rifle');
        return (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {/* Center dot & dynamic customized crosshair (hidden when optical scope overlay is active) */}
          {!hasScopedOverlay && (
            <CrosshairReticle
              shape={crosshairShape}
              color={crosshairColor}
              size={crosshairSize}
              spread={hud.crosshairSpread}
            />
          )}

          {/* Crisp 4-Tick Tactical Hitmarker */}
          {hud.hitmarkerType !== 'none' && hitOpacity > 0.01 && (
            <div
              key={hud.hitmarkerSeq}
              className="absolute left-1/2 top-1/2 pointer-events-none"
              style={{
                width: '32px',
                height: '32px',
                opacity: hitOpacity,
                transform: `translate(-50%, -50%) scale(${hitScale})`,
              }}
            >
              {/* Top-Left Tick */}
              <div
                className="absolute left-1 top-1 w-2.5 h-[2.5px] origin-center rotate-45 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                style={{ backgroundColor: hitColor }}
              />
              {/* Top-Right Tick */}
              <div
                className="absolute right-1 top-1 w-2.5 h-[2.5px] origin-center -rotate-45 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                style={{ backgroundColor: hitColor }}
              />
              {/* Bottom-Left Tick */}
              <div
                className="absolute left-1 bottom-1 w-2.5 h-[2.5px] origin-center -rotate-45 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                style={{ backgroundColor: hitColor }}
              />
              {/* Bottom-Right Tick */}
              <div
                className="absolute right-1 bottom-1 w-2.5 h-[2.5px] origin-center rotate-45 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                style={{ backgroundColor: hitColor }}
              />
              {/* Kill / Headshot Outer Accent Ring */}
              {(hud.hitmarkerType === 'kill' || hud.hitmarkerType === 'head') && (
                <div
                  className="absolute inset-0 rounded-full border"
                  style={{
                    borderColor: hitColor,
                    opacity: 0.55,
                  }}
                />
              )}
            </div>
          )}

          {/* Reload Progress Bar */}
          {hud.reloading && (() => {
            const pct = Math.min(100, Math.max(0, Math.round(hud.reloadProgress * 100)));
            const phaseLabel =
              pct < 38 ? 'EJECTING' : pct < 74 ? 'LOADING' : 'LOCKING';
            return (
              <div className="absolute left-1/2 top-8 -translate-x-1/2 flex flex-col items-center">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-semibold tracking-wider text-amber-300">
                    {phaseLabel}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-cyan-300">
                    {pct}%
                  </span>
                </div>
                <div className="w-28 h-1.5 bg-black/80 overflow-hidden border border-white/20">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-cyan-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}
        </div>
        );
      })()}

      {/* CENTER-TOP / CENTER-BOTTOM CALLOUT BANNERS */}
      <div className="absolute left-1/2 top-[24%] -translate-x-1/2 flex flex-col items-center gap-1.5">
        {hud.challengeBanner && (
          <div className="bg-[#0a0e17]/92 border border-amber-400/75 px-4 py-1.5 font-display font-bold text-sm tracking-wide text-amber-300 shadow-lg whitespace-nowrap">
            {hud.challengeBanner}
          </div>
        )}
        {hud.streakBanner && (
          <div className="font-display font-bold text-2xl tracking-wider text-amber-400 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
            {hud.streakBanner}
          </div>
        )}
        {hud.objectiveBanner && (
          <div className="bg-[#0a0e17]/88 border border-cyan-400/50 px-4 py-1 font-display font-bold text-sm tracking-wide text-cyan-300">
            {hud.objectiveBanner}
          </div>
        )}
      </div>

      {hud.elimBanner && (
        <div className="absolute left-1/2 bottom-[22%] -translate-x-1/2 bg-[#0a0e17]/86 border border-orange-500/50 px-4 py-1.5 flex items-center gap-2.5">
          <Crosshair className="w-4 h-4 text-orange-400" />
          <span className="font-display font-bold text-sm text-white">
            Eliminated {hud.elimBanner.victim}
          </span>
          <span className="font-mono-num text-xs font-bold text-amber-400">
            +{hud.elimBanner.points}{hud.elimBanner.headshot ? ' HS' : ''}
          </span>
        </div>
      )}

      {/* BOTTOM-LEFT: Equipped Loadout Power-Up [F], Health & Shield */}
      <div className="absolute bottom-5 left-5 flex flex-col gap-2 w-72">
        {/* Loadout Power-Up Ability Card */}
        {(() => {
          const pu = hud.equippedPowerUp;
          const isActive = pu.activeRemaining > 0;
          const isReady = !isActive && pu.cooldownRemaining <= 0;
          const barPct = isActive
            ? (pu.activeRemaining / pu.activeDuration) * 100
            : isReady
              ? 100
              : Math.max(0, (1 - pu.cooldownRemaining / pu.cooldownDuration) * 100);

          return (
            <div
              className="bg-[#0a0e17]/88 border px-3 py-2 space-y-1.5"
              style={{
                borderColor: isActive || isReady ? `${pu.color}88` : 'rgba(255,255,255,0.14)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: pu.color }}>
                  {pu.type === 'aegis' ? (
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                  ) : pu.type === 'precision' ? (
                    <Crosshair className="w-3.5 h-3.5 shrink-0" />
                  ) : pu.type === 'blink' ? (
                    <Wind className="w-3.5 h-3.5 shrink-0" />
                  ) : pu.type === 'shockwave' ? (
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                  ) : pu.type === 'stim' ? (
                    <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{pu.name}</span>
                </div>
                {isActive ? (
                  <span className="font-mono-num text-[11px] font-bold" style={{ color: pu.color }}>
                    ACTIVE · {pu.activeRemaining.toFixed(1)}s
                  </span>
                ) : isReady ? (
                  <span
                    className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 border"
                    style={{
                      color: pu.color,
                      borderColor: `${pu.color}88`,
                      backgroundColor: `${pu.color}1f`,
                    }}
                  >
                    PRESS [F] · READY
                  </span>
                ) : (
                  <span className="font-mono-num text-[11px] text-slate-400">
                    RECHARGE · {pu.cooldownRemaining.toFixed(1)}s
                  </span>
                )}
              </div>
              <div className="h-1.5 bg-slate-800 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-75"
                  style={{
                    width: `${barPct}%`,
                    backgroundColor: isActive || isReady ? pu.color : '#64748b',
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                <span>{pu.description}</span>
                {!isReady && !isActive && <span className="text-slate-500">Kills -3s</span>}
              </div>
            </div>
          );
        })()}

        {/* Health & Shield Card */}
        <div className="bg-[#0a0e17]/86 border border-white/15 p-3.5">
          {hud.shield > 0 && (
            <div className="mb-2.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-emerald-400">Energy Shield</span>
                <span className="font-mono-num font-bold text-emerald-300">{Math.ceil(hud.shield)}</span>
              </div>
              <div className="h-2 bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-75"
                  style={{ width: `${(hud.shield / hud.maxShield) * 100}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-xs font-semibold text-slate-400">
              {hud.isWallRunning
                ? `WALL-RUN (${hud.wallRunSide === 'left' ? 'LEFT' : 'RIGHT'})`
                : hud.isSliding
                  ? 'SLIDING'
                  : hud.isSprinting
                    ? 'SPRINTING'
                    : !hud.isGrounded
                      ? 'AIRBORNE'
                      : 'Health'}
            </span>
            <div className="font-mono-num font-bold text-2xl leading-none text-white">
              {Math.ceil(hud.health)}
              <span className="text-xs text-slate-500 ml-1">/ {hud.maxHealth}</span>
            </div>
          </div>
          <div className="h-2.5 bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${
                hud.health <= 30 ? 'bg-red-500' : 'bg-cyan-400'
              }`}
              style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }}
            />
          </div>

          <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-medium">Air Thruster (Double Jump)</span>
            <span
              className={`font-mono-num font-bold ${
                hud.airJumpsLeft > 0 ? 'text-cyan-400' : 'text-slate-500'
              }`}
            >
              {hud.airJumpsLeft > 0 ? 'READY' : 'RECHARGING'}
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Weapon Ammo & Chosen Loadout Quick Switch Bar */}
      <div className="absolute bottom-5 right-5 flex flex-col items-end gap-2">
        <div className="bg-[#0a0e17]/86 border border-white/15 px-4 py-3 min-w-[240px]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-display font-bold text-sm text-white leading-tight">
                {spec.name}
              </div>
              <div className="text-[11px] text-slate-400">
                {spec.category} · <span className="text-slate-300">[E]</span> Inspect ·{' '}
                <span className="text-slate-300">[R]</span> Reload
              </div>
            </div>
            <div className="text-right">
              <span
                className={`font-mono-num font-bold text-3xl leading-none ${
                  lowAmmo ? 'text-orange-400' : 'text-white'
                }`}
              >
                {currentAmmo}
              </span>
              <span className="font-mono-num text-sm text-slate-500 ml-1">
                / {spec.magSize}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {(() => {
            const total = hud.availableWeapons.length;
            const activeIdx = Math.max(0, hud.availableWeapons.indexOf(hud.currentWeapon));
            const maxVisible = 5;
            let start = 0;
            if (total > maxVisible) {
              start = Math.max(0, Math.min(total - maxVisible, activeIdx - 2));
            }
            const slice = hud.availableWeapons.slice(start, start + maxVisible);

            return (
              <>
                {total > maxVisible && (
                  <div className="px-2 py-1.5 bg-[#0a0e17]/78 border border-white/10 text-[11px] font-mono-num text-slate-400 whitespace-nowrap">
                    {activeIdx + 1}/{total}
                  </div>
                )}
                {slice.map((wId, localIdx) => {
                  const slotIdx = start + localIdx;
                  const wSpec = WEAPONS[wId];
                  const active = hud.currentWeapon === wId;
                  return (
                    <div
                      key={wId}
                      className={`px-2.5 py-1.5 border text-xs transition-colors ${
                        active
                          ? 'bg-slate-800/95 border-cyan-400 text-white'
                          : 'bg-[#0a0e17]/78 border-white/10 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono-num font-bold text-[11px]"
                          style={{ color: active ? wSpec.accentHex : '#64748b' }}
                        >
                          {slotIdx + 1}
                        </span>
                        <span className="font-medium whitespace-nowrap">{wSpec.shortName}</span>
                      </div>
                    </div>
                  );
                })}
              </>
            );
          })()}
        </div>
      </div>

      {/* RESPAWN OVERLAY */}
      {!hud.alive && (
        <div className="absolute inset-0 bg-red-950/35 flex items-center justify-center">
          <div className="bg-[#0a0e17]/92 border border-red-500/40 px-8 py-6 text-center max-w-sm">
            <div className="text-xs font-semibold text-red-400 mb-1">Eliminated</div>
            <div className="font-display font-bold text-2xl text-white mb-2">
              {hud.killerName ? `Taken out by ${hud.killerName}` : 'Downed in Arena'}
            </div>
            {hud.killerWeapon && (
              <div className="text-xs text-slate-400 mb-4">
                Weapon: <span className="text-slate-200 font-medium">{hud.killerWeapon}</span>
              </div>
            )}
            <div className="font-mono-num text-lg font-bold text-cyan-400">
              Respawning in {hud.respawnTimer.toFixed(1)}s
            </div>
            {hud.respawnTimer <= 0.35 && (
              <div className="text-xs text-slate-300 mt-1">Press Space to deploy</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
