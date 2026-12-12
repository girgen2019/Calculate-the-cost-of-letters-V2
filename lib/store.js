/** @format */

// A tiny store: one object with the app data, and listeners that run when it changes.
// set() takes only the changed fields; listeners are not called if nothing really changed.
export function createStore(initial) {
  let current = { ...initial };
  const listeners = new Set();
  let notifying = false;

  return {
    get: () => current,

    set(patch) {
      const changed = Object.keys(patch).some((key) => !Object.is(current[key], patch[key]));
      if (!changed) return;
      const previous = current;
      current = { ...current, ...patch };
      // A listener may call set() too (a value counted from other values). Then that change waits
      // for the next round, so every listener in a round sees the same data, in the right order.
      if (notifying) return;
      notifying = true;
      try {
        let before = previous;
        while (before !== current) {
          const now = current;
          listeners.forEach((listener) => listener(now, before));
          before = now;
        }
      } finally {
        notifying = false;
      }
    },

    // Returns a function that removes the listener
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    // Runs onChange(value) now and every time select(state) gives a new value
    watch(select, onChange) {
      onChange(select(current));
      return this.subscribe((state, previous) => {
        const value = select(state);
        if (!Object.is(value, select(previous))) onChange(value);
      });
    },
  };
}
