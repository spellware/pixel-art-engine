/**
 * @file Shared test helpers.
 * @copyright SpellWare
 * @license SpellWare License
 * @author Naomi Carrigan
 */
import type { Sprite } from "../src/types/index.js";

const pixelValues = (sprite: Sprite): Array<number> => {
  return [ ...sprite.pixels ];
};

export { pixelValues };
