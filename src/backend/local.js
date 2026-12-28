import { loadFiles } from './files.js';

const KEY = 'tomshop-marks';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const auth = null;
export const saved = () => null;
export const load = loadFiles;

export function watchMarks(onMarks) {
  onMarks(read());
  return () => {};
}

export async function saveMark(item, mark) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), [item.id]: mark }));
}
