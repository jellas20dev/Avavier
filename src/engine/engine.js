// ============================================================
//  ENGINE — Babylon.js setup: canvas, scene, camera, lights, shadows, fog.
//  Babylon is loaded as a global script (window.BABYLON) by index.html.
//  The scene is right-handed, so +Z is "south" and rotations work like
//  the rest of the code expects (rotation.y = atan2(dx, dz) faces +Z).
// ============================================================
export const B = window.BABYLON;

export const canvas = document.createElement('canvas');
canvas.id = 'view';
document.body.prepend(canvas);

export const engine = new B.Engine(canvas, true, { stencil: false, powerPreference: 'high-performance' }, false);
engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 2));

export const scene = new B.Scene(engine);
scene.useRightHandedSystem = true;
scene.skipPointerMovePicking = true;   // we never pick with the mouse: saves work every frame
scene.ambientColor = new B.Color3(0, 0, 0);
scene.clearColor = new B.Color4(0.66, 0.85, 1, 1);
scene.fogMode = B.Scene.FOGMODE_LINEAR;
scene.fogColor = new B.Color3(0.66, 0.85, 1);
scene.fogStart = 90;
scene.fogEnd = 260;

export const camera = new B.FreeCamera('camera', new B.Vector3(0, 5, 10), scene);
camera.inputs.clear();                 // the game moves the camera itself
camera.fov = 60 * Math.PI / 180;
camera.minZ = 0.1;
camera.maxZ = 700;

// Sky light from above, ground bounce from below
export const hemi = new B.HemisphericLight('hemi', new B.Vector3(0, 1, 0), scene);
hemi.diffuse = new B.Color3(0.91, 0.96, 1);
hemi.groundColor = new B.Color3(0.35, 0.48, 0.23);
hemi.specular = new B.Color3(0, 0, 0);

// The sun (and the moon at night): the only light that casts shadows.
// Its shadow box is 80 x 80 around the player and moves with them.
export const sun = new B.DirectionalLight('sun', new B.Vector3(-0.5, -1, -0.3), scene);
sun.diffuse = new B.Color3(1, 0.95, 0.84);
sun.specular = new B.Color3(0, 0, 0);
sun.autoUpdateExtends = false;
sun.autoCalcShadowZBounds = false;
sun.orthoLeft = -40; sun.orthoRight = 40; sun.orthoTop = 40; sun.orthoBottom = -40;
sun.shadowMinZ = 1;
sun.shadowMaxZ = 150;

export const shadows = new B.ShadowGenerator(2048, sun);
shadows.usePercentageCloserFiltering = true;
shadows.filteringQuality = B.ShadowGenerator.QUALITY_MEDIUM;
shadows.bias = 0.0008;
shadows.normalBias = 0.02;

// Three.js-style light intensities -> Babylon's. The old renderer lit in linear
// space and then brightened the result for the screen; Babylon's standard
// material lights in screen space. This curve keeps the look about the same.
export const lightLevel = (i) => Math.pow(Math.max(0, i) / Math.PI, 1 / 2.2);
export function setLights(sunIntensity, hemiIntensity) {
  const h = lightLevel(hemiIntensity);
  hemi.intensity = h;
  sun.intensity = Math.max(0, lightLevel(sunIntensity + hemiIntensity) - h);
}
setLights(1.7, 0.9);

addEventListener('resize', () => engine.resize());

// World point -> screen pixels ({ x, y }), or null when it's behind the camera
const tp = new B.Vector3(), tout = new B.Vector3();
export function toScreen(x, y, z) {
  const w = engine.getRenderWidth(), h = engine.getRenderHeight();
  B.Vector3.ProjectToRef(tp.set(x, y, z), B.Matrix.IdentityReadOnly, scene.getTransformMatrix(), camera.viewport.toGlobal(w, h), tout);
  if (tout.z < 0 || tout.z > 1) return null;
  const k = innerWidth / w; // render pixels -> CSS pixels
  return { x: tout.x * k, y: tout.y * k };
}
