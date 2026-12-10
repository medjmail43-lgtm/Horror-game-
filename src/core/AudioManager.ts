import { Howl, Howler } from 'howler';
import * as THREE from 'three';
import { GameSettings } from '../config';

type SoundKey =
  | 'ambient_hum'
  | 'chase_music'
  | 'footstep_walk'
  | 'footstep_run'
  | 'flashlight_click'
  | 'door_open'
  | 'door_locked'
  | 'pickup'
  | 'generator_start'
  | 'radio_static'
  | 'metal_clang'
  | 'keypad_beep'
  | 'monster_step'
  | 'monster_breath'
  | 'monster_detect'
  | 'heartbeat'
  | 'ui_click';

interface SoundEntry {
  howl: Howl;
  category: 'music' | 'sfx' | 'ambient';
  baseVolume: number;
}

function encodeWavDataUri(samples: Float32Array, sampleRate = 44100): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

/**
 * 2-stage cascaded warm low-pass filter so NO harsh/bright white-noise hiss survives.
 */
function lowPassInPlace(samples: Float32Array, sampleRate: number, cutoffHz: number): void {
  const rc = 1 / (2 * Math.PI * Math.max(40, cutoffHz));
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    y1 += alpha * (samples[i] - y1);
    y2 += alpha * (y1 - y2);
    samples[i] = y2;
  }
}

function buildWave(
  durationSec: number,
  sampleRate: number,
  fn: (t: number, i: number, brownNoise: number) => number,
  options: { tunnelEcho?: boolean; lowPassHz?: number } = {}
): string {
  const len = Math.floor(durationSec * sampleRate);
  const data = new Float32Array(len);
  let brown = 0;
  for (let i = 0; i < len; i++) {
    // Deep organic brown/sub-filtered noise instead of harsh bright white noise
    brown = (brown + (Math.random() * 2 - 1) * 0.045) * 0.985;
    data[i] = fn(i / sampleRate, i, Math.max(-1, Math.min(1, brown * 3.5)));
  }

  if (options.lowPassHz) {
    lowPassInPlace(data, sampleRate, options.lowPassHz);
  }

  if (options.tunnelEcho) {
    const taps = [
      { delaySec: 0.095, gain: 0.34 },
      { delaySec: 0.21, gain: 0.2 },
      { delaySec: 0.36, gain: 0.11 },
    ];
    for (const tap of taps) {
      const shift = Math.floor(tap.delaySec * sampleRate);
      for (let i = len - 1; i >= shift; i--) {
        data[i] += data[i - shift] * tap.gain;
      }
    }
  }

  return encodeWavDataUri(data, sampleRate);
}

