const KEY = "pautaApp:boardData:v2";

export function loadBoard() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.groups)) return null;
    return parsed;
  } catch (e) {
    console.error("Falha ao carregar dados salvos", e);
    return null;
  }
}

export function saveBoard(board) {
  localStorage.setItem(KEY, JSON.stringify(board));
}
