let criteria = deepClone(DEFAULT_CRITERIA.map(item => ({ ...item, bobotAwal: item.bobot })));
let alternatives = deepClone(DEFAULT_ALTERNATIVES);
let criteriaMatrix = [];
let alternativeMatrices = {};

const RI = { 1:0, 2:0, 3:0.58, 4:0.90, 5:1.12, 6:1.24, 7:1.32, 8:1.41, 9:1.45, 10:1.49 };

function syncCodes() {
  criteria.forEach((item, index) => item.kode = "C" + (index + 1));
  alternatives.forEach((item, index) => item.kode = "A" + (index + 1));

  alternatives.forEach(alt => {
    criteria.forEach(krit => {
      if (alt.nilai[krit.kode] === undefined) {
        alt.nilai[krit.kode] = 1;
      }
    });
  });
}

function pairwiseFromWeights(weights) {
  return weights.map(wi => weights.map(wj => wj === 0 ? 1 : wi / wj));
}

function generateCriteriaMatrix() {
  criteriaMatrix = pairwiseFromWeights(criteria.map(item => Math.max(cleanNumber(item.bobotAwal), 0.0001)));
}

function getAlternativeWeights(krit) {
  const raw = alternatives.map(item => Math.max(cleanNumber(item.nilai[krit.kode]), 0.0001));
  if (krit.tipe === "cost") {
    return raw.map(value => 1 / value);
  }
  return raw;
}

function generateAlternativeMatrices() {
  alternativeMatrices = {};
  criteria.forEach(krit => {
    alternativeMatrices[krit.kode] = pairwiseFromWeights(getAlternativeWeights(krit));
  });
}

function ensureMatrices() {
  if (!criteriaMatrix || criteriaMatrix.length !== criteria.length) {
    generateCriteriaMatrix();
  }

  criteria.forEach(krit => {
    if (!alternativeMatrices[krit.kode] || alternativeMatrices[krit.kode].length !== alternatives.length) {
      alternativeMatrices[krit.kode] = pairwiseFromWeights(getAlternativeWeights(krit));
    }
  });
}

function renderInputs(regenerate = true) {
  syncCodes();

  if (regenerate) {
    generateCriteriaMatrix();
    generateAlternativeMatrices();
  } else {
    ensureMatrices();
  }

  document.getElementById("countKriteria").textContent = criteria.length;
  document.getElementById("countAlternatif").textContent = alternatives.length;

  renderCriteriaInput();
  renderAlternativeInput();
  renderMatrixInputs();
  renderAlternativeMatricesInput();
}

function renderCriteriaInput() {
  let html = `<thead><tr><th>Kode</th><th>Nama Kriteria</th><th>Bobot Awal</th><th>Tipe</th><th>Aksi</th></tr></thead><tbody>`;

  criteria.forEach((item, index) => {
    html += `<tr>
      <td>${item.kode}</td>
      <td><input class="input-name" value="${escapeHtml(item.nama)}" oninput="criteria[${index}].nama=this.value"></td>
      <td><input type="number" step="0.01" min="0.01" value="${item.bobotAwal}" oninput="criteria[${index}].bobotAwal=cleanNumber(this.value)"></td>
      <td>
        <select onchange="criteria[${index}].tipe=this.value">
          <option value="benefit" ${item.tipe === "benefit" ? "selected" : ""}>Benefit</option>
          <option value="cost" ${item.tipe === "cost" ? "selected" : ""}>Cost</option>
        </select>
      </td>
      <td><button class="btn red" onclick="removeCriteria(${index})">Hapus</button></td>
    </tr>`;
  });

  html += "</tbody>";
  document.getElementById("criteriaInput").innerHTML = html;
}

function renderAlternativeInput() {
  let html = `<thead><tr><th>Kode</th><th>Nama Alternatif</th>`;
  criteria.forEach(item => html += `<th>${escapeHtml(item.nama)}</th>`);
  html += `<th>Aksi</th></tr></thead><tbody>`;

  alternatives.forEach((alt, altIndex) => {
    html += `<tr>
      <td>${alt.kode}</td>
      <td><input class="input-name" value="${escapeHtml(alt.nama)}" oninput="alternatives[${altIndex}].nama=this.value"></td>`;

    criteria.forEach(krit => {
      html += `<td><input type="number" step="0.01" value="${alt.nilai[krit.kode] ?? 1}" oninput="alternatives[${altIndex}].nilai['${krit.kode}']=cleanNumber(this.value)"></td>`;
    });

    html += `<td><button class="btn red" onclick="removeAlternative(${altIndex})">Hapus</button></td></tr>`;
  });

  html += "</tbody>";
  document.getElementById("alternativeInput").innerHTML = html;
}