const _listenerPos = new THREE.Vector3();
const _listenerForward = new THREE.Vector3();
const _listenerRight = new THREE.Vector3();
const _sourceDelta = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class AudioManager {
  private sounds = new Map<SoundKey, SoundEntry>();
  private listener: THREE.AudioListener | null = null;
  private camera: THREE.Camera | null = null;
  private settings: GameSettings;
  private initialized = false;
  private ambientId: number | null = null;
  private chaseId: number | null = null;
  private chaseLevel = 0;

  constructor(settings: GameSettings) {
    this.settings = settings;
    Howler.volume(settings.masterVolume);
  }

  attachCamera(camera: THREE.Camera): void {
    this.camera = camera;
    if (!this.listener) {
      this.listener = new THREE.AudioListener();
      camera.add(this.listener);
    }
  }

  unlockAudioContext(): void {
    const ctx = Howler.ctx as AudioContext | undefined;
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  init(): void {
    this.unlockAudioContext();
    if (this.initialized) return;
    this.initialized = true;
    const sr = 44100;

    // 1. Deep Subterranean Ambience (warm 38Hz organ sub + eerie low cello minor-second pad + muffled vent rumble, ZERO bright hiss)
    this.register(
      'ambient_hum',
      buildWave(
        6.0,
        sr,
        (t, _i, brown) => {
          const sub = Math.sin(t * Math.PI * 2 * 38 + Math.sin(t * 0.45) * 0.45) * 0.34;
          const bassPad = Math.sin(t * Math.PI * 2 * 57) * 0.22;
          const swell = 0.5 + 0.5 * Math.sin((t / 6.0) * Math.PI * 2);
          const minorSecondA = Math.sin(t * Math.PI * 2 * 98) * 0.1 * swell;
          const minorSecondB = Math.sin(t * Math.PI * 2 * 103.8) * 0.1 * swell;
          const deepRumble = brown * 0.16 * (0.7 + 0.3 * Math.sin(t * 0.9));
          return (sub + bassPad + minorSecondA + minorSecondB + deepRumble) * 0.65;
        },
        { lowPassHz: 260 }
      ),
      { loop: true, category: 'ambient', baseVolume: 0.48 }
    );

    // 2. Terrifying Deep Chase Pulse (heavy subterranean drum + bowed low contrabass tension, NO harsh noise)
    this.register(
      'chase_music',
      buildWave(
        1.6,
        sr,
        (t, _i, brown) => {
          const beat = (t * 2.5) % 1;
          const kickEnv = Math.exp(-beat * 8.0);
          const kick = Math.sin(t * Math.PI * 2 * (40 + kickEnv * 50)) * kickEnv * 0.78;
          const celloA = Math.sin(t * Math.PI * 2 * (110 + Math.sin(t * 14) * 2.5)) * 0.24;
          const celloB = Math.sin(t * Math.PI * 2 * (116.5 + Math.cos(t * 17) * 3.0)) * 0.24;
          const subPulse = Math.sin(t * Math.PI * 2 * 55) * 0.22;
          const darkThud = brown * kickEnv * 0.28;
          return (kick + celloA + celloB + subPulse + darkThud) * 0.72;
        },
        { lowPassHz: 420 }
      ),
      { loop: true, category: 'music', baseVolume: 0.0 }
    );

    // 3. Muffled Concrete Footsteps (warm boot heel thud + low concrete crunch + tunnel reverb)
    this.register(
      'footstep_walk',
      buildWave(
        0.4,
        sr,
        (t, _i, brown) => {
          const env = Math.exp(-t * 30);
          const heel = Math.sin(t * Math.PI * 2 * (105 - t * 320)) * 0.72;
          const sole = brown * 0.42;
          return (heel + sole) * env;
        },
        { tunnelEcho: true, lowPassHz: 560 }
      ),
      { category: 'sfx', baseVolume: 0.48 }
    );

    this.register(
      'footstep_run',
      buildWave(
        0.44,
        sr,
        (t, _i, brown) => {
          const env = Math.exp(-t * 24);
          const slam = Math.sin(t * Math.PI * 2 * (128 - t * 360)) * 0.85;
          const sole = brown * 0.55;
          return (slam + sole) * env;
        },
        { tunnelEcho: true, lowPassHz: 680 }
      ),
      { category: 'sfx', baseVolume: 0.62 }
    );

    // 4. Tactile Mechanical Flashlight Click (clean plastic switch snap)
    this.register(
      'flashlight_click',
      buildWave(
        0.06,
        sr,
        (t, _i, brown) => {
          const env = Math.exp(-t * 95);
          return (Math.sin(t * Math.PI * 2 * 760) * 0.6 + brown * 0.3) * env;
        },
        { lowPassHz: 1400 }
      ),
      { category: 'sfx', baseVolume: 0.48 }
    );

    // 5. Heavy Steel Door Open (deep deadbolt clunk + warm hydraulic creak + corridor echo)
    this.register(
      'door_open',
      buildWave(
        0.85,
        sr,
        (t, _i, brown) => {
          const latch = t < 0.09 ? Math.sin(t * Math.PI * 2 * 220) * Math.exp(-t * 38) * 0.7 : 0;
          const moveEnv = t > 0.04 && t < 0.55 ? Math.sin(((t - 0.04) / 0.51) * Math.PI) : 0;
          const hydraulic = brown * 0.35 * moveEnv;
          const steelCreak = Math.sin(t * Math.PI * 2 * (76 + Math.sin(t * 7) * 11)) * moveEnv * 0.42;
          return latch + hydraulic + steelCreak;
        },
        { tunnelEcho: true, lowPassHz: 520 }
      ),
      { category: 'sfx', baseVolume: 0.66 }
    );

    // 6. Locked Door Heavy Clank
    this.register(
      'door_locked',
      buildWave(
        0.38,
        sr,
        (t) => {
          const env = Math.exp(-t * 24);
          return (Math.sin(t * Math.PI * 2 * 185) * 0.55 + Math.sin(t * Math.PI * 2 * 310) * 0.35) * env;
        },
        { tunnelEcho: true, lowPassHz: 750 }
      ),
      { category: 'sfx', baseVolume: 0.56 }
    );

    // 7. Item Pickup (soft wooden/metallic chime)
    this.register(
      'pickup',
      buildWave(
        0.24,
        sr,
        (t) => {
          const env = Math.exp(-t * 16);
          const freq = t < 0.08 ? 440 : 587;
          return Math.sin(t * Math.PI * 2 * freq) * env * 0.48;
        },
        { lowPassHz: 1600 }
      ),
      { category: 'sfx', baseVolume: 0.48 }
    );

    // 8. Heavy Diesel Generator Startup (deep turbine rumble)
    this.register(
      'generator_start',
      buildWave(
        1.5,
        sr,
        (t, _i, brown) => {
          const freq = 34 + Math.min(1, t / 0.9) * 68;
          const env = Math.min(1, t * 4.5) * Math.exp(-Math.max(0, t - 0.9) * 2.0);
          const motor = Math.sin(t * Math.PI * 2 * freq) * 0.62 + Math.sin(t * Math.PI * 2 * freq * 1.99) * 0.25;
          const chug = brown * 0.28;
          return (motor + chug) * env;
        },
        { tunnelEcho: true, lowPassHz: 460 }
      ),
      { category: 'sfx', baseVolume: 0.74 }
    );

    // 9. Eerie Low-Frequency Radio Transmission (warm muffled interference + phantom tones, NO shrill static)
    this.register(
      'radio_static',
      buildWave(
        1.05,
        sr,
        (t, _i, brown) => {
          const pulse = 0.55 + 0.45 * Math.sin(t * 16);
          const phantomVoice =
            Math.sin(t * Math.PI * 2 * (195 + Math.sin(t * 9) * 35)) * 0.26 * pulse +
            Math.sin(t * Math.PI * 2 * (310 + Math.cos(t * 11) * 25)) * 0.14;
          const warmRumble = brown * 0.36 * pulse;
          const env = Math.min(1, t * 10) * Math.min(1, (1.05 - t) * 8);
          return (phantomVoice + warmRumble) * env;
        },
        { tunnelEcho: true, lowPassHz: 620 }
      ),
      { category: 'sfx', baseVolume: 0.56 }
    );

    // 10. Echoing Hollow Pipe Impact
    this.register(
      'metal_clang',
      buildWave(
        1.5,
        sr,
        (t) => {
          const env = Math.exp(-t * 3.4);
          const hit =
            Math.sin(t * Math.PI * 2 * 146) * 0.45 +
            Math.sin(t * Math.PI * 2 * 220) * 0.34 +
            Math.sin(t * Math.PI * 2 * 293) * 0.22 +
            Math.sin(t * Math.PI * 2 * 392) * 0.12;
          return hit * env;
        },
        { tunnelEcho: true, lowPassHz: 820 }
      ),
      { category: 'sfx', baseVolume: 0.64 }
    );

    // 11. Muted Keypad Beep
    this.register(
      'keypad_beep',
      buildWave(
        0.075,
        sr,
        (t) => Math.sin(t * Math.PI * 2 * 740) * Math.exp(-t * 36) * 0.44,
        { lowPassHz: 1500 }
      ),
      { category: 'sfx', baseVolume: 0.44 }
    );

    // 12. Monster Heavy Stalking Step (deep bone-chilling corridor thud)
    this.register(
      'monster_step',
      buildWave(
        0.6,
        sr,
        (t, _i, brown) => {
          const stomp = Math.sin(t * Math.PI * 2 * (56 - t * 80)) * Math.exp(-t * 13) * 0.92;
          const drag = brown * Math.exp(-t * 9) * 0.38;
          return stomp + drag;
        },
        { tunnelEcho: true, lowPassHz: 340 }
      ),
      { category: 'sfx', baseVolume: 0.95 }
    );

    // 13. Monster Deep Guttural Breath / Hollow Growl (warm vocal throat rumble, NO bright fuzz)
    this.register(
      'monster_breath',
      buildWave(
        1.35,
        sr,
        (t, _i, brown) => {
          const env = Math.sin((t / 1.35) * Math.PI);
          const throat = Math.sin(t * Math.PI * 2 * 64 + Math.sin(t * 21) * 1.4) * 0.45;
          const formant = Math.sin(t * Math.PI * 2 * 132 + Math.sin(t * 13) * 0.9) * 0.25;
          const exhale = brown * 0.48;
          return (throat + formant + exhale) * env * 0.78;
        },
        { tunnelEcho: true, lowPassHz: 360 }
      ),
      { category: 'sfx', baseVolume: 0.88 }
    );

    // 14. Monster Detection Horror Sting (deep sub-drop + eerie low brass horror chord, ZERO shrill shriek)
    this.register(
      'monster_detect',
      buildWave(
        1.5,
        sr,
        (t, _i, brown) => {
          const boomEnv = Math.exp(-t * 3.6);
          const subDrop = Math.sin(t * Math.PI * 2 * (88 - t * 44)) * boomEnv * 0.85;
          const stingEnv = Math.exp(-t * 1.9);
          const lowHornA = Math.sin(t * Math.PI * 2 * 146.8) * 0.34;
          const lowHornB = Math.sin(t * Math.PI * 2 * 155.6) * 0.34; // eerie minor 2nd
          const lowHornC = Math.sin(t * Math.PI * 2 * 220.0) * 0.22;
          const growl = brown * Math.exp(-t * 3.0) * 0.35;
          return subDrop + (lowHornA + lowHornB + lowHornC) * stingEnv + growl;
        },
        { tunnelEcho: true, lowPassHz: 540 }
      ),
      { category: 'sfx', baseVolume: 0.92 }
    );

    // 15. Deep Chest Heartbeat
    this.register(
      'heartbeat',
      buildWave(
        0.55,
        sr,
        (t) => {
          const lub = Math.exp(-Math.pow((t - 0.08) / 0.032, 2));
          const dub = Math.exp(-Math.pow((t - 0.24) / 0.038, 2)) * 0.78;
          const thump = Math.sin(t * Math.PI * 2 * 44);
          return thump * (lub + dub) * 0.92;
        },
        { lowPassHz: 200 }
      ),
      { category: 'sfx', baseVolume: 0.82 }
    );

    // 16. Soft UI Click
    this.register(
      'ui_click',
      buildWave(
        0.045,
        sr,
        (t) => Math.sin(t * Math.PI * 2 * 520) * Math.exp(-t * 55) * 0.34,
        { lowPassHz: 1200 }
      ),
      { category: 'sfx', baseVolume: 0.42 }
    );
  }

  private register(
    key: SoundKey,
    src: string,
    opts: { loop?: boolean; category: 'music' | 'sfx' | 'ambient'; baseVolume: number }
  ): void {
    const howl = new Howl({
      src: [src],
      loop: Boolean(opts.loop),
      volume: opts.baseVolume,
      preload: true,
    });
    this.sounds.set(key, {
      howl,
      category: opts.category,
      baseVolume: opts.baseVolume,
    });
  }

  applySettings(settings: GameSettings): void {
    this.settings = settings;
    Howler.volume(settings.masterVolume);
    this.sounds.forEach((entry, key) => {
      if (key === 'chase_music') {
        entry.howl.volume(this.chaseLevel * settings.musicVolume * 0.85);
      } else if (entry.category === 'music' || entry.category === 'ambient') {
        entry.howl.volume(entry.baseVolume * settings.musicVolume);
      } else {
        entry.howl.volume(entry.baseVolume * settings.sfxVolume);
      }
    });
  }

  startAmbient(): void {
    this.init();
    const amb = this.sounds.get('ambient_hum');
    if (amb && this.ambientId === null) {
      amb.howl.volume(amb.baseVolume * this.settings.musicVolume);
      this.ambientId = amb.howl.play();
    }
    const chase = this.sounds.get('chase_music');
    if (chase && this.chaseId === null) {
      chase.howl.volume(0);
      this.chaseId = chase.howl.play();
    }
  }

  stopAllLoops(): void {
    if (this.ambientId !== null) {
      this.sounds.get('ambient_hum')?.howl.stop(this.ambientId);
      this.ambientId = null;
    }
    if (this.chaseId !== null) {
      this.sounds.get('chase_music')?.howl.stop(this.chaseId);
      this.chaseId = null;
    }
  }

  setChaseIntensity(intensity: number): void {
    this.chaseLevel = THREE.MathUtils.clamp(intensity, 0, 1);
    const chase = this.sounds.get('chase_music');
    if (chase && this.chaseId !== null) {
      chase.howl.volume(this.chaseLevel * this.settings.musicVolume * 0.85, this.chaseId);
    }
  }

  play(key: SoundKey, volumeMultiplier = 1): void {
    if (!this.initialized) this.init();
    this.unlockAudioContext();
    const entry = this.sounds.get(key);
    if (!entry) return;
    const catVol = entry.category === 'sfx' ? this.settings.sfxVolume : this.settings.musicVolume;
    const id = entry.howl.play();
    entry.howl.stereo(0, id);
    entry.howl.volume(THREE.MathUtils.clamp(entry.baseVolume * catVol * volumeMultiplier, 0, 1), id);
  }

  playSpatial(key: SoundKey, worldPos: THREE.Vector3, maxDistance = 26): void {
    if (!this.initialized) this.init();
    this.unlockAudioContext();
    const entry = this.sounds.get(key);
    if (!entry || !this.camera) {
      this.play(key, 0.55);
      return;
    }

    this.camera.getWorldPosition(_listenerPos);
    const dist = _listenerPos.distanceTo(worldPos);
    if (dist > maxDistance) return;

    const attenuation = Math.pow(Math.max(0, 1 - dist / maxDistance), 1.35);
    this.camera.getWorldDirection(_listenerForward);
    _listenerForward.y = 0;
    _listenerForward.normalize();
    _listenerRight.crossVectors(_listenerForward, _up).normalize();

    _sourceDelta.subVectors(worldPos, _listenerPos);
    _sourceDelta.y = 0;
    if (_sourceDelta.lengthSq() > 0.0001) {
      _sourceDelta.normalize();
    }
    const pan = THREE.MathUtils.clamp(_sourceDelta.dot(_listenerRight), -0.95, 0.95);

    const catVol = entry.category === 'sfx' ? this.settings.sfxVolume : this.settings.musicVolume;
    const id = entry.howl.play();
    entry.howl.stereo(pan, id);
    entry.howl.volume(THREE.MathUtils.clamp(entry.baseVolume * catVol * attenuation, 0, 1), id);
  }

  dispose(): void {
    this.stopAllLoops();
    this.sounds.forEach((entry) => entry.howl.unload());
    this.sounds.clear();
  }
}
