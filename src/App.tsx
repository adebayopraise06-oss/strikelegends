import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  EndMatchOverlay,
  LaunchOverlay,
  LoadoutOverlay,
  LobbyOverlay,
  PauseOverlay,
} from './components/MatchOverlays';
import { soundEngine } from './game/audio';
import { BotConfig } from './game/bots';
import {
  DEFAULT_USERNAME,
  applyChallengeProgress,
  loadDailyChallenges,
  loadSavedSettings,
  saveSettings,
  unlockAdminCharacterSkin,
} from './game/challenges';
import { FpsGameEngine } from './game/engine';
import { LobbyJoinMode, MatchOrchestrator } from './game/orchestrator';
import {
  BotDifficulty,
  CHARACTER_SKINS,
  ChallengeMetric,
  DailyChallengeState,
  GamePhase,
  HudSnapshot,
  LobbyState,
  MapId,
  MatchSettings,
  SKINS,
  SkinId,
  WeaponId,
} from './game/types';

const DEFAULT_SETTINGS: MatchSettings = {
  username: DEFAULT_USERNAME,
  mode: 'zone_control',
  difficulty: 'normal',
  mapId: 'neon_nexus',
  durationSeconds: 150,
  totalSlots: 6,
  loadoutMode: 'custom',
  primaryWeapon: 'pulse_smg',
  secondaryWeapon: 'vanguard_sniper',
  selectedPowerUp: 'overdrive',
  weaponSkins: {},
  characterSkin: 'vanguard_cobalt',
  sensitivity: 1.0,
  fov: 80,
  aimAssist: true,
  adminUnlocked: false,
  adminAimbot: true,
  muted: false,
  crosshairShape: 'cross',
  crosshairColor: '#ffffff',
  crosshairSize: 1.0,
};

