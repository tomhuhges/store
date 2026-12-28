export { loadFiles as load } from './files.js';

const KEY = 'keep-or-bin';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const auth = null;

export function watchMarks(onMarks) {
  onMarks(read());
  return () => {};
}

export async function saveMark(item, mark) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), [item.id]: mark }));
}
