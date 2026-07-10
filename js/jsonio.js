import { uid, newChecklistEntry } from "./model.js";

export function exportBoardAsJSON(board) {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    groups: board.groups,
  };
  downloadFile(
    JSON.stringify(payload, null, 2),
    `pauta-${dateStamp()}.json`,
    "application/json"
  );
}

export function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function dateStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function sameText(a, b) {
  return (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();
}

/**
 * Merges an imported payload into the existing board (3 levels: group > evento > item).
 * - Groups match by id, else by cidade+nome (case-insensitive), else are created.
 * - Eventos match by id, else by nome within the group, else are created.
 * - Items with a matching id are updated (fields present in the import overwrite).
 * - Items without a matching id are appended as new.
 * Returns { board, summary } describing what changed.
 */
export function mergeImport(board, payload) {
  if (!payload || !Array.isArray(payload.groups)) {
    throw new Error("JSON inválido: esperado um objeto com a lista 'groups'.");
  }

  const summary = { groupsCreated: 0, eventosCreated: 0, itemsAdded: 0, itemsUpdated: 0 };
  const groups = board.groups.map((g) => ({ ...g, eventos: g.eventos.map((e) => ({ ...e, itens: [...e.itens] })) }));

  for (const incomingGroup of payload.groups) {
    let group = groups.find(
      (g) =>
        (incomingGroup.id && g.id === incomingGroup.id) ||
        (sameText(g.cidade, incomingGroup.cidade) && sameText(g.nome, incomingGroup.nome))
    );

    if (!group) {
      group = {
        id: incomingGroup.id || uid("grp"),
        cidade: (incomingGroup.cidade || "").trim(),
        nome: (incomingGroup.nome || "Sem nome").trim(),
        eventos: [],
      };
      groups.push(group);
      summary.groupsCreated++;
    }

    for (const incomingEvento of incomingGroup.eventos || []) {
      let evento = group.eventos.find(
        (e) =>
          (incomingEvento.id && e.id === incomingEvento.id) ||
          sameText(e.nome, incomingEvento.nome)
      );

      if (!evento) {
        evento = { id: incomingEvento.id || uid("evt"), nome: (incomingEvento.nome || "").trim(), itens: [] };
        group.eventos.push(evento);
        summary.eventosCreated++;
      }

      for (const incomingItem of incomingEvento.itens || []) {
        const existingIndex = incomingItem.id
          ? evento.itens.findIndex((it) => it.id === incomingItem.id)
          : -1;

        const checklist = (incomingItem.checklist || []).map((c) =>
          newChecklistEntry(c.text, c.done)
        );

        if (existingIndex >= 0) {
          const existing = evento.itens[existingIndex];
          evento.itens[existingIndex] = {
            ...existing,
            ...incomingItem,
            checklist: incomingItem.checklist ? checklist : existing.checklist,
            updatedAt: new Date().toISOString(),
          };
          summary.itemsUpdated++;
        } else {
          evento.itens.push({
            id: incomingItem.id || uid("item"),
            description: (incomingItem.description || "").trim(),
            responsavel: incomingItem.responsavel || "Victor Morais",
            data: incomingItem.data || "",
            status: incomingItem.status || "Não iniciado",
            observacao: incomingItem.observacao || "",
            checklist,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          summary.itemsAdded++;
        }
      }
    }
  }

  return { board: { ...board, groups }, summary };
}
