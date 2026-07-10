import { STATUS_OPTIONS, STATUS_COLORS, DEFAULT_RESPONSAVEIS, newBoard, newGroup, newEvento, newItem, newChecklistEntry } from "./model.js";
import { loadBoard, saveBoard } from "./storage.js";
import { exportBoardAsJSON, mergeImport } from "./jsonio.js";
import { exportBoardAsExcel } from "./excel.js";

let board = loadBoard() || newBoard();

// in-memory-only UI state (not persisted)
const collapsedGroups = new Set();
const collapsedEventos = new Set();
const expandedItems = new Set();

const boardEl = document.getElementById("board");
const emptyStateEl = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterResponsavelEl = document.getElementById("filterResponsavel");
const filterStatusEl = document.getElementById("filterStatus");
const fileInput = document.getElementById("fileInput");
const toastEl = document.getElementById("toast");

const responsavelDatalist = document.createElement("datalist");
responsavelDatalist.id = "responsaveis-list";
document.body.appendChild(responsavelDatalist);

function persist() {
  saveBoard(board);
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add("hidden"), 2600);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function allResponsaveis() {
  const set = new Set(DEFAULT_RESPONSAVEIS);
  for (const g of board.groups) for (const e of g.eventos) for (const it of e.itens) if (it.responsavel) set.add(it.responsavel);
  return [...set].sort();
}

function refreshResponsavelOptions() {
  const names = allResponsaveis();
  responsavelDatalist.innerHTML = "";
  for (const name of names) {
    const opt = document.createElement("option");
    opt.value = name;
    responsavelDatalist.appendChild(opt);
  }
  const current = filterResponsavelEl.value;
  filterResponsavelEl.innerHTML = '<option value="">Todos os responsáveis</option>';
  for (const name of names) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    filterResponsavelEl.appendChild(opt);
  }
  if (names.includes(current)) filterResponsavelEl.value = current;
}

function initStatusFilter() {
  filterStatusEl.innerHTML = '<option value="">Todos os status</option>';
  for (const status of STATUS_OPTIONS) {
    const opt = document.createElement("option");
    opt.value = status;
    opt.textContent = status;
    filterStatusEl.appendChild(opt);
  }
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function makeConfirmButton({ className, title, idleLabel, confirmLabel, onConfirm }) {
  let confirming = false;
  let revertTimer = null;
  const btn = el("button", {
    class: className,
    title,
    onclick: () => {
      if (!confirming) {
        confirming = true;
        btn.textContent = confirmLabel;
        btn.classList.add("btn-danger");
        revertTimer = setTimeout(() => {
          confirming = false;
          btn.textContent = idleLabel;
        }, 3000);
      } else {
        clearTimeout(revertTimer);
        onConfirm();
      }
    },
  }, idleLabel);
  return btn;
}

function applyStatusStyle(selectEl, status) {
  const c = STATUS_COLORS[status] || STATUS_COLORS["Não iniciado"];
  selectEl.style.background = c.bg;
  selectEl.style.color = c.fg;
}

function updateRowDataset(rowEl, item) {
  rowEl.dataset.responsavel = item.responsavel || "";
  rowEl.dataset.status = item.status || "";
  rowEl.dataset.searchtext = `${item.description} ${item.observacao}`.toLowerCase();
}

// --- Board / Group ---

function renderBoard() {
  boardEl.innerHTML = "";
  emptyStateEl.classList.toggle("hidden", board.groups.length > 0);
  for (const group of board.groups) {
    boardEl.appendChild(renderGroup(group));
  }
  refreshResponsavelOptions();
  applyFilters();
}

function renderGroup(group) {
  const bodyEl = el("div", { class: "group-body" + (collapsedGroups.has(group.id) ? " collapsed" : "") });

  const collapseBtn = el("button", {
    class: "icon-btn",
    title: "Recolher/expandir",
    onclick: () => {
      collapsedGroups.has(group.id) ? collapsedGroups.delete(group.id) : collapsedGroups.add(group.id);
      bodyEl.classList.toggle("collapsed");
    },
  }, collapsedGroups.has(group.id) ? "▸" : "▾");

  const cidadeInput = el("input", {
    class: "group-cidade",
    type: "text",
    value: group.cidade,
    placeholder: "Cidade (opcional)",
    oninput: (e) => {
      group.cidade = e.target.value;
      persist();
    },
  });

  const nomeInput = el("input", {
    class: "group-name",
    type: "text",
    value: group.nome,
    placeholder: "Empreendimento / categoria",
    oninput: (e) => {
      group.nome = e.target.value;
      persist();
    },
  });

  const countEl = el("span", { class: "group-count" }, "");

  const deleteBtn = makeConfirmButton({
    className: "icon-btn",
    title: "Excluir grupo (clique 2x para confirmar)",
    idleLabel: "🗑",
    confirmLabel: "Confirmar exclusão?",
    onConfirm: () => {
      board.groups = board.groups.filter((g) => g.id !== group.id);
      persist();
      renderBoard();
    },
  });

  const header = el("div", { class: "group-header" }, [collapseBtn, cidadeInput, nomeInput, countEl, deleteBtn]);
  const groupEl = el("div", { class: "group", id: `group-${group.id}` }, [header, bodyEl]);
  groupEl._countEl = countEl;
  groupEl._bodyEl = bodyEl;

  renderGroupBody(group, bodyEl);
  return groupEl;
}

function updateGroupCount(group, bodyEl) {
  const groupEl = bodyEl.closest(".group");
  if (!groupEl || !groupEl._countEl) return;
  const totalItens = group.eventos.reduce((sum, e) => sum + e.itens.length, 0);
  groupEl._countEl.textContent = `${group.eventos.length} evento(s) · ${totalItens} tarefa(s)`;
}

function renderGroupBody(group, bodyEl) {
  bodyEl.innerHTML = "";
  for (const evento of group.eventos) {
    bodyEl.appendChild(renderEvento(group, evento, bodyEl));
  }
  bodyEl.appendChild(renderAddEventoRow(group, bodyEl));
  updateGroupCount(group, bodyEl);
}

function renderAddEventoRow(group, groupBodyEl) {
  const input = el("input", {
    type: "text",
    placeholder: "+ Novo evento/demanda... ex: [Evento] descrição da 1ª tarefa — Enter",
  });
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const raw = input.value.trim();
    if (!raw) return;
    const match = raw.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
    const eventoNome = match ? match[1].trim() : raw;
    const description = match ? match[2].trim() : "";
    if (!eventoNome) return;

    let evento = group.eventos.find((e) => e.nome.trim().toLowerCase() === eventoNome.toLowerCase());
    if (!evento) {
      evento = newEvento(eventoNome);
      group.eventos.push(evento);
    }
    if (description) {
      evento.itens.push(newItem({ description, data: todayISO() }));
    }
    persist();
    renderGroupBody(group, groupBodyEl);
    refreshResponsavelOptions();
    applyFilters();
    const newInput = groupBodyEl.querySelector(":scope > .add-evento-row input");
    if (newInput) newInput.focus();
  });
  return el("div", { class: "add-item-row add-evento-row" }, [input]);
}

