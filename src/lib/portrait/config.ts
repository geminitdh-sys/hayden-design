/** Portrait alignment: rotation is applied before bounding-box normalization. */
export const CONFIG = {
  modelRotY: 0,
  modelScale: 2.7,
  modelYOffset: -0.48,
  // These visor values use normalized model coordinates (height = 1.9).
  visorYOffset: 0.0,
  visorWidth: 0.235,
  visorClearance: 0.028,
};

export const MODEL_URL = "./assets/model/model.glb";
export const MODEL_HEIGHT = 1.9;
export default CONFIG;