function renderMatrixInputs() {
  let html = `<thead><tr><th>Kriteria</th>`;
  criteria.forEach(item => html += `<th>${item.kode}</th>`);
  html += "</tr></thead><tbody>";

  criteria.forEach((row, i) => {
    html += `<tr><th>${row.kode}</th>`;
    criteria.forEach((col, j) => {
      const readonly = i === j ? "readonly" : "";
      html += `<td><input class="input-small" type="number" step="0.01" min="0.0001" ${readonly} value="${fmt(criteriaMatrix[i]?.[j] ?? 1, 3)}" onchange="setCriteriaMatrix(${i},${j},this.value)"></td>`;
    });
    html += "</tr>";
  });

  html += "</tbody>";
  document.getElementById("criteriaMatrixInput").innerHTML = html;
}

function renderAlternativeMatricesInput() {
  let html = "";

  criteria.forEach(krit => {
    html += `<details class="sub-card">
      <summary>${krit.kode} - ${escapeHtml(krit.nama)}</summary>
      <div class="table-wrap"><table>
        <thead><tr><th>Alternatif</th>`;

    alternatives.forEach(alt => html += `<th>${alt.kode}</th>`);
    html += `</tr></thead><tbody>`;

    alternatives.forEach((row, i) => {
      html += `<tr><th>${row.kode}</th>`;
      alternatives.forEach((col, j) => {
        const readonly = i === j ? "readonly" : "";
        const value = alternativeMatrices[krit.kode]?.[i]?.[j] ?? 1;
        html += `<td><input class="input-small" type="number" step="0.01" min="0.0001" ${readonly} value="${fmt(value, 3)}" onchange="setAlternativeMatrix('${krit.kode}',${i},${j},this.value)"></td>`;
      });
      html += "</tr>";
    });

    html += `</tbody></table></div></details>`;
  });

  document.getElementById("alternativeMatricesInput").innerHTML = html;
}

function setCriteriaMatrix(i, j, value) {
  const v = Math.max(cleanNumber(value), 0.0001);
  criteriaMatrix[i][j] = v;
  criteriaMatrix[j][i] = 1 / v;
  criteriaMatrix[i][i] = 1;
  criteriaMatrix[j][j] = 1;
  renderMatrixInputs();
}

function setAlternativeMatrix(kode, i, j, value) {
  const v = Math.max(cleanNumber(value), 0.0001);
  alternativeMatrices[kode][i][j] = v;
  alternativeMatrices[kode][j][i] = 1 / v;
  alternativeMatrices[kode][i][i] = 1;
  alternativeMatrices[kode][j][j] = 1;
  renderAlternativeMatricesInput();
}

function addCriteria() {
  const kode = "C" + (criteria.length + 1);
  criteria.push({ kode, nama: "Kriteria Baru", bobot: 0.10, bobotAwal: 0.10, tipe: "benefit" });
  alternatives.forEach(alt => alt.nilai[kode] = 1);
  renderInputs(true);
  calculateAHP();
}

function removeCriteria(index) {
  if (criteria.length <= 2) {
    alert("Minimal harus ada 2 kriteria.");
    return;
  }
  const code = criteria[index].kode;
  criteria.splice(index, 1);
  alternatives.forEach(alt => delete alt.nilai[code]);
  delete alternativeMatrices[code];
  renderInputs(true);
  calculateAHP();
}

function addAlternative() {
  const code = "A" + (alternatives.length + 1);
  const nilai = {};
  criteria.forEach(item => nilai[item.kode] = 1);
  alternatives.push({ kode: code, nama: "Alternatif Baru", nilai });
  renderInputs(true);
  calculateAHP();
}

function removeAlternative(index) {
  if (alternatives.length <= 2) {
    alert("Minimal harus ada 2 alternatif.");
    return;
  }
  alternatives.splice(index, 1);
  renderInputs(true);
  calculateAHP();
}

