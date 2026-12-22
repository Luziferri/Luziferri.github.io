let cache: boolean | undefined;

/** whether this browser can draw the 3D scenes; without it, each page keeps its flat version */
export const hasWebgl = () => {
  if (cache === undefined) {
    try {
      const c = document.createElement("canvas");
      cache = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      cache = false;
    }
  }
  return cache;
};
