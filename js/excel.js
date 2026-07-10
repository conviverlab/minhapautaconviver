import { STATUS_COLORS } from "./model.js";

const LABEL_FILL = "FFF4F5F7";
const EVENTO_FILL = "FFEEF1F6";
const RESPONSAVEL_FILL = "FF2F5597";
const RESPONSAVEL_FONT = "FFFFFFFF";

function argbFromHex(hex) {
  return "FF" + hex.replace("#", "").toUpperCase();
}

export async function exportBoardAsExcel(board) {
  const { default: ExcelJS } = await import("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/+esm");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Pauta");

  sheet.columns = [
    { key: "a", width: 4 },
    { key: "b", width: 46 },
    { key: "c", width: 4 },
    { key: "d", width: 18 },
    { key: "e", width: 14 },
    { key: "f", width: 18 },
    { key: "g", width: 34 },
    { key: "h", width: 34 },
  ];

  for (const group of board.groups) {
    if (group.cidade) {
      const row = sheet.addRow(["", "Cidade", "", group.cidade]);
      row.getCell(2).font = { bold: true };
      row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: LABEL_FILL } };
    }
    const nomeRow = sheet.addRow(["", "Empreendimento", "", group.nome]);
    nomeRow.getCell(2).font = { bold: true };
    nomeRow.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: LABEL_FILL } };

    for (const evento of group.eventos) {
      const eventoRow = sheet.addRow(["", evento.nome]);
      sheet.mergeCells(`B${eventoRow.number}:H${eventoRow.number}`);
      eventoRow.getCell(2).font = { bold: true, size: 12 };
      eventoRow.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: EVENTO_FILL } };
      eventoRow.getCell(2).border = { bottom: { style: "thin", color: { argb: "FF000000" } } };

      for (const item of evento.itens) {
        const checklistText = (item.checklist || [])
          .map((c) => `${c.done ? "[x]" : "[ ]"} ${c.text}`)
          .join("\n");

        const row = sheet.addRow([
          "",
          `- ${item.description}`,
          "",
          item.responsavel || "",
          item.data || "",
          item.status || "",
          item.observacao || "",
          checklistText,
        ]);

        row.getCell(2).alignment = { wrapText: true, vertical: "top" };
        row.getCell(7).alignment = { wrapText: true, vertical: "top" };
        row.getCell(8).alignment = { wrapText: true, vertical: "top" };

        if (item.responsavel) {
          row.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: RESPONSAVEL_FILL } };
          row.getCell(4).font = { color: { argb: RESPONSAVEL_FONT }, bold: true };
        }

        const statusColor = STATUS_COLORS[item.status];
        if (statusColor) {
          row.getCell(6).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: argbFromHex(statusColor.bg) },
          };
          row.getCell(6).font = { color: { argb: argbFromHex(statusColor.fg) }, bold: true };
        }
      }
    }
    sheet.addRow([]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pauta-${dateStamp()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function dateStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