// --- Evento ---

function renderEvento(group, evento, groupBodyEl) {
  const bodyEl = el("div", { class: "evento-body" + (collapsedEventos.has(evento.id) ? " collapsed" : "") });

  const collapseBtn = el("button", {
    class: "icon-btn",
    title: "Recolher/expandir",
    onclick: () => {
      collapsedEventos.has(evento.id) ? collapsedEventos.delete(evento.id) : collapsedEventos.add(evento.id);
      bodyEl.classList.toggle("collapsed");
    },
  }, collapsedEventos.has(evento.id) ? "▸" : "▾");

  const nomeInput = el("input", {
    class: "evento-name",
    type: "text",
    value: evento.nome,
    placeholder: "Nome do evento/demanda",
    oninput: (e) => {
      evento.nome = e.target.value;
      persist();
    },
  });

  const countEl = el("span", { class: "evento-count" }, `${evento.itens.length} tarefa(s)`);

  const deleteBtn = makeConfirmButton({
    className: "icon-btn",
    title: "Excluir evento (clique 2x para confirmar)",
    idleLabel: "🗑",
    confirmLabel: "Confirmar?",
    onConfirm: () => {
      group.eventos = group.eventos.filter((e) => e.id !== evento.id);
      persist();
      renderGroupBody(group, groupBodyEl);
      applyFilters();
    },
  });

  const header = el("div", { class: "evento-header" }, [collapseBtn, nomeInput, countEl, deleteBtn]);
  const eventoEl = el("div", { class: "evento", id: `evento-${evento.id}` }, [header, bodyEl]);
  eventoEl._countEl = countEl;
  eventoEl._bodyEl = bodyEl;

  renderEventoBody(evento, bodyEl);
  return eventoEl;
}

function renderEventoBody(evento, bodyEl) {
  bodyEl.innerHTML = "";
  for (const item of evento.itens) {
    bodyEl.appendChild(renderItem(evento, item, bodyEl));
  }
  bodyEl.appendChild(renderAddItemRow(evento, bodyEl));
  const eventoEl = bodyEl.closest(".evento");
  if (eventoEl && eventoEl._countEl) eventoEl._countEl.textContent = `${evento.itens.length} tarefa(s)`;
}

