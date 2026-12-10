// ============================================================
//  PERFORMANCE: merge every static mesh into a few big ones (engine/mesh.js).
//  Thousands of draw calls become a few dozen. Moving things (NPCs, animals,
//  bees) and camera blockers are left alone. Imported by main.js right after
//  the last world module, so it runs once the village is built.
// ============================================================
import { mergeStatic } from '../engine/mesh.js';

mergeStatic();
