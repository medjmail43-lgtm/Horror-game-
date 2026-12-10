import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameSettings, GRAPHICS_PRESETS } from '../config';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class Renderer {
  readonly instance: THREE.WebGLRenderer;
  readonly isSoftwareGl: boolean;
  private pmremEnvTex: THREE.Texture | null = null;

  constructor(container: HTMLElement, settings: GameSettings) {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.instance = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
      stencil: false,
    });

    this.instance.outputColorSpace = THREE.SRGBColorSpace;
    this.instance.toneMapping = THREE.ACESFilmicToneMapping;
    this.instance.toneMappingExposure = 1.25;
    this.instance.shadowMap.type = THREE.PCFSoftShadowMap;
    this.instance.domElement.style.display = 'block';
    this.instance.domElement.style.width = '100%';
    this.instance.domElement.style.height = '100%';

    container.appendChild(this.instance.domElement);
    this.applySettings(settings, container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  }

  attachEnvironment(scene: THREE.Scene): void {
    const pmremGenerator = new THREE.PMREMGenerator(this.instance);
    const roomEnv = new RoomEnvironment();
    const rt = pmremGenerator.fromScene(roomEnv, 0.04);
    this.pmremEnvTex = rt.texture;
    scene.environment = this.pmremEnvTex;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmremGenerator.dispose();
  }

  applySettings(settings: GameSettings, width: number, height: number): void {
    const preset = GRAPHICS_PRESETS[settings.graphicsQuality];
    const effectiveScale = this.isSoftwareGl ? 1 : Math.min(preset.maxDpr, (window.devicePixelRatio || 1) * settings.renderScale);
    this.instance.setPixelRatio(Math.max(0.65, effectiveScale));
    this.instance.setSize(Math.max(1, width), Math.max(1, height), false);
    this.instance.shadowMap.enabled = !this.isSoftwareGl && preset.shadows;
    this.instance.shadowMap.needsUpdate = true;
  }

  compile(scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.isSoftwareGl) {
      this.instance.compile(scene, camera);
    }
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.instance.render(scene, camera);
  }

  dispose(): void {
    this.pmremEnvTex?.dispose();
    this.instance.dispose();
    this.instance.domElement.remove();
  }
}
