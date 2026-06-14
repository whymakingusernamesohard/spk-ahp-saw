const DEFAULT_CRITERIA = [
  { kode: "C1", nama: "Harga (juta Rp)", bobot: 0.23, tipe: "cost" },
  { kode: "C2", nama: "RAM (GB)", bobot: 0.11, tipe: "benefit" },
  { kode: "C3", nama: "SSD (GB)", bobot: 0.10, tipe: "benefit" },
  { kode: "C4", nama: "Performa CPU", bobot: 0.17, tipe: "benefit" },
  { kode: "C5", nama: "Performa VGA/GPU", bobot: 0.20, tipe: "benefit" },
  { kode: "C6", nama: "Layar (Hz)", bobot: 0.07, tipe: "benefit" },
  { kode: "C7", nama: "Berat (kg)", bobot: 0.05, tipe: "cost" },
  { kode: "C8", nama: "Baterai (Wh)", bobot: 0.07, tipe: "benefit" },
];

const DEFAULT_ALTERNATIVES = [
  { kode: "A1", nama: "ASUS Vivobook 14 A1404ZA i5-1235U Iris Xe", nilai: { C1: 6.8, C2: 8, C3: 512, C4: 130, C5: 55, C6: 60, C7: 1.40, C8: 42 } },
  { kode: "A2", nama: "Acer Aspire 5 A515-58P i5-1335U Iris Xe", nilai: { C1: 7.6, C2: 8, C3: 512, C4: 150, C5: 60, C6: 60, C7: 1.80, C8: 50 } },
  { kode: "A3", nama: "HP 14s i3-1215U UHD Graphics", nilai: { C1: 5.9, C2: 8, C3: 512, C4: 110, C5: 35, C6: 60, C7: 1.46, C8: 41 } },
  { kode: "A4", nama: "Lenovo IdeaPad Slim 3 Ryzen 5 7520U Radeon 610M", nilai: { C1: 6.4, C2: 8, C3: 512, C4: 135, C5: 45, C6: 60, C7: 1.63, C8: 47 } },
  { kode: "A5", nama: "Axioo Hype 5 Ryzen 5 7430U Radeon Vega", nilai: { C1: 6.2, C2: 8, C3: 256, C4: 160, C5: 65, C6: 60, C7: 1.45, C8: 45 } },
  { kode: "A6", nama: "Advan WorkPro i5-1035G7 Iris Plus", nilai: { C1: 4.9, C2: 8, C3: 256, C4: 80, C5: 50, C6: 60, C7: 1.90, C8: 45.6 } },
  { kode: "A7", nama: "ASUS TUF Gaming F15 i5-12500H RTX 3050", nilai: { C1: 12.5, C2: 16, C3: 512, C4: 210, C5: 180, C6: 144, C7: 2.20, C8: 56 } },
  { kode: "A8", nama: "MSI Thin 15 B13UC i5-13420H RTX 3050", nilai: { C1: 12.9, C2: 8, C3: 512, C4: 190, C5: 180, C6: 144, C7: 1.86, C8: 52.4 } },
  { kode: "A9", nama: "Acer Nitro V 15 i5-13420H RTX 4050", nilai: { C1: 14.7, C2: 16, C3: 512, C4: 190, C5: 230, C6: 144, C7: 2.10, C8: 57 } },
  { kode: "A10", nama: "Lenovo LOQ 15IRX9 i7-13650HX RTX 4060", nilai: { C1: 17.0, C2: 16, C3: 512, C4: 310, C5: 260, C6: 144, C7: 2.38, C8: 60 } },
];

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function fmt(value, digits = 4) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : "0.0000";
}

function cleanNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function buildTable(headers, rows, bestIndex = -1) {
  let html = "<thead><tr>";
  headers.forEach(header => html += `<th>${header}</th>`);
  html += "</tr></thead><tbody>";

  rows.forEach((row, index) => {
    html += `<tr class="${index === bestIndex ? "best" : ""}">`;
    row.forEach((cell, col) => {
      html += `<td class="${col === 1 ? "left" : ""}">${cell}</td>`;
    });
    html += "</tr>";
  });

  html += "</tbody>";
  return html;
}
