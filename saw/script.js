let criteria = deepClone(DEFAULT_CRITERIA);
let alternatives = deepClone(DEFAULT_ALTERNATIVES);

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

function updateDashboard() {
  document.getElementById("countKriteria").textContent = criteria.length;
  document.getElementById("countAlternatif").textContent = alternatives.length;
  document.getElementById("totalBobot").textContent = fmt(criteria.reduce((sum, item) => sum + cleanNumber(item.bobot), 0), 2);
}

function renderInputs() {
  syncCodes();
  updateDashboard();

  let criteriaHtml = `<thead><tr><th>Kode</th><th>Nama Kriteria</th><th>Bobot</th><th>Tipe</th><th>Aksi</th></tr></thead><tbody>`;
  criteria.forEach((item, index) => {
    criteriaHtml += `<tr>
      <td>${item.kode}</td>
      <td><input class="input-name" value="${escapeHtml(item.nama)}" oninput="criteria[${index}].nama=this.value"></td>
      <td><input type="number" step="0.01" min="0" value="${item.bobot}" oninput="criteria[${index}].bobot=cleanNumber(this.value); updateDashboard();"></td>
      <td>
        <select onchange="criteria[${index}].tipe=this.value">
          <option value="benefit" ${item.tipe === "benefit" ? "selected" : ""}>Benefit</option>
          <option value="cost" ${item.tipe === "cost" ? "selected" : ""}>Cost</option>
        </select>
      </td>
      <td><button class="btn red" onclick="removeCriteria(${index})">Hapus</button></td>
    </tr>`;
  });
  criteriaHtml += "</tbody>";
  document.getElementById("criteriaInput").innerHTML = criteriaHtml;

  renderAlternativeInput();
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

function addCriteria() {
  const kode = "C" + (criteria.length + 1);
  criteria.push({ kode, nama: "Kriteria Baru", bobot: 0.10, tipe: "benefit" });
  alternatives.forEach(item => item.nilai[kode] = 1);
  renderInputs();
}

function removeCriteria(index) {
  if (criteria.length <= 2) {
    alert("Minimal harus ada 2 kriteria.");
    return;
  }
  const code = criteria[index].kode;
  criteria.splice(index, 1);
  alternatives.forEach(item => delete item.nilai[code]);
  renderInputs();
  calculateSAW();
}

function addAlternative() {
  const code = "A" + (alternatives.length + 1);
  const nilai = {};
  criteria.forEach(item => nilai[item.kode] = 1);
  alternatives.push({ kode: code, nama: "Alternatif Baru", nilai });
  renderInputs();
}

function removeAlternative(index) {
  if (alternatives.length <= 2) {
    alert("Minimal harus ada 2 alternatif.");
    return;
  }
  alternatives.splice(index, 1);
  renderInputs();
  calculateSAW();
}

function calculateSAW() {
  syncCodes();

  const totalWeight = criteria.reduce((sum, item) => sum + cleanNumber(item.bobot), 0);
  if (totalWeight <= 0) {
    alert("Total bobot harus lebih dari 0.");
    return;
  }

  const normalizedWeights = criteria.map(item => cleanNumber(item.bobot) / totalWeight);
  const headers = ["Kode", "Alternatif", ...criteria.map(item => escapeHtml(item.nama))];

  const decisionRows = alternatives.map(alt => [
    alt.kode,
    escapeHtml(alt.nama),
    ...criteria.map(krit => cleanNumber(alt.nilai[krit.kode]))
  ]);
  document.getElementById("decisionMatrix").innerHTML = buildTable(headers, decisionRows);

  const normalization = alternatives.map(alt => {
    const normalizedValues = {};
    criteria.forEach(krit => {
      const values = alternatives.map(item => cleanNumber(item.nilai[krit.kode]));
      const current = cleanNumber(alt.nilai[krit.kode]);

      if (krit.tipe === "cost") {
        const positiveValues = values.filter(value => value > 0);
        const min = positiveValues.length ? Math.min(...positiveValues) : 0;
        normalizedValues[krit.kode] = current <= 0 ? 0 : min / current;
      } else {
        const max = Math.max(...values);
        normalizedValues[krit.kode] = max === 0 ? 0 : current / max;
      }
    });

    return { ...alt, normal: normalizedValues };
  });

  const normalRows = normalization.map(alt => [
    alt.kode,
    escapeHtml(alt.nama),
    ...criteria.map(krit => fmt(alt.normal[krit.kode]))
  ]);
  document.getElementById("normalizationMatrix").innerHTML = buildTable(headers, normalRows);

  const ranking = normalization.map(alt => {
    let score = 0;
    criteria.forEach((krit, index) => {
      score += alt.normal[krit.kode] * normalizedWeights[index];
    });
    return { kode: alt.kode, nama: alt.nama, nilai: score };
  }).sort((a, b) => b.nilai - a.nilai);

  const rankingRows = ranking.map((item, index) => [index + 1, item.kode, escapeHtml(item.nama), fmt(item.nilai)]);
  document.getElementById("rankingTable").innerHTML = buildTable(["Ranking", "Kode", "Alternatif", "Nilai Preferensi"], rankingRows, 0);

  document.getElementById("bestAlt").textContent = ranking[0].nama;
  document.getElementById("summary").innerHTML = `Alternatif terbaik berdasarkan metode SAW adalah <b>${escapeHtml(ranking[0].nama)}</b> dengan nilai preferensi <b>${fmt(ranking[0].nilai)}</b>.`;
  updateDashboard();
}

function resetData() {
  criteria = deepClone(DEFAULT_CRITERIA);
  alternatives = deepClone(DEFAULT_ALTERNATIVES);
  renderInputs();
  calculateSAW();
}

renderInputs();
calculateSAW();
