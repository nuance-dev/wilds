// The controls. PLACEHOLDER until the real ones are built, apart from opening the work.
import { mountWork } from './work.js';
export function mount({ S, w }) { const work = mountWork({ S, w }); return { work, step() {} }; }
