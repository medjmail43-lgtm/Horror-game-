import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, GameSettings } from './config';
import { ScreenEffects } from './effects/ScreenEffects';
import { GameMode, HudSnapshot, LastShiftGame } from './game';
import { MobileControls } from './mobile/MobileControls';
import { MobileOptimizer } from './mobile/MobileOptimizer';
import { TouchCamera } from './mobile/TouchCamera';
import { CCTVModal } from './ui/CCTVModal';
import { DocumentModal } from './ui/DocumentModal';
import { EndingScreen } from './ui/EndingScreen';
import { GameHUD } from './ui/GameHUD';
import { GameOverScreen } from './ui/GameOverScreen';
import { InventoryUI } from './ui/InventoryUI';
import { KeypadModal } from './ui/KeypadModal';
import { LoadingScreen } from './ui/LoadingScreen';
import { MainMenu } from './ui/MainMenu';
import { PauseMenu } from './ui/PauseMenu';
import { SettingsMenu } from './ui/SettingsMenu';

type ActiveModal =
  | { kind: 'none' }
  | { kind: 'inventory' }
  | { kind: 'settings' }
  | { kind: 'document'; itemId: string }
  | { kind: 'cctv' }
  | { kind: 'keypad'; doorId: string; expectedCode: string; label: string };

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<LastShiftGame | null>(null);

  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<GameMode>('menu');
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [modal, setModal] = useState<ActiveModal>({ kind: 'none' });
  const [hasSave, setHasSave] = useState(false);
  const [saveLabel, setSaveLabel] = useState<string | null>(null);
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [allowPortrait, setAllowPortrait] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    chapter: 1,
    objectiveText: 'Inspect the Reception desk and locate the Maintenance Office',
    battery: 100,
    flashlightOn: true,
    isRunning: false,
    isCrouching: false,
    isHiding: false,
    interactPrompt: null,
    batteryCellsCount: 0,
    lowBattery: false,
    checkpointLabel: 'Reception Entrance',
  });

  const [toast, setToast] = useState<{ message: string; tone?: 'info' | 'warning' | 'danger' | 'success' } | null>(null);
  const [chapterBanner, setChapterBanner] = useState<{ title: string; subtitle: string } | null>(null);
  const [subtitle, setSubtitle] = useState<{ speaker?: string; text: string } | null>(null);
  const [dangerIntensity, setDangerIntensity] = useState(0);

  const modeRef = useRef<GameMode>('menu');
  const modalRef = useRef<ActiveModal>({ kind: 'none' });
  modeRef.current = mode;
  modalRef.current = modal;

  const refreshSaveStatus = useCallback(async (g: LastShiftGame) => {
    const save = await g.saveManager.loadGame();
    setHasSave(save !== null);
    setSaveLabel(save ? `Ch. ${save.chapter} · ${save.checkpointLabel}` : null);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const game = new LastShiftGame(mount, (snap) => {
      setHud(snap);
    });
    gameRef.current = game;
    setSettings(game.settings);
    void refreshSaveStatus(game);

    let toastTimer = 0;
    let bannerTimer = 0;
    let subTimer = 0;
    let pulseTimer = 0;

    const unsubs = [
      game.events.on('toast', (payload) => {
        setToast(payload);
        clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => setToast(null), 2600);
      }),
      game.events.on('chapterChanged', (info) => {
        setChapterBanner({ title: info.title, subtitle: info.subtitle });
        clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => setChapterBanner(null), 3800);
      }),
      game.events.on('subtitle', (sub) => {
        setSubtitle({ speaker: sub.speaker, text: sub.text });
        clearTimeout(subTimer);
        subTimer = window.setTimeout(() => setSubtitle(null), (sub.duration ?? 4.5) * 1000);
      }),
      game.events.on('horrorPulse', ({ intensity }) => {
        setDangerIntensity(intensity);
        clearTimeout(pulseTimer);
        pulseTimer = window.setTimeout(() => setDangerIntensity(0), 650);
      }),
      game.events.on('openDocument', ({ itemId }) => {
        game.setMode('paused');
        setMode('paused');
        setModal({ kind: 'document', itemId });
      }),
      game.events.on('openKeypad', (data) => {
        game.setMode('paused');
        setMode('paused');
        setModal({ kind: 'keypad', ...data });
      }),
      game.events.on('openCCTV', () => {
        game.setMode('paused');
        setMode('paused');
        setModal({ kind: 'cctv' });
      }),
      game.events.on('playerCaught', () => {
        game.setMode('gameover');
        setMode('gameover');
        setModal({ kind: 'none' });
      }),
      game.events.on('gameEscaped', () => {
        game.setMode('ending');
        setMode('ending');
        setModal({ kind: 'none' });
        void game.saveManager.clearSave().then(() => refreshSaveStatus(game));
      }),
      game.events.on('checkpointSaved', () => {
        void refreshSaveStatus(game);
      }),
    ];

    game.input.setCallbacks({
      onInteract: () => {
        if (modalRef.current.kind === 'none') game.interact();
      },
      onFlashlight: () => {
        if (modalRef.current.kind === 'none') game.toggleFlashlight();
      },
      onReloadBattery: () => {
        if (modalRef.current.kind === 'none') game.reloadBattery();
      },
      onInventory: () => {
        if (modeRef.current === 'playing' && modalRef.current.kind === 'none') {
          game.setMode('paused');
          setMode('paused');
          setModal({ kind: 'inventory' });
        } else if (modalRef.current.kind === 'inventory') {
          setModal({ kind: 'none' });
          game.setMode('playing');
          setMode('playing');
        }
      },
      onPause: () => {
        if (modalRef.current.kind !== 'none') {
          setModal({ kind: 'none' });
          if (modeRef.current === 'paused') {
            game.setMode('playing');
            setMode('playing');
          }
          return;
        }
        if (modeRef.current === 'playing') {
          game.setMode('paused');
          setMode('paused');
        } else if (modeRef.current === 'paused') {
          game.setMode('playing');
          setMode('playing');
        }
      },
    });

    const mobileOpt = new MobileOptimizer();
    mobileOpt.setupLifecycle({
      onBackPressed: () => {
        if (modalRef.current.kind !== 'none') {
          setModal({ kind: 'none' });
          if (modeRef.current === 'paused') {
            game.setMode('playing');
            setMode('playing');
          }
        } else if (modeRef.current === 'playing') {
          game.setMode('paused');
          setMode('paused');
        } else if (modeRef.current === 'paused') {
          game.setMode('playing');
          setMode('playing');
        }
      },
      onPause: () => {
        if (modeRef.current === 'playing') {
          game.setMode('paused');
          setMode('paused');
        }
      },
    });

    setReady(true);

    return () => {
      clearTimeout(toastTimer);
      clearTimeout(bannerTimer);
      clearTimeout(subTimer);
      clearTimeout(pulseTimer);
      unsubs.forEach((u) => u());
      mobileOpt.dispose();
      game.dispose();
      gameRef.current = null;
    };
  }, [refreshSaveStatus]);

  const handleNewGame = () => {
    const game = gameRef.current;
    if (!game) return;
    void MobileOptimizer.requestLandscapeFullscreen();
    game.startNewGame();
    setMode('playing');
    setModal({ kind: 'none' });
  };

  const handleContinue = async () => {
    const game = gameRef.current;
    if (!game) return;
    const save = await game.saveManager.loadGame();
    if (!save) {
      handleNewGame();
      return;
    }
    void MobileOptimizer.requestLandscapeFullscreen();
    game.loadSavedGame(save);
    setMode('playing');
    setModal({ kind: 'none' });
  };

  const closeModalAndResume = () => {
    const game = gameRef.current;
    setModal({ kind: 'none' });
    if (game && mode === 'paused') {
      game.setMode('playing');
      setMode('playing');
    }
  };

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    gameRef.current?.applySettings(next);
  };

  useEffect(() => {
    const onResize = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortrait(portrait);
      if (!portrait) setAllowPortrait(false);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#070a09]"
      onPointerDown={() => {
        gameRef.current?.audio.unlockAudioContext();
      }}
    >
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {isPortrait && !allowPortrait && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a09]/96 p-5 text-center">
          <div className="industrial-panel w-full max-w-sm rounded-xl p-6">
            <div className="mx-auto mb-3 flex h-12 w-16 items-center justify-center rounded-lg border border-amber-500/50 bg-amber-950/30 font-mono-num text-xs font-semibold text-amber-300">
              16:9
            </div>
            <h2 className="font-display text-xl font-bold text-[#e5ebe7]">Landscape Mode Recommended</h2>
            <p className="mt-2 text-xs sm:text-sm text-[#9aa59e] leading-relaxed">
              THE LAST SHIFT is designed for horizontal landscape gameplay with dual-thumb touch controls. Rotate your device sideways for the best view.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void MobileOptimizer.requestLandscapeFullscreen()}
                className="industrial-btn-primary rounded-lg px-4 py-2.5 text-sm font-medium"
              >
                Switch to Landscape Fullscreen
              </button>
              <button
                type="button"
                onClick={() => setAllowPortrait(true)}
                className="industrial-btn rounded-lg px-4 py-2 text-xs font-medium text-[#9aa59e]"
              >
                Continue in Current View
              </button>
            </div>
          </div>
        </div>
      )}

      {!ready && <LoadingScreen />}

      {ready && mode === 'menu' && (
        <MainMenu
          hasSave={hasSave}
          saveLabel={saveLabel}
          onNewGame={handleNewGame}
          onContinue={() => void handleContinue()}
          onOpenSettings={() => setModal({ kind: 'settings' })}
        />
      )}

      {ready && mode === 'playing' && modal.kind === 'none' && (
        <>
          <TouchCamera
            onLook={(dx, dy) => gameRef.current?.input.addTouchLook(dx, dy)}
            onCanvasTap={() => {
              if (canvasMountRef.current) {
                gameRef.current?.input.requestDesktopPointerLock(canvasMountRef.current);
              }
            }}
          />

          <ScreenEffects
            dangerIntensity={dangerIntensity}
            lowBattery={hud.lowBattery}
            subtitle={subtitle}
            showSubtitles={settings.subtitles}
          />

          <GameHUD
            chapter={hud.chapter}
            objectiveText={hud.objectiveText}
            battery={hud.battery}
            flashlightOn={hud.flashlightOn}
            interactPrompt={hud.interactPrompt}
            toast={toast}
            chapterBanner={chapterBanner}
            isHiding={hud.isHiding}
            onPause={() => {
              gameRef.current?.setMode('paused');
              setMode('paused');
            }}
          />

          <MobileControls
            settings={settings}
            isRunning={hud.isRunning}
            isCrouching={hud.isCrouching}
            flashlightOn={hud.flashlightOn}
            hasInteractTarget={hud.interactPrompt !== null}
            isHiding={hud.isHiding}
            batteryCellsCount={hud.batteryCellsCount}
            lowBattery={hud.lowBattery}
            onJoystickMove={(x, y, sprint) => gameRef.current?.input.setTouchMove(x, y, sprint)}
            onRunPress={(pressed) => gameRef.current?.input.setButtonRun(pressed)}
            onCrouchToggle={() => {
              gameRef.current?.input.toggleCrouch();
            }}
            onInteract={() => gameRef.current?.interact()}
            onFlashlightToggle={() => gameRef.current?.toggleFlashlight()}
            onInventoryOpen={() => {
              gameRef.current?.setMode('paused');
              setMode('paused');
              setModal({ kind: 'inventory' });
            }}
            onReloadBattery={() => gameRef.current?.reloadBattery()}
          />
        </>
      )}

      {mode === 'paused' && modal.kind === 'none' && (
        <PauseMenu
          checkpointLabel={hud.checkpointLabel}
          onResume={() => {
            gameRef.current?.setMode('playing');
            setMode('playing');
          }}
          onRestartCheckpoint={() => {
            void gameRef.current?.reloadCheckpoint().then(() => {
              setMode('playing');
              setModal({ kind: 'none' });
            });
          }}
          onOpenSettings={() => setModal({ kind: 'settings' })}
          onMainMenu={() => {
            gameRef.current?.setMode('menu');
            setMode('menu');
          }}
        />
      )}

      {mode === 'gameover' && (
        <GameOverScreen
          checkpointLabel={hud.checkpointLabel}
          onRetryCheckpoint={() => {
            void gameRef.current?.reloadCheckpoint().then(() => {
              setMode('playing');
              setModal({ kind: 'none' });
            });
          }}
          onMainMenu={() => {
            gameRef.current?.setMode('menu');
            setMode('menu');
          }}
        />
      )}

      {mode === 'ending' && (
        <EndingScreen
          onPlayAgain={handleNewGame}
          onMainMenu={() => {
            gameRef.current?.setMode('menu');
            setMode('menu');
          }}
        />
      )}

      {modal.kind === 'inventory' && gameRef.current && (
        <InventoryUI
          entries={gameRef.current.player.inventory.getDetailedEntries()}
          onUseBattery={() => {
            gameRef.current?.reloadBattery();
            setModal({ kind: 'inventory' });
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.kind === 'document' && (
        <DocumentModal itemId={modal.itemId} onClose={closeModalAndResume} />
      )}

      {modal.kind === 'cctv' && <CCTVModal onClose={closeModalAndResume} />}

      {modal.kind === 'keypad' && (
        <KeypadModal
          label={modal.label}
          onSubmit={(code) => {
            const ok = gameRef.current?.state.submitKeypadCode(modal.doorId, code) ?? false;
            if (ok) {
              closeModalAndResume();
            }
            return ok;
          }}
          onClose={closeModalAndResume}
        />
      )}

      {modal.kind === 'settings' && (
        <SettingsMenu
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => {
            setModal({ kind: 'none' });
          }}
        />
      )}
    </div>
  );
}
