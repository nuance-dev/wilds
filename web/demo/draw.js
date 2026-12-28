// Demo pieces that exist only as code: hands the viewer something that can paint them at any size.
import { paint } from './shots.js';
export const painter = (shot) => (g, w, h, t) => paint(g, w, h, shot, t);
