const $ = (id) => document.getElementById(id);
let licenses = [];

function msg(text) { $("msg").textContent = text || ""; }

function clearForm() {
  ["email", "customer_name", "password", "expires"].forEach(id => $(id).value = "");
  $("max_databases").value = 5;
  $("active").checked = true;
  $("formTitle").textContent = "Tambah User";
  $("email").disabled = false;
  msg("");
}

function fillForm(x) {
  $("email").value = x.email || "";
  $("email").disabled = true;
  $("customer_name").value = x.customer_name || "";
  $("password").value = "";
  $("expires").value = x.expires || "";
  $("max_databases").value = x.max_databases || 5;
  $("active").checked = !!x.active;
  $("formTitle").textContent = "Edit User";
}

async function api(url, options = {}) {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const d = await r.json();
  if (!r.ok || !d.ok) throw new Error(d.message || "Gagal");
  return d;
}

async function load() {
  const d = await api("/api/admin/licenses");
  licenses = d.licenses || [];
  $("rows").innerHTML = licenses.map((x, i) => {
    const dbs = (x.allowed_databases || []).map(db => `<span class="dbchip">${db.alias || db.id}</span>`).join("");
    return `<tr>
      <td><b>${x.customer_name || "-"}</b><br><span class="brand-subtitle">${x.email}</span></td>
      <td>${x.active ? "Aktif" : "Nonaktif"}</td>
      <td>${x.expires || "-"}</td>
      <td><b>${(x.allowed_databases || []).length}/${x.max_databases || 5}</b><div class="dbchips">${dbs}</div></td>
      <td><div class="admin-actions">
        <button class="btn secondary tiny" onclick="editUser(${i})">Edit</button>
        <button class="btn secondary tiny" onclick="resetDb('${x.email}')">Reset DB</button>
        <button class="btn secondary tiny" onclick="deleteUser('${x.email}')">Hapus</button>
      </div></td>
    </tr>`;
  }).join("");
}

window.editUser = (i) => fillForm(licenses[i]);
window.resetDb = async (email) => {
  if (!confirm(`Reset semua database terdaftar untuk ${email}?`)) return;
  try {
    await api("/api/admin/licenses/reset-databases", { method: "POST", body: JSON.stringify({ email }) });
    await load();
    msg("Database user berhasil di-reset.");
  } catch (e) { msg(e.message); }
};
window.deleteUser = async (email) => {
  if (!confirm(`Hapus user ${email}?`)) return;
  try {
    await api("/api/admin/licenses", { method: "DELETE", body: JSON.stringify({ email }) });
    clearForm();
    await load();
    msg("User dihapus.");
  } catch (e) { msg(e.message); }
};

$("licenseForm").onsubmit = async (ev) => {
  ev.preventDefault();
  const body = {
    email: $("email").value,
    customer_name: $("customer_name").value,
    password: $("password").value,
    expires: $("expires").value || null,
    max_databases: Number($("max_databases").value || 5),
    active: $("active").checked
  };
  try {
    await api("/api/admin/licenses", { method: "POST", body: JSON.stringify(body) });
    $("email").disabled = false;
    clearForm();
    await load();
    msg("Lisensi tersimpan.");
  } catch (e) { msg(e.message); }
};

$("clearBtn").onclick = clearForm;
load().catch(e => msg(e.message));
