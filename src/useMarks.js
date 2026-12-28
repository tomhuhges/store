import { useCallback, useEffect, useRef, useState } from 'react';
import { saved, saveMark, watchMarks } from '#backend';

export function useMarks(items) {
  const [marks, setMarks] = useState(() => saved()?.marks || {});
  const [status, setStatus] = useState(() => (saved() ? 'ready' : 'loading')); // loading | ready | offline
  const [error, setError] = useState('');
  const latest = useRef(marks);
  const queue = useRef({});

  const replace = useCallback((next) => {
    latest.current = next;
    setMarks(next);
  }, []);

  useEffect(() => {
    const failed = () => setStatus((s) => (s === 'ready' ? s : 'offline'));
    const timer = setTimeout(failed, 12000);
    const stop = watchMarks((next) => {
      // A choice still being written is newer than what just arrived.
      const writing = Object.keys(queue.current).map((id) => [id, latest.current[id]]);
      replace({ ...next, ...Object.fromEntries(writing) });
      setStatus('ready');
    }, failed);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [replace]);

  const mark = useCallback((id, change) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const value = { v: '', note: '', ...latest.current[id], ...change };
    replace({ ...latest.current, [id]: value });
    setError('');
    // One write at a time per item, in order.
    const write = (queue.current[id] || Promise.resolve())
      .then(() => saveMark(item, value))
      .catch(() => setError(`"${item.title}" did not save. Try it again.`))
      .finally(() => {
        if (queue.current[id] === write) delete queue.current[id];
      });
    queue.current[id] = write;
  }, [items, replace]);

  return { marks, mark, status, error };
}
