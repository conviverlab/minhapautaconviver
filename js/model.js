export const STATUS_OPTIONS = ["Não iniciado", "Em andamento", "Concluído", "Atrasado"];

export const STATUS_COLORS = {
  "Não iniciado": { bg: "#e5e7eb", fg: "#374151" },
  "Em andamento": { bg: "#fde047", fg: "#713f12" },
  "Concluído": { bg: "#4ade80", fg: "#14532d" },
  "Atrasado": { bg: "#f87171", fg: "#7f1d1d" },
};

export const DEFAULT_RESPONSAVEIS = ["Victor Morais", "Victor Lucas"];

export function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function newBoard() {
  return { version: 2, groups: [] };
}

export function newGroup({ cidade = "", nome = "" } = {}) {
  return { id: uid("grp"), cidade: cidade.trim(), nome: nome.trim(), eventos: [] };
}

export function newEvento(nome = "") {
  return { id: uid("evt"), nome: nome.trim(), itens: [] };
}

export function newItem({ description = "", responsavel = "Victor Morais", data = "", status = "Não iniciado", observacao = "", checklist = [] } = {}) {
  return {
    id: uid("item"),
    description: description.trim(),
    responsavel,
    data,
    status,
    observacao,
    checklist: checklist.map((c) => newChecklistEntry(c.text, c.done)),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function newChecklistEntry(text, done = false) {
  return { id: uid("chk"), text: (text || "").trim(), done: !!done };
}
