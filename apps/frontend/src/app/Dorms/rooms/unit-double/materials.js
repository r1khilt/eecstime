// Share the material builder while keeping the double's original finishes.
import { createMaterials as createUnitMaterials } from '../unit-triple/materials.js';
import { COLORS } from './spec.js';

export function createMaterials(THREE, options) {
  return createUnitMaterials(THREE, { ...options, colors: COLORS });
}