function renderAddItemRow(evento, eventoBodyEl) {
  const input = el("input", {
    type: "text",
    placeholder: "+ Nova tarefa... Enter para adicionar",
  });
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const description = input.value.trim();
    if (!description) return;
    evento.itens.push(newItem({ description, data: todayISO() }));
    persist();
    renderEventoBody(evento, eventoBodyEl);
    refreshResponsavelOptions();
    applyFilters();
    const newInput = eventoBodyEl.querySelector(".add-item-row input");
    if (newInput) newInput.focus();
  });
  return el("div", { class: "add-item-row" }, [input]);
}

// --- Item ---

function renderItem(evento, item, eventoBodyEl) {
  const descTextarea = el("textarea", {
    class: "item-desc",
    rows: "1",
    oninput: (e) => {
      item.description = e.target.value;
      persist();
      updateRowDataset(rowEl, item);
    },
  });
  descTextarea.value = item.description;

  const respInput = el("input", {
    type: "text",
    list: "responsaveis-list",
    value: item.responsavel,
    placeholder: "Responsável",
    oninput: (e) => {
      item.responsavel = e.target.value;
      persist();
      updateRowDataset(rowEl, item);
    },
    onblur: refreshResponsavelOptions,
  });

  const dataInput = el("input", {
    type: "date",
    value: item.data || "",
    onchange: (e) => {
      item.data = e.target.value;
      persist();
    },
  });

  const statusSelect = el("select", { class: "status-select" });
  for (const status of STATUS_OPTIONS) {
    const opt = el("option", { value: status }, status);
    if (status === item.status) opt.selected = true;
    statusSelect.appendChild(opt);
  }
  applyStatusStyle(statusSelect, item.status);
  statusSelect.addEventListener("change", (e) => {
    item.status = e.target.value;
    persist();
    applyStatusStyle(statusSelect, item.status);
    updateRowDataset(rowEl, item);
  });

  const detailsEl = el("div", { class: "item-details hidden" });
  buildItemDetails(detailsEl, evento, item, () => rowEl, eventoBodyEl);

  const expandBtn = el("button", {
    class: "icon-btn expand-btn",
    title: "Detalhes / checklist / observação",
    onclick: () => {
      const isHidden = detailsEl.classList.toggle("hidden");
      expandBtn.textContent = isHidden ? "⋯" : "▲";
      if (!isHidden) expandedItems.add(item.id); else expandedItems.delete(item.id);
    },
  }, expandedItems.has(item.id) ? "▲" : "⋯");
  if (expandedItems.has(item.id)) detailsEl.classList.remove("hidden");

  const rowEl = el("div", { class: "item-row" }, [descTextarea, respInput, dataInput, statusSelect, expandBtn]);
  const wrapper = el("div", {}, [rowEl, detailsEl]);
  updateRowDataset(rowEl, item);

  return wrapper;
}

function buildItemDetails(detailsEl, evento, item, getRowEl, eventoBodyEl) {
  const obsLabel = el("label", { class: "field-label" }, "Observação");
  const obsInput = el("textarea", {
    class: "observacao-input",
    oninput: (e) => {
      item.observacao = e.target.value;
      persist();
      const rowEl = getRowEl();
      if (rowEl) updateRowDataset(rowEl, item);
    },
  });
  obsInput.value = item.observacao || "";

  const checklistLabel = el("label", { class: "field-label" }, "Checklist");
  const checklistEl = el("div", { class: "checklist" });
  renderChecklist(checklistEl, item);

  const addChkInput = el("input", { type: "text", placeholder: "Adicionar item ao checklist... Enter" });
  addChkInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const text = addChkInput.value.trim();
    if (!text) return;
    item.checklist.push(newChecklistEntry(text));
    persist();
    renderChecklist(checklistEl, item);
    addChkInput.value = "";
    addChkInput.focus();
  });
  const addChkRow = el("div", { class: "add-checklist-row" }, [addChkInput]);

  const deleteItemBtn = makeConfirmButton({
    className: "btn",
    title: "Excluir tarefa (clique 2x para confirmar)",
    idleLabel: "Excluir tarefa",
    confirmLabel: "Confirmar exclusão?",
    onConfirm: () => {
      evento.itens = evento.itens.filter((it) => it.id !== item.id);
      persist();
      renderEventoBody(evento, eventoBodyEl);
      applyFilters();
    },
  });

  const footer = el("div", { class: "item-footer" }, [
    el("span", {}, `Criado em ${formatDate(item.createdAt)} · atualizado em ${formatDate(item.updatedAt)}`),
    deleteItemBtn,
  ]);

  detailsEl.append(obsLabel, obsInput, checklistLabel, checklistEl, addChkRow, footer);
}

