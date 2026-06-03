const MAX_HISTORY = 20;

// In-memory store: userId -> messages[]
const store = new Map();

export function getHistory(userId) {
  return store.get(userId) ?? [];
}

export function addMessage(userId, role, content) {
  const history = store.get(userId) ?? [];
  history.push({ role, content });
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }
  store.set(userId, history);
}

export function clearHistory(userId) {
  store.delete(userId);
}