function columnSums(matrix) {
  return matrix[0].map((_, colIndex) => matrix.reduce((sum, row) => sum + cleanNumber(row[colIndex]), 0));
}

function normalizeMatrix(matrix) {
  const sums = columnSums(matrix);
  return matrix.map(row => row.map((value, index) => sums[index] === 0 ? 0 : value / sums[index]));
}

function priorityVector(normalized) {
  return normalized.map(row => row.reduce((sum, value) => sum + cleanNumber(value), 0) / row.length);
}

function consistency(matrix, priorities) {
  const n = matrix.length;
  const aw = matrix.map(row => row.reduce((sum, value, index) => sum + value * priorities[index], 0));
  const lambdaValues = aw.map((value, index) => priorities[index] === 0 ? 0 : value / priorities[index]);
  const lambdaMax = lambdaValues.reduce((sum, value) => sum + value, 0) / n;
  const ci = n <= 2 ? 0 : (lambdaMax - n) / (n - 1);
  const cr = RI[n] ? ci / RI[n] : 0;
  return { lambdaMax, ci, cr };
}

function calculateAHP() {
  ensureMatrices();

  const normalizedCriteria = normalizeMatrix(criteriaMatrix);
  const criteriaPriorityVector = priorityVector(normalizedCriteria);
  const criteriaConsistency = consistency(criteriaMatrix, criteriaPriorityVector);

  const priorityRows = criteria.map((item, index) => [
    item.kode,
    escapeHtml(item.nama),
    fmt(criteriaPriorityVector[index])
  ]);
  document.getElementById("criteriaPriority").innerHTML = buildTable(["Kode", "Kriteria", "Bobot Prioritas"], priorityRows);

  document.getElementById("lambdaMax").textContent = fmt(criteriaConsistency.lambdaMax);
  document.getElementById("ciValue").textContent = fmt(criteriaConsistency.ci);
  document.getElementById("crValue").textContent = fmt(criteriaConsistency.cr);
  document.getElementById("crMetric").textContent = fmt(criteriaConsistency.cr);
  document.getElementById("statusValue").innerHTML = criteriaConsistency.cr <= 0.1
    ? `<span class="badge-ok">Konsisten</span>`
    : `<span class="badge-bad">Tidak</span>`;

  const altPriorities = {};
  criteria.forEach(krit => {
    const normalized = normalizeMatrix(alternativeMatrices[krit.kode]);
    altPriorities[krit.kode] = priorityVector(normalized);
  });

  const altPriorityRows = alternatives.map((alt, altIndex) => [
    alt.kode,
    escapeHtml(alt.nama),
    ...criteria.map(krit => fmt(altPriorities[krit.kode][altIndex]))
  ]);
  document.getElementById("alternativePriority").innerHTML = buildTable(
    ["Kode", "Alternatif", ...criteria.map(item => item.kode + " " + escapeHtml(item.nama))],
    altPriorityRows
  );

  const ranking = alternatives.map((alt, altIndex) => {
    let score = 0;
    criteria.forEach((krit, kritIndex) => {
      score += criteriaPriorityVector[kritIndex] * altPriorities[krit.kode][altIndex];
    });
    return { kode: alt.kode, nama: alt.nama, nilai: score };
  }).sort((a, b) => b.nilai - a.nilai);

  const rankingRows = ranking.map((item, index) => [index + 1, item.kode, escapeHtml(item.nama), fmt(item.nilai)]);
  document.getElementById("rankingTable").innerHTML = buildTable(["Ranking", "Kode", "Alternatif", "Nilai Akhir"], rankingRows, 0);
  document.getElementById("bestAlt").textContent = ranking[0].nama;
  document.getElementById("summary").innerHTML = `Alternatif terbaik berdasarkan metode AHP adalah <b>${escapeHtml(ranking[0].nama)}</b> dengan nilai akhir <b>${fmt(ranking[0].nilai)}</b>.`;
}

function resetData() {
  criteria = deepClone(DEFAULT_CRITERIA.map(item => ({ ...item, bobotAwal: item.bobot })));
  alternatives = deepClone(DEFAULT_ALTERNATIVES);
  criteriaMatrix = [];
  alternativeMatrices = {};
  renderInputs(true);
  calculateAHP();
}

renderInputs(true);
calculateAHP();