function renderChecklist(checklistEl, item) {
  checklistEl.innerHTML = "";
  for (const entry of item.checklist) {
    const checkbox = el("input", {
      type: "checkbox",
      onchange: (e) => {
        entry.done = e.target.checked;
        persist();
        row.classList.toggle("done", entry.done);
      },
    });
    checkbox.checked = entry.done;

    const textInput = el("input", {
      type: "text",
      value: entry.text,
      oninput: (e) => {
        entry.text = e.target.value;
        persist();
      },
    });

    const removeBtn = el("button", {
      class: "icon-btn",
      title: "Remover",
      onclick: () => {
        item.checklist = item.checklist.filter((c) => c.id !== entry.id);
        persist();
        renderChecklist(checklistEl, item);
      },
    }, "✕");

    const row = el("div", { class: "checklist-item" + (entry.done ? " done" : "") }, [checkbox, textInput, removeBtn]);
    checklistEl.appendChild(row);
  }
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// --- Filters ---

function applyFilters() {
  const search = searchInput.value.trim().toLowerCase();
  const respFilter = filterResponsavelEl.value;
  const statusFilter = filterStatusEl.value;
  const filtersActive = !!(search || respFilter || statusFilter);

  document.querySelectorAll(".group").forEach((groupEl) => {
    let groupVisibleCount = 0;
    groupEl.querySelectorAll(".evento").forEach((eventoEl) => {
      let eventoVisibleCount = 0;
      eventoEl.querySelectorAll(".item-row").forEach((rowEl) => {
        const matchesSearch = !search || rowEl.dataset.searchtext.includes(search) || eventoEl.querySelector(".evento-name").value.toLowerCase().includes(search);
        const matchesResp = !respFilter || rowEl.dataset.responsavel === respFilter;
        const matchesStatus = !statusFilter || rowEl.dataset.status === statusFilter;
        const visible = matchesSearch && matchesResp && matchesStatus;
        rowEl.style.display = visible ? "" : "none";
        const detailsEl = rowEl.nextElementSibling;
        if (detailsEl && detailsEl.classList.contains("item-details")) {
          detailsEl.style.display = visible ? "" : "none";
        }
        if (visible) eventoVisibleCount++;
      });
      eventoEl.style.display = filtersActive && eventoVisibleCount === 0 ? "none" : "";
      if (eventoVisibleCount > 0) groupVisibleCount++;
    });
    groupEl.style.display = filtersActive && groupVisibleCount === 0 ? "none" : "";
  });
}

// --- Toolbar wiring ---

document.getElementById("btnAddGroup").addEventListener("click", () => {
  const group = newGroup({ nome: "Novo grupo" });
  board.groups.push(group);
  persist();
  renderBoard();
  const groupEl = document.getElementById(`group-${group.id}`);
  const nameInput = groupEl && groupEl.querySelector(".group-name");
  if (nameInput) {
    nameInput.focus();
    nameInput.select();
  }
});

const btnMenu = document.getElementById("btnMenu");
const menuDropdown = document.getElementById("menuDropdown");
btnMenu.addEventListener("click", (e) => {
  e.stopPropagation();
  menuDropdown.classList.toggle("hidden");
});
document.addEventListener("click", () => menuDropdown.classList.add("hidden"));

document.getElementById("btnExportJson").addEventListener("click", () => {
  exportBoardAsJSON(board);
  showToast("JSON exportado.");
});

document.getElementById("btnExportExcel").addEventListener("click", async () => {
  showToast("Gerando Excel...");
  await exportBoardAsExcel(board);
  showToast("Excel exportado.");
});

document.getElementById("btnImportJson").addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    const { board: mergedBoard, summary } = mergeImport(board, payload);
    board = mergedBoard;
    persist();
    renderBoard();
    showToast(`Importado: ${summary.groupsCreated} grupo(s), ${summary.eventosCreated} evento(s), ${summary.itemsAdded} tarefa(s) nova(s), ${summary.itemsUpdated} atualizada(s).`);
  } catch (err) {
    console.error(err);
    showToast("Falha ao importar JSON: " + err.message);
  } finally {
    fileInput.value = "";
  }
});

searchInput.addEventListener("input", applyFilters);
filterResponsavelEl.addEventListener("change", applyFilters);
filterStatusEl.addEventListener("change", applyFilters);

// --- Init ---
initStatusFilter();
renderBoard();