export function App() {
  const [initialSettings] = useState<MatchSettings>(() => loadSavedSettings(DEFAULT_SETTINGS));
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FpsGameEngine | null>(null);
  const orchestratorRef = useRef<MatchOrchestrator | null>(null);
  const settingsRef = useRef<MatchSettings>(initialSettings);
  const lastBotsRef = useRef<BotConfig[] | undefined>(undefined);

  const [settings, setSettings] = useState<MatchSettings>(initialSettings);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lobbyState, setLobbyState] = useState<LobbyState | null>(null);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallengeState>(() =>
    loadDailyChallenges()
  );
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const handleChallengeEvent = useCallback(
    (
      deltas: Partial<Record<ChallengeMetric, number>>,
      maxValues?: Partial<Record<ChallengeMetric, number>>
    ) => {
      setDailyChallenges((prev) => {
        const { nextState, newlyCompleted, newlyUnlockedCharacters } = applyChallengeProgress(
          prev,
          deltas,
          maxValues
        );
        if (newlyCompleted.length > 0) {
          const first = newlyCompleted[0];
          const skinName = SKINS[first.rewardSkinId].name;
          const charBonus =
            newlyUnlockedCharacters.length > 0
              ? ` + OPERATOR ${CHARACTER_SKINS[newlyUnlockedCharacters[0]].name.toUpperCase()}`
              : '';
          engineRef.current?.showChallengeBanner(
            `DAILY CHALLENGE COMPLETE: ${first.title.toUpperCase()} · UNLOCKED ${skinName.toUpperCase()}${charBonus}`
          );
        } else if (newlyUnlockedCharacters.length > 0) {
          const charName = CHARACTER_SKINS[newlyUnlockedCharacters[0]].name;
          engineRef.current?.showChallengeBanner(
            `UNLOCKED OPERATOR SKIN: ${charName.toUpperCase()}`
          );
        }
        return nextState;
      });
    },
    []
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const engine = new FpsGameEngine(
        container,
        settingsRef.current,
        (snapshot) => setHud(snapshot),
        (nextPhase) => setPhase(nextPhase),
        handleChallengeEvent
      );
      engineRef.current = engine;

      return () => {
        orchestratorRef.current?.stop();
        orchestratorRef.current = null;
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'WebGL 3D rendering is unavailable in this browser.'
      );
    }
  }, [handleChallengeEvent]);

  const handleUpdateSettings = useCallback((patch: Partial<MatchSettings>) => {
    const unlockingAdmin = !settingsRef.current.adminUnlocked && Boolean(patch.adminUnlocked);
    const effectivePatch: Partial<MatchSettings> = unlockingAdmin
      ? {
          ...patch,
          characterSkin: patch.characterSkin ?? 'hyperprism_ascendant',
          weaponSkins: {
            ...settingsRef.current.weaponSkins,
            ...(patch.weaponSkins ?? {}),
            prism_sniper:
              patch.weaponSkins?.prism_sniper ??
              settingsRef.current.weaponSkins.prism_sniper ??
              'singularity_prism',
            hellfire_shotgun:
              patch.weaponSkins?.hellfire_shotgun ??
              settingsRef.current.weaponSkins.hellfire_shotgun ??
              'infernal_devil',
            abyssal_rifle:
              patch.weaponSkins?.abyssal_rifle ??
              settingsRef.current.weaponSkins.abyssal_rifle ??
              'abyssal_tide',
          },
        }
      : patch;

    setSettings((prev) => {
      const next = { ...prev, ...effectivePatch };
      settingsRef.current = next;
      saveSettings(next);
      return next;
    });
    engineRef.current?.updateSettings(effectivePatch);
    orchestratorRef.current?.updateSettings({ ...settingsRef.current, ...effectivePatch });

    if (unlockingAdmin) {
      setDailyChallenges((c) => unlockAdminCharacterSkin(c));
      engineRef.current?.showChallengeBanner(
        'ADMIN ARSENAL UNLOCKED: HELLFIRE REAPER X · HYPERPRISM X1 · LEVIATHAN ABYSS X'
      );
    }
  }, []);

  const handleOpenLoadout = useCallback(() => {
    soundEngine.unlock();
    orchestratorRef.current?.stop();
    orchestratorRef.current = null;
    setLobbyState(null);
    engineRef.current?.setUiPhase('loadout');
  }, []);

  const handleCloseLoadout = useCallback(() => {
    engineRef.current?.setUiPhase('menu');
  }, []);

  const handlePreviewLoadout = useCallback((weaponId: WeaponId, skinId?: SkinId) => {
    engineRef.current?.setLoadoutPreview(weaponId, skinId);
  }, []);

  const handleInspectLoadout = useCallback(() => {
    engineRef.current?.triggerLoadoutInspect();
  }, []);

  const handleCreateLobby = useCallback(
    (joinMode: LobbyJoinMode = 'quickplay', roomCode?: string) => {
      soundEngine.unlock();
      orchestratorRef.current?.stop();

      engineRef.current?.setUiPhase('lobby');

      const orch = new MatchOrchestrator(
        settingsRef.current,
        (state) => setLobbyState(state),
        (
          botConfigs,
          winningMap,
          mpSession,
          overrideMode,
          overrideDuration,
          overrideTotalSlots,
          overrideDifficulty
        ) => {
          lastBotsRef.current = botConfigs;
          setLobbyState(null);
          const mergedSettings: MatchSettings = {
            ...settingsRef.current,
            mapId: winningMap,
            mode: overrideMode ?? settingsRef.current.mode,
            durationSeconds: overrideDuration ?? settingsRef.current.durationSeconds,
            totalSlots: overrideTotalSlots ?? settingsRef.current.totalSlots,
            difficulty: (overrideDifficulty as BotDifficulty | undefined) ?? settingsRef.current.difficulty,
          };
          settingsRef.current = mergedSettings;
          setSettings(mergedSettings);
          saveSettings(mergedSettings);
          if (!mpSession) {
            orchestratorRef.current?.stop();
            orchestratorRef.current = null;
          }
          engineRef.current?.startMatch(mergedSettings, botConfigs, winningMap, mpSession);
        }
      );
      orchestratorRef.current = orch;
      orch.start(joinMode, roomCode);
    },
    []
  );

  const handleVoteMap = useCallback((mapId: MapId) => {
    orchestratorRef.current?.castPlayerMapVote(mapId);
    engineRef.current?.loadMap(mapId);
  }, []);

  const handleRerollMaps = useCallback(() => {
    orchestratorRef.current?.rerollMapVotes();
  }, []);

  const handleLaunchNow = useCallback(() => {
    orchestratorRef.current?.fillAndLaunch();
  }, []);

  const handleCancelLobby = useCallback(() => {
    orchestratorRef.current?.stop();
    orchestratorRef.current = null;
    setLobbyState(null);
    engineRef.current?.loadMap(settingsRef.current.mapId);
    engineRef.current?.setUiPhase('menu');
  }, []);

  const handlePlayAgain = useCallback(() => {
    engineRef.current?.startMatch(settingsRef.current, lastBotsRef.current);
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeMatch();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseMatch();
  }, []);

  const handleReturnMenu = useCallback(() => {
    orchestratorRef.current?.stop();
    orchestratorRef.current = null;
    setLobbyState(null);
    engineRef.current?.returnToMenu();
  }, []);

  const handleRequestLock = useCallback(() => {
    engineRef.current?.requestLock();
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#080c14]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#080c14]">
          <div className="max-w-md bg-[#0c1220] border border-red-500/40 p-6 text-center">
            <h1 className="font-display font-bold text-2xl text-white mb-2">
              3D Viewport Unavailable
            </h1>
            <p className="text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {!webglError && phase === 'menu' && (
        <LaunchOverlay
          settings={settings}
          dailyChallenges={dailyChallenges}
          onChangeSettings={handleUpdateSettings}
          onOpenLoadout={handleOpenLoadout}
          onCreateLobby={handleCreateLobby}
        />
      )}

      {!webglError && phase === 'loadout' && (
        <LoadoutOverlay
          settings={settings}
          dailyChallenges={dailyChallenges}
          onChangeSettings={handleUpdateSettings}
          onPreviewLoadout={handlePreviewLoadout}
          onInspectWeapon={handleInspectLoadout}
          onBack={handleCloseLoadout}
          onCreateLobby={handleCreateLobby}
        />
      )}

      {!webglError && phase === 'lobby' && lobbyState && (
        <LobbyOverlay
          lobby={lobbyState}
          settings={settings}
          onChangeSettings={handleUpdateSettings}
          onOpenLoadout={handleOpenLoadout}
          onVoteMap={handleVoteMap}
          onRerollMaps={handleRerollMaps}
          onLaunchNow={handleLaunchNow}
          onCancelLobby={handleCancelLobby}
        />
      )}

      {!webglError && (phase === 'playing' || phase === 'paused') && hud && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          crosshairShape={settings.crosshairShape}
          crosshairColor={settings.crosshairColor}
          crosshairSize={settings.crosshairSize}
          onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
          onPause={handlePause}
          onRequestLock={handleRequestLock}
        />
      )}

      {!webglError && phase === 'paused' && (
        <PauseOverlay
          settings={settings}
          onChangeSettings={handleUpdateSettings}
          onResume={handleResume}
          onRestart={handlePlayAgain}
          onExit={handleReturnMenu}
        />
      )}

      {!webglError && phase === 'ended' && hud && (
        <EndMatchOverlay
          hud={hud}
          dailyChallenges={dailyChallenges}
          onVoteNextMap={handleCreateLobby}
          onPlayAgain={handlePlayAgain}
          onMainMenu={handleReturnMenu}
        />
      )}
    </main>
  );
}

export default App;
