const STORAGE_KEY = "histcar-mock-state-v1";

const defaultState = {
  authenticated: false,
  profile: {
    fullName: "Anderson Campos",
    preferredName: "Anderson",
    email: "anderson@exemplo.com",
    phone: "(11) 99999-0000",
    birthDate: "1990-05-14"
  },
  vehicles: [
    { id: 1, make: "Toyota", model: "Corolla", version: "XEI", year: 2021, plate: "ABC1D23", vin: "9BR12345678901234", color: "Prata", mileage: 48250, active: true },
    { id: 2, make: "Honda", model: "Civic", version: "EXL", year: 2019, plate: "XYZ2E34", vin: "9BW98765432109876", color: "Preto", mileage: 73120, active: true },
    { id: 3, make: "Volkswagen", model: "Polo", version: "Highline", year: 2018, plate: "MNP3F45", vin: "9BW11122233344455", color: "Branco", mileage: 89040, active: false }
  ],
  maintenance: [
    { id: 1, vehicleId: 1, date: "2026-11-28", type: "Troca de óleo", center: "Toyota ABC", odometer: 48250, labor: 180, parts: 320, other: 45, description: "Óleo sintético, filtro de óleo e inspeção geral." },
    { id: 2, vehicleId: 1, date: "2026-08-15", type: "Freios", center: "Freios Total", odometer: 45610, labor: 240, parts: 680, other: 0, description: "Substituição das pastilhas dianteiras." },
    { id: 3, vehicleId: 2, date: "2026-10-09", type: "Alinhamento", center: "Centro Honda", odometer: 71900, labor: 150, parts: 0, other: 30, description: "Alinhamento e balanceamento das quatro rodas." }
  ]
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...defaultState, ...JSON.parse(saved) } : structuredClone(defaultState);
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Accept": "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) },
    ...options
  });
  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text }; }
  }
  if (!response.ok) {
    throw new Error(data?.message || data?.detail || "Erro na operação.");
  }
  return data;
}

async function bootstrap() {
  try {
    await api("/api/auth/me");
  } catch {
    state.authenticated = false;
    return;
  }

  state.authenticated = true;
  try {
    const [profile, vehicles, maintenance] = await Promise.all([
      api("/api/profile"),
      api("/api/vehicles"),
      api("/api/maintenance")
    ]);
    state.profile = {
      fullName: profile.fullName || profile.userName || state.profile.fullName,
      preferredName: profile.preferredName || "",
      email: profile.email || state.profile.email,
      phone: profile.phone || state.profile.phone || "",
      birthDate: profile.birthDate || ""
    };
    state.vehicles = vehicles.map(vehicle => ({
      id: vehicle.vehicleId,
      make: vehicle.make,
      model: vehicle.model,
      version: vehicle.version || "",
      year: vehicle.modelYear || vehicle.manufactureYear || null,
      plate: vehicle.plate || "",
      vin: vehicle.vin || "",
      color: vehicle.color || "",
      mileage: Number(vehicle.mileage),
      active: vehicle.isActive
    }));
    state.maintenance = maintenance.map(item => ({
      id: item.maintenanceId,
      vehicleId: item.vehicleId,
      date: item.maintenanceDate,
      type: item.maintenanceType,
      center: item.serviceCenter || "Não informado",
      odometer: Number(item.odometerKm),
      labor: Number(item.laborCost),
      parts: Number(item.partsCost || 0),
      other: Number(item.otherCost),
      description: item.description || ""
    }));
  } catch {
    notify("Não foi possível carregar todos os dados do servidor.");
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function brl(value) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
}

function formatMoneyInput(value) {
  const number = parseMoneyInput(value);
  return number === null ? "" : brl(number).replace("R$", "R$ ");
}

function applyMoneyMask(input) {
  if (!input) return;
  input.addEventListener("blur", () => {
    const number = parseMoneyInput(input.value);
    if (number !== null) input.value = formatMoneyInput(number);
  });
  input.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    const number = sumExpression(input.value);
    if (number !== null) {
      event.preventDefault();
      input.value = formatMoneyInput(number);
    }
  });
}

function formatDate(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function formatDateInput(value) {
  if (!value) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const [year, month, day] = String(value).slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

function parseDateInput(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value).trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getFullYear() !== Number(year) || date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) return null;
  return `${year}-${month}-${day}`;
}

function sumExpression(value) {
  const text = String(value ?? "").replace(/R\$\s*/gi, "").trim();
  if (!text) return 0;
  if (!/^[\d.,+\s]+$/.test(text)) return null;

  let normalized = text.replace(/\s+/g, "");
  if (normalized.includes(",")) {
    normalized = normalized.replace(/\./g, "").replace(/,/g, ".");
  }

  const parts = normalized.split("+").filter(Boolean);
  if (!parts.length) return null;

  let total = 0;
  for (const part of parts) {
    const number = Number(part);
    if (!Number.isFinite(number) || number < 0) return null;
    total += number;
  }
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

function parseMoneyInput(value) {
  let text = String(value ?? "").replace(/R\$\s*/gi, "").trim();
  if (!text) return 0;
  text = text.replace(/\./g, "").replace(",", ".");
  const number = Number(text);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function addPartRow(container, part = {}) {
  if (!container) return;
  const row = document.createElement("div");
  row.className = "parts-grid-row";
  row.innerHTML = `
    <input type="number" name="partQuantity" min="0.01" step="0.01" value="${esc(part.quantity ?? 1)}" aria-label="Quantidade da peça">
    <input type="text" name="partName" maxlength="200" value="${esc(part.name || "")}" placeholder="Nome da peça" aria-label="Nome da peça">
    <div class="money-input"><span aria-hidden="true">R$</span><input type="text" name="partUnitCost" inputmode="decimal" value="${part.unitCost != null ? esc(String(part.unitCost).replace(".", ",")) : "0,00"}" placeholder="0,00" aria-label="Valor unitário"></div>
    <output name="partTotal">R$ 0,00</output>
    <button type="button" class="button button-danger remove-part" aria-label="Remover peça">Excluir</button>
  `;
  container.append(row);

  const update = () => {
    const quantity = Number(row.querySelector('[name="partQuantity"]').value) || 0;
    const unitCost = parseMoneyInput(row.querySelector('[name="partUnitCost"]').value);
    const total = unitCost === null ? null : Math.round((quantity * unitCost + Number.EPSILON) * 100) / 100;
    row.querySelector('[name="partTotal"]').textContent = total === null ? "Inválido" : brl(total);
    updatePartsGridTotal(container);
  };
  row.querySelectorAll("input").forEach(input => input.addEventListener("input", update));
  applyMoneyMask(row.querySelector('[name="partUnitCost"]'));
  row.querySelector(".remove-part").addEventListener("click", () => {
    row.remove();
    updatePartsGridTotal(container);
  });
  update();
}

function updatePartsGridTotal(container) {
  if (!container) return;
  let total = 0;
  container.querySelectorAll(".parts-grid-row").forEach(row => {
    const quantity = Number(row.querySelector('[name="partQuantity"]').value) || 0;
    const unitCost = parseMoneyInput(row.querySelector('[name="partUnitCost"]').value);
    if (unitCost !== null) total += quantity * unitCost;
  });
  const totalElement = document.querySelector("#parts-grid-total");
  if (totalElement) totalElement.textContent = brl(total);
}

function collectMaintenanceParts(container) {
  const parts = [];
  if (!container) return parts;
  container.querySelectorAll(".parts-grid-row").forEach(row => {
    const quantity = Number(row.querySelector('[name="partQuantity"]').value);
    const name = row.querySelector('[name="partName"]').value.trim();
    const unitCost = parseMoneyInput(row.querySelector('[name="partUnitCost"]').value);
    if (name && quantity > 0 && unitCost !== null) {
      parts.push({ partId: null, quantity, unitCost, discount: 0, notes: name });
    }
  });
  return parts;
}

function formatPhoneInput(value) {
  let digits = String(value || "").replace(/\D/g, "").slice(0, 11);
  if (digits.length > 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length > 6) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  if (digits.length > 2) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length > 0) return `(${digits}`;
  return "";
}

function initials(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function vehicleById(id) {
  return state.vehicles.find(vehicle => vehicle.id === Number(id));
}

function maintenanceTotal(item) {
  return Number(item.labor) + Number(item.parts) + Number(item.other);
}

function routeName() {
  return (location.hash.slice(1) || "/").toLowerCase();
}

function navigate(route) {
  location.hash = route;
}

function notify(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.append(toast);
  setTimeout(() => toast.remove(), 3200);
}

function loginPage() {
  return `
    <main class="login-page">
      <section class="login-panel" aria-labelledby="login-title">
        <div class="brand"><span class="brand-mark">H</span><span>HistCar</span></div>
        <h1 id="login-title">Bem-vindo.</h1>
        <p>Acesse o histórico e planeje a próxima revisão.</p>
        <form id="login-form">
          <div class="field">
            <label for="email">E-mail ou usuário</label>
            <input id="email" name="email" type="text" autocomplete="username" required value="anderson@exemplo.com">
            <span class="field-error" id="email-error"></span>
          </div>
          <div class="field">
            <label for="password">Senha</label>
            <input id="password" name="password" type="password" autocomplete="current-password" required value="Mock1234!">
            <span class="field-error" id="password-error"></span>
          </div>
          <div class="login-links">
            <label><input type="checkbox" name="remember"> Manter conectado</label>
            <a href="#/forgot-password">Esqueci minha senha</a>
          </div>
          <button class="button button-primary button-block" type="submit">Entrar com segurança</button>
          <p style="text-align:center"><a class="text-link" href="#/register">Criar uma conta</a></p>
        </form>
        <div class="login-demo">
          Use seu usuário e senha cadastrados para acessar o sistema.
        </div>
      </section>
      <aside class="login-art" aria-label="Apresentação do sistema">
        <div class="art-content">
          <h2>Seu carro, sua história.</h2>
          <p>Cadastre veículos, acompanhe cada manutenção e saiba exatamente quanto foi investido em cada quilômetro.</p>
        </div>
      </aside>
    </main>
  `;
}

function registerPage() {
  return `
    <main class="login-page">
      <section class="login-panel" aria-labelledby="register-title">
        <div class="brand"><span class="brand-mark">H</span><span>HistCar</span></div>
        <h1 id="register-title">Criar conta.</h1>
        <p>Comece a registrar seu histórico de manutenção.</p>
        <form id="register-form">
          ${textField("Nome de usuário", "userName", "", "", true)}
          ${textField("E-mail", "registerEmail", "", "", true)}
          <div class="field"><label for="registerPassword">Senha</label><input id="registerPassword" name="registerPassword" type="password" autocomplete="new-password" minlength="8" required><span class="field-error"></span></div>
          <div class="field"><label for="confirmPassword">Confirmar senha</label><input id="confirmPassword" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required><span class="field-error"></span></div>
          <button class="button button-primary button-block" type="submit">Criar conta</button>
          <p><a class="text-link" href="#/login">Já tenho uma conta</a></p>
        </form>
        <div class="login-demo">        Os dados são processados com segurança pelo sistema.</div>
      </section>
      <aside class="login-art"><div class="art-content"><h2>Organize a próxima revisão.</h2><p>Um histórico seguro começa com um cadastro simples.</p></div></aside>
    </main>
  `;
}

function forgotPasswordPage() {
  return `
    <main class="login-page">
      <section class="login-panel" aria-labelledby="forgot-title">
        <div class="brand"><span class="brand-mark">H</span><span>HistCar</span></div>
        <h1 id="forgot-title">Recuperar acesso.</h1>
        <p>Informe o e-mail cadastrado para iniciar a recuperação.</p>
        <form id="forgot-form">
          ${textField("E-mail", "forgotEmail", "", "", true)}
          <button class="button button-primary button-block" type="submit">Solicitar recuperação</button>
          <p><a class="text-link" href="#/login">Voltar ao login</a></p>
        </form>
        <div class="login-demo">Em produção, a resposta seria sempre genérica para não confirmar contas existentes.</div>
      </section>
      <aside class="login-art"><div class="art-content"><h2>Proteja o acesso à sua conta.</h2><p>A recuperação utiliza confirmação por canal seguro no sistema real.</p></div></aside>
    </main>
  `;
}

function shell(title, content, activeRoute) {
  const profileName = esc(state.profile.fullName);
  return `
    <main class="app-shell">
      <aside class="sidebar" aria-label="Menu principal">
        <div class="brand"><span class="brand-mark">H</span><span>HistCar</span></div>
        <nav class="nav">
          <button class="nav-button ${activeRoute === "/" ? "active" : ""}" data-route="/" title="Dashboard"><span class="nav-icon">⌂</span><span>Dashboard</span></button>
          <button class="nav-button ${activeRoute === "/vehicles" ? "active" : ""}" data-route="/vehicles" title="Veículos"><span class="nav-icon">◆</span><span>Veículos</span></button>
          <button class="nav-button ${activeRoute === "/maintenance" ? "active" : ""}" data-route="/maintenance" title="Manutenções"><span class="nav-icon">▣</span><span>Manutenções</span></button>
          <button class="nav-button ${activeRoute === "/profile" ? "active" : ""}" data-route="/profile" title="Perfil"><span class="nav-icon">○</span><span>Perfil</span></button>
        </nav>
        <div class="sidebar-user">
          <span class="avatar">${esc(initials(state.profile.fullName))}</span>
          <div><strong>${profileName}</strong><span>Usuário proprietário</span></div>
          <button class="icon-button" id="logout" title="Sair" aria-label="Sair">↪</button>
        </div>
      </aside>
      <section class="main">
        <header class="topbar">
          <h1>${esc(title)}</h1>
          <div class="topbar-actions">
            <button class="button button-secondary" id="add-quick">+ Novo</button>
          </div>
        </header>
        <div class="content">
          <div class="security-banner" role="note">Dados protegidos por autenticação e validação no servidor.</div>
          ${content}
        </div>
      </section>
    </main>
  `;
}

function dashboardPage() {
  const activeVehicles = state.vehicles.filter(vehicle => vehicle.active).length;
  const totalSpent = state.maintenance.reduce((sum, item) => sum + maintenanceTotal(item), 0);
  const latest = [...state.maintenance].sort((a, b) => b.date.localeCompare(a.date));
  return shell("Dashboard", `
    <section class="grid-cards" aria-label="Resumo">
      <article class="card stat-card"><span>Veículos ativos</span><strong>${activeVehicles}</strong><small>${state.vehicles.length} cadastrados</small></article>
      <article class="card stat-card"><span>Manutenções</span><strong>${state.maintenance.length}</strong><small>Histórico completo</small></article>
      <article class="card stat-card"><span>Gasto registrado</span><strong>${brl(totalSpent)}</strong><small>Histórico completo</small></article>
      <article class="card stat-card"><span>Próxima revisão</span><strong>3.250 km</strong><small>Planeje antecipadamente</small></article>
    </section>
    <section class="dashboard-grid">
      <article class="card section-card">
        <div class="section-header"><h2>Manutenções recentes</h2><a href="#/maintenance">Ver todas</a></div>
        <div class="maintenance-list">
          ${latest.slice(0, 4).map(item => {
            const vehicle = vehicleById(item.vehicleId);
            const date = item.date.split("-");
            return `
              <div class="maintenance-row">
                <span class="maintenance-date">${esc(date[2])}<br>${esc(date[1])}/${esc(date[0].slice(2))}</span>
                <div><strong>${esc(item.type)}</strong><span>${esc(vehicle ? `${vehicle.make} ${vehicle.model}` : "Veículo")} • ${esc(item.center)}</span></div>
                <span class="cost">${brl(maintenanceTotal(item))}</span>
              </div>`;
          }).join("")}
        </div>
      </article>
      <article class="card section-card">
        <div class="section-header"><h2>Meus veículos</h2><a href="#/vehicles">Gerenciar</a></div>
        ${state.vehicles.map(vehicle => `
          <div class="vehicle-mini">
            <span class="vehicle-thumb">◆</span>
            <div><strong>${esc(vehicle.make)} ${esc(vehicle.model)}</strong><span>${esc(vehicle.plate)} • ${Number(vehicle.mileage).toLocaleString("pt-BR")} km</span></div>
          </div>`).join("")}
      </article>
    </section>
  `, "/");
}

function vehiclesPage() {
  const cards = state.vehicles.map(vehicle => `
    <article class="card vehicle-card">
      <div class="vehicle-visual" aria-hidden="true">◆</div>
      <div class="vehicle-card-body">
        <h3>${esc(vehicle.make)} ${esc(vehicle.model)}</h3>
        <p>${esc(vehicle.version)} • ${esc(vehicle.year)} • ${esc(vehicle.color)}</p>
        <div class="vehicle-meta">
          <div><span class="badge">${vehicle.active ? "Ativo" : "Inativo"}</span><p>${esc(vehicle.plate)} • ${Number(vehicle.mileage).toLocaleString("pt-BR")} km</p></div>
          <div class="vehicle-actions">
            <button class="button button-secondary" data-edit-vehicle="${vehicle.id}">Editar</button>
            <button class="button button-danger" data-delete-vehicle="${vehicle.id}" aria-label="Remover ${esc(vehicle.make)} ${esc(vehicle.model)}">Remover</button>
          </div>
        </div>
      </div>
    </article>
  `).join("");
  return shell("Meus veículos", `
    <div class="toolbar">
      <div class="field toolbar-search"><label class="sr-only" for="vehicle-search">Pesquisar veículo</label><input id="vehicle-search" type="search" placeholder="Pesquisar por marca, modelo ou placa"></div>
      <button class="button button-primary" id="new-vehicle">+ Cadastrar veículo</button>
    </div>
    <section class="vehicle-grid" id="vehicle-grid">${cards}</section>
  `, "/vehicles");
}

function vehicleForm(vehicle = null) {
  return shell(vehicle ? "Editar veículo" : "Novo veículo", `
    <section class="card form-card">
      <form id="vehicle-form">
        <div class="form-grid">
          ${textField("Marca", "make", vehicle?.make || "", "Ex.: Toyota", true)}
          ${textField("Modelo", "model", vehicle?.model || "", "Ex.: Corolla", true)}
          ${textField("Versão", "version", vehicle?.version || "", "Ex.: XEI")}
          ${numberField("Ano do modelo", "year", vehicle?.year || 2026, 1886, 2200)}
          ${textField("Placa", "plate", vehicle?.plate || "", "Ex.: ABC1D23", true)}
          ${textField("VIN", "vin", vehicle?.vin || "", "Ex.: 17 caracteres")}
          ${textField("Cor", "color", vehicle?.color || "", "Ex.: Prata")}
          ${numberField("Quilometragem atual", "mileage", vehicle?.mileage || 0, 0, 9999999)}
        </div>
        <div class="field"><label><input type="checkbox" name="active" ${vehicle?.active !== false ? "checked" : ""}> Veículo ativo</label></div>
        <div class="form-actions">
          <button type="button" class="button button-secondary" data-cancel>Cancelar</button>
          <button type="submit" class="button button-primary">${vehicle ? "Salvar alterações" : "Cadastrar veículo"}</button>
        </div>
      </form>
    </section>
  `, "/vehicles");
}

function textField(label, name, value, placeholder = "", required = false) {
  return `<div class="field"><label for="${name}">${esc(label)}</label><input id="${name}" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? "required" : ""}><span class="field-error"></span></div>`;
}

function numberField(label, name, value, min, max) {
  return `<div class="field"><label for="${name}">${esc(label)}</label><input id="${name}" name="${name}" type="number" value="${esc(value)}" min="${min}" max="${max}" required><span class="field-error"></span></div>`;
}

function maintenancePage() {
  const activeVehicleIds = new Set(state.vehicles.filter(vehicle => vehicle.active).map(vehicle => vehicle.id));
  const visibleMaintenance = state.maintenance.filter(item => activeVehicleIds.has(item.vehicleId));
  const rows = visibleMaintenance.map(item => {
    const vehicle = vehicleById(item.vehicleId);
    return `
      <tr>
        <td>${formatDate(item.date)}</td>
        <td><strong>${esc(vehicle ? `${vehicle.make} ${vehicle.model}` : "-")}</strong></td>
        <td>${esc(item.type)}</td>
        <td>${esc(item.center)}</td>
        <td>${Number(item.odometer).toLocaleString("pt-BR")} km</td>
        <td><strong>${brl(maintenanceTotal(item))}</strong></td>
        <td><button type="button" class="button button-secondary" data-view-maintenance="${item.id}">Detalhes</button></td>
      </tr>`;
  }).join("");
  return shell("Manutenções", `
    <div class="toolbar">
      <div class="field toolbar-search"><input id="maintenance-search" type="search" placeholder="Pesquisar manutenção"></div>
      <button class="button button-primary" id="new-maintenance">+ Registrar manutenção</button>
    </div>
    <section class="card table-card">
      ${rows ? `<table class="data-table"><thead><tr><th>Data</th><th>Veículo</th><th>Tipo</th><th>Centro</th><th>Quilometragem</th><th>Total</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty-state"><strong>Nenhuma manutenção cadastrada</strong>Cadastre a primeira manutenção do veículo.</div>`}
    </section>
  `, "/maintenance");
}

function maintenanceForm() {
  const activeVehicles = state.vehicles.filter(vehicle => vehicle.active);
  const options = activeVehicles.map(vehicle => `<option value="${vehicle.id}">${esc(vehicle.make)} ${esc(vehicle.model)} • ${esc(vehicle.plate)}</option>`).join("");
  const today = formatDateInput(new Date().toISOString().slice(0, 10));
  return shell("Nova manutenção", `
    <section class="card form-card">
      <form id="maintenance-form">
        <div class="form-grid">
          <div class="field"><label for="vehicleId">Veículo</label><select id="vehicleId" name="vehicleId" required>${options}</select></div>
          <div class="field">
            <label for="date">Data da manutenção</label>
            <input id="date" name="date" type="text" inputmode="numeric" autocomplete="off" maxlength="10" value="${today}" placeholder="dd/MM/aaaa" required>
            <span class="field-error"></span>
          </div>
          ${textField("Centro de serviço", "center", "", "Ex.: Oficina autorizada", true)}
          ${numberField("Quilometragem", "odometer", 0, 0, 9999999)}
          ${textField("Tipo", "type", "", "Ex.: Troca de óleo", true)}
          <div class="field">
            <label for="labor">Mão de obra</label>
            <div class="money-input"><span aria-hidden="true">R$</span><input id="labor" name="labor" type="text" inputmode="decimal" value="0,00" placeholder="Ex.: 100+15,50"></div>
            <span class="field-error" id="labor-result"></span>
          </div>
          <div class="field">
            <label for="other">Outros custos</label>
            <div class="money-input"><span aria-hidden="true">R$</span><input id="other" name="other" type="text" inputmode="decimal" value="0,00" placeholder="Ex.: 25+5"></div>
            <span class="field-error" id="other-result"></span>
          </div>
        </div>
        <fieldset class="parts-grid">
          <legend>Peças utilizadas</legend>
          <div class="parts-grid-header" aria-hidden="true">
            <span>Quantidade</span>
            <span>Peça</span>
            <span>Valor unitário</span>
            <span>Total</span>
            <span></span>
          </div>
          <div id="maintenance-parts-rows"></div>
          <div class="parts-grid-footer">
            <button type="button" class="button button-secondary" id="add-maintenance-part">+ Adicionar peça</button>
            <strong>Total de peças: <span id="parts-grid-total">R$ 0,00</span></strong>
          </div>
        </fieldset>
        <div class="field"><label for="description">Descrição</label><textarea id="description" name="description" maxlength="1000" placeholder="Descreva o serviço realizado"></textarea></div>
        <div class="form-actions">
          <button type="button" class="button button-secondary" data-cancel>Cancelar</button>
          <button type="submit" class="button button-primary">Salvar manutenção</button>
        </div>
      </form>
    </section>
  `, "/maintenance");
}

function maintenanceDetailsPage(id) {
  const item = state.maintenance.find(record => record.id === Number(id));
  if (!item) {
    return shell("Detalhes da manutenção", `<div class="card empty-state"><strong>Manutenção não encontrada</strong><a class="text-link" href="#/maintenance">Voltar à lista</a></div>`, "/maintenance");
  }
  const vehicle = vehicleById(item.vehicleId);
  if (!vehicle?.active) {
    return shell("Detalhes da manutenção", `<div class="card empty-state"><strong>Este veículo está inativo</strong><a class="text-link" href="#/maintenance">Voltar à lista</a></div>`, "/maintenance");
  }
  const vehicleOptions = state.vehicles.filter(record => record.active).map(record =>
    `<option value="${record.id}" ${record.id === item.vehicleId ? "selected" : ""}>${esc(record.make)} ${esc(record.model)} • ${esc(record.plate)}</option>`
  ).join("");
  return shell("Detalhes da manutenção", `
    <section class="card form-card">
      <form id="maintenance-details-form" data-maintenance-id="${item.id}">
        <div class="section-header">
          <h2>Editar manutenção</h2>
          <span class="badge">${formatDate(item.date)}</span>
        </div>
        <div class="form-grid">
          <div class="field"><label for="detailVehicle">Veículo</label><select id="detailVehicle" name="vehicleId" required>${vehicleOptions}</select></div>
          <div class="field"><label for="detailDate">Data da manutenção</label><input id="detailDate" name="date" type="text" inputmode="numeric" maxlength="10" value="${esc(formatDateInput(item.date))}" placeholder="dd/MM/aaaa" required></div>
          ${textField("Centro de serviço", "center", item.center === "Não informado" ? "" : item.center, "Ex.: Oficina autorizada", true)}
          ${numberField("Quilometragem", "odometer", item.odometer, 0, 9999999)}
          ${textField("Tipo", "type", item.type, "Ex.: Troca de óleo", true)}
          <div class="field"><label for="detailLabor">Mão de obra</label><div class="money-input"><span aria-hidden="true">R$</span><input id="detailLabor" name="labor" type="text" inputmode="decimal" value="${String(item.labor).replace(".", ",")}"></div></div>
          <div class="field"><label for="detailOther">Outros custos</label><div class="money-input"><span aria-hidden="true">R$</span><input id="detailOther" name="other" type="text" inputmode="decimal" value="${String(item.other).replace(".", ",")}"></div></div>
        </div>
        <fieldset class="parts-grid">
          <legend>Peças utilizadas</legend>
          <div class="parts-grid-header" aria-hidden="true">
            <span>Quantidade</span>
            <span>Peça</span>
            <span>Valor unitário</span>
            <span>Total</span>
            <span></span>
          </div>
          <div id="maintenance-parts-rows"></div>
          <div class="parts-grid-footer">
            <button type="button" class="button button-secondary" id="add-maintenance-part">+ Adicionar peça</button>
            <strong>Total de peças: <span id="parts-grid-total">R$ 0,00</span></strong>
          </div>
        </fieldset>
        <div class="field"><label for="detailDescription">Descrição</label><textarea id="detailDescription" name="description" maxlength="1000">${esc(item.description || "")}</textarea></div>
        <div class="grid-cards">
          <article class="card stat-card"><span>Peças</span><strong>${brl(item.parts)}</strong></article>
          <article class="card stat-card"><span>Outros custos</span><strong>${brl(item.other)}</strong></article>
          <article class="card stat-card"><span>Total</span><strong>${brl(maintenanceTotal(item))}</strong></article>
        </div>
        <div class="form-actions">
          <a class="button button-secondary" href="#/maintenance">Voltar</a>
          <button type="submit" class="button button-primary">Salvar alterações</button>
        </div>
      </form>
    </section>
  `, "/maintenance");
}

function profilePage() {
  const p = state.profile;
  return shell("Meu perfil", `
    <section class="profile-layout">
      <aside class="card profile-side">
        <span class="avatar">${esc(initials(p.fullName))}</span>
        <strong>${esc(p.fullName)}</strong>
        <span>${esc(p.email)}</span>
      </aside>
      <section class="card form-card">
        <form id="profile-form">
          <div class="form-grid">
            ${textField("Nome completo", "fullName", p.fullName, "", true)}
            ${textField("Nome preferido", "preferredName", p.preferredName)}
            ${textField("E-mail", "email", p.email, "", true)}
            <div class="field">
              <label for="phone">Telefone celular</label>
              <input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" value="${esc(formatPhoneInput(p.phone))}" placeholder="(11) 99999-9999">
              <span class="field-error"></span>
            </div>
            <div class="field">
              <label for="birthDate">Data de nascimento</label>
              <input id="birthDate" name="birthDate" type="text" inputmode="numeric" autocomplete="bday" maxlength="10" value="${esc(formatDateInput(p.birthDate))}" placeholder="dd/MM/aaaa">
              <span class="field-error"></span>
            </div>
          </div>
          <div class="form-actions">
            <button type="reset" class="button button-secondary">Cancelar</button>
            <button type="submit" class="button button-primary">Salvar perfil</button>
          </div>
        </form>
      </section>
    </section>
  `, "/profile");
}

function render() {
  const app = document.querySelector("#app");
  const route = routeName();
  if (!state.authenticated && !["/login", "/register", "/forgot-password"].includes(route)) {
    navigate("/login");
    return;
  }

  if (route === "/login" || route === "/") {
    app.innerHTML = state.authenticated ? dashboardPage() : loginPage();
  } else if (route === "/register") {
    app.innerHTML = registerPage();
  } else if (route === "/forgot-password") {
    app.innerHTML = forgotPasswordPage();
  } else if (route === "/vehicles") {
    app.innerHTML = vehiclesPage();
  } else if (route === "/vehicles/new") {
    app.innerHTML = vehicleForm();
  } else if (route.startsWith("/vehicles/edit/")) {
    const id = route.split("/").pop();
    app.innerHTML = vehicleForm(vehicleById(id));
  } else if (route === "/maintenance") {
    app.innerHTML = maintenancePage();
  } else if (route === "/maintenance/new") {
    app.innerHTML = maintenanceForm();
  } else if (route.startsWith("/maintenance/")) {
    app.innerHTML = maintenanceDetailsPage(route.split("/").pop());
  } else if (route === "/profile") {
    app.innerHTML = profilePage();
  } else {
    app.innerHTML = shell("Página não encontrada", `<div class="card empty-state"><strong>404</strong>Este endereço não existe no sistema.</div>`, "");
  }
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.route));
  });

  document.querySelector("#logout")?.addEventListener("click", () => {
    api("/api/auth/logout", { method: "POST" })
      .then(() => {
        state.authenticated = false;
        saveState();
        navigate("/login");
      })
      .catch(error => notify(error.message));
  });

  document.querySelector("#login-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    if (!email) {
      document.querySelector("#email-error").textContent = "Informe o e-mail ou usuário.";
      return;
    }
    if (password.length < 10) {
      document.querySelector("#password-error").textContent = "A senha deve ter pelo menos 10 caracteres.";
      return;
    }
    api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ login: email, password })
    }).then(() => {
      state.authenticated = true;
      saveState();
      bootstrap().finally(() => navigate("/"));
    }).catch(error => {
      document.querySelector("#password-error").textContent = error.message;
    });
  });

  document.querySelector("#register-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("registerPassword") || "");
    const confirmation = String(data.get("confirmPassword") || "");
    if (password.length < 10) {
      notify("A senha deve ter pelo menos 10 caracteres.");
      return;
    }
    if (password !== confirmation) {
      notify("As senhas informadas não coincidem.");
      return;
    }
    api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        userName: String(data.get("userName") || "").trim(),
        email: String(data.get("registerEmail") || "").trim(),
        password,
        fullName: String(data.get("userName") || "").trim()
      })
    }).then(() => {
      state.authenticated = true;
      saveState();
      notify("Conta criada.");
      bootstrap().finally(() => navigate("/"));
    }).catch(error => {
      notify(error.message);
      const emailField = document.querySelector("#registerEmail");
      if (error.message.includes("já cadastrado") && emailField) emailField.focus();
    });
  });

  document.querySelector("#forgot-form")?.addEventListener("submit", event => {
    event.preventDefault();
    notify("Se o e-mail existir, uma instrução segura seria enviada.");
  });

  document.querySelector("#new-vehicle")?.addEventListener("click", () => navigate("/vehicles/new"));
  document.querySelector("#new-maintenance")?.addEventListener("click", () => navigate("/maintenance/new"));
  document.querySelector("#add-quick")?.addEventListener("click", () => navigate(routeName().startsWith("/maintenance") ? "/maintenance/new" : "/vehicles/new"));

  document.querySelectorAll("[data-edit-vehicle]").forEach(button => {
    button.addEventListener("click", () => navigate(`/vehicles/edit/${button.dataset.editVehicle}`));
  });

  document.querySelectorAll("[data-view-maintenance]").forEach(button => {
    button.addEventListener("click", () => navigate(`/maintenance/${button.dataset.viewMaintenance}`));
  });

  document.querySelectorAll("[data-delete-vehicle]").forEach(button => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.deleteVehicle);
      const vehicle = vehicleById(id);
      if (!vehicle) return;
      if (!confirm(`Remover ${vehicle.make} ${vehicle.model}?`)) return;
      api(`/api/vehicles/${id}`, { method: "DELETE" })
        .then(() => {
          state.vehicles = state.vehicles.map(item => item.id === id ? { ...item, active: false } : item);
          saveState();
          notify("Veículo desativado.");
          render();
        })
        .catch(error => notify(error.message));
    });
  });

  document.querySelector("[data-cancel]")?.addEventListener("click", () => {
    navigate(routeName().includes("/maintenance") ? "/maintenance" : "/vehicles");
  });

  document.querySelector("#vehicle-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const year = Number(data.get("year"));
    const mileage = Number(data.get("mileage"));
    if (year < 1886 || year > 2200 || mileage < 0) {
      notify("Ano ou quilometragem inválidos.");
      return;
    }
    const editMatch = routeName().match(/\/vehicles\/edit\/(\d+)/);
    const payload = {
      make: String(data.get("make")).trim(),
      model: String(data.get("model")).trim(),
      version: String(data.get("version")).trim(),
      year,
      plate: String(data.get("plate")).trim().toUpperCase(),
      vin: String(data.get("vin")).trim(),
      color: String(data.get("color")).trim(),
      mileage,
      active: data.get("active") === "on"
    };
    if (!payload.make || !payload.model || !payload.plate) {
      notify("Preencha os campos obrigatórios.");
      return;
    }
    const request = {
      make: payload.make,
      model: payload.model,
      version: payload.version || null,
      manufactureYear: year,
      modelYear: year,
      plate: payload.plate,
      vin: payload.vin,
      color: payload.color,
      mileage,
      isActive: payload.active
    };
    const operation = editMatch
      ? api(`/api/vehicles/${editMatch[1]}`, { method: "PUT", body: JSON.stringify(request) })
      : api("/api/vehicles", { method: "POST", body: JSON.stringify(request) });
    operation
      .then(() => {
        notify(editMatch ? "Veículo atualizado." : "Veículo cadastrado.");
        bootstrap().finally(() => navigate("/vehicles"));
      })
      .catch(error => notify(error.message));
  });

  document.querySelector("#maintenance-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const maintenanceDate = parseDateInput(String(data.get("date")).trim());
    if (!maintenanceDate) {
      notify("Informe uma data válida no formato dd/MM/aaaa.");
      document.querySelector("#date")?.focus();
      return;
    }
    const labor = sumExpression(data.get("labor"));
    const other = sumExpression(data.get("other"));
    if (labor === null || other === null) {
      notify("Use somente números válidos e vírgulas.");
      return;
    }
    const parts = collectMaintenanceParts(document.querySelector("#maintenance-parts-rows"));
    const partsCost = parts.reduce((total, part) => total + part.quantity * part.unitCost, 0);
    const odometer = Number(data.get("odometer"));
    if ([labor, partsCost, other, odometer].some(value => value < 0) || labor === null) {
      notify("Custos e quilometragem devem ser positivos.");
      return;
    }
    api("/api/maintenance", {
      method: "POST",
      body: JSON.stringify({
        vehicleId: Number(data.get("vehicleId")),
        serviceCenterId: null,
        serviceCenterName: String(data.get("center")).trim(),
        maintenanceDate,
        odometerKm: odometer,
        maintenanceType: String(data.get("type")).trim(),
        description: String(data.get("description")).trim(),
        laborCost: labor,
        otherCost: other,
        partsCost,
        parts,
        notes: null
      })
    }).then(() => {
      notify("Manutenção registrada.");
      bootstrap().finally(() => navigate("/maintenance"));
    }).catch(error => notify(error.message));
  });

  document.querySelector("#maintenance-details-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const maintenanceId = Number(form.dataset.maintenanceId);
    const maintenanceDate = parseDateInput(String(data.get("date")).trim());
    if (!maintenanceDate) {
      notify("Informe uma data válida no formato dd/MM/aaaa.");
      document.querySelector("#detailDate")?.focus();
      return;
    }

    const labor = sumExpression(data.get("labor"));
    const other = sumExpression(data.get("other"));
    if (labor === null || other === null) {
      notify("Use somente números válidos e vírgulas.");
      return;
    }
    const parts = collectMaintenanceParts(document.querySelector("#maintenance-parts-rows"));
    const partsCost = parts.reduce((total, part) => total + part.quantity * part.unitCost, 0);
    const odometer = Number(data.get("odometer"));
    if ([labor, partsCost, other, odometer].some(value => value < 0)) {
      notify("Custos e quilometragem devem ser positivos.");
      return;
    }
    const center = String(data.get("center")).trim();
    if (!center) {
      notify("Informe o centro automotivo.");
      document.querySelector("#center")?.focus();
      return;
    }

    api(`/api/maintenance/${maintenanceId}`, {
      method: "PUT",
      body: JSON.stringify({
        vehicleId: Number(data.get("vehicleId")),
        serviceCenterId: null,
        serviceCenterName: center,
        maintenanceDate,
        odometerKm: odometer,
        maintenanceType: String(data.get("type")).trim(),
        description: String(data.get("description")).trim(),
        laborCost: labor,
        otherCost: other,
        partsCost,
        parts,
        notes: null
      })
    }).then(() => {
      notify("Manutenção atualizada.");
      bootstrap().finally(() => navigate("/maintenance"));
    }).catch(error => notify(error.message));
  });

  document.querySelector("#profile-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const birthDateDisplay = String(data.get("birthDate")).trim();
    const isoBirthDate = parseDateInput(birthDateDisplay);
    if (birthDateDisplay && !isoBirthDate) {
      notify("Informe uma data válida no formato dd/MM/aaaa.");
      document.querySelector("#birthDate")?.focus();
      return;
    }
    const phoneDigits = String(data.get("phone")).replace(/\D/g, "");
    if (phoneDigits && !/^(10|11)$/.test(String(phoneDigits.length))) {
      notify("Informe um telefone celular válido com 10 ou 11 dígitos.");
      document.querySelector("#phone")?.focus();
      return;
    }
    api("/api/profile", {
      method: "PUT",
      body: JSON.stringify({
        fullName: String(data.get("fullName")).trim(),
        preferredName: String(data.get("preferredName")).trim(),
        email: String(data.get("email")).trim(),
        phone: phoneDigits ? String(data.get("phone")).trim() : null,
        birthDate: isoBirthDate
      })
    }).then(() => {
      const updatedProfile = {
        fullName: String(data.get("fullName")).trim(),
        preferredName: String(data.get("preferredName")).trim(),
        email: String(data.get("email")).trim(),
        phone: formatPhoneInput(phoneDigits),
        birthDate: isoBirthDate || ""
      };
      state.profile = updatedProfile;
      saveState();
      notify("Perfil atualizado.");
      bootstrap().finally(render);
    }).catch(error => notify(error.message));
  });

  document.querySelector("#phone")?.addEventListener("input", event => {
    event.target.value = formatPhoneInput(event.target.value);
  });

  document.querySelector("#birthDate")?.addEventListener("input", event => {
    let digits = event.target.value.replace(/\D/g, "").slice(0, 8);
    if (digits.length > 4) digits = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    else if (digits.length > 2) digits = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    event.target.value = digits;
  });

  document.querySelector("#date")?.addEventListener("input", event => {
    let digits = event.target.value.replace(/\D/g, "").slice(0, 8);
    if (digits.length > 4) digits = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    else if (digits.length > 2) digits = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    event.target.value = digits;
  });

  document.querySelector("#detailDate")?.addEventListener("input", event => {
    let digits = event.target.value.replace(/\D/g, "").slice(0, 8);
    if (digits.length > 4) digits = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    else if (digits.length > 2) digits = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    event.target.value = digits;
  });

  ["labor", "parts", "other"].forEach(name => {
    const input = document.querySelector(`#${name}`);
    if (!input) return;
    applyMoneyMask(input);
    const calculate = () => {
      const total = sumExpression(input.value);
      const result = document.querySelector(`#${name}-result`);
      if (result) {
        result.textContent = total === null ? "Expressão inválida" : `Soma: ${brl(total)}`;
      }
    };
    input.addEventListener("input", calculate);
    calculate();
  });

  ["detailLabor", "detailParts", "detailOther"].forEach(id => {
    const input = document.querySelector(`#${id}`);
    if (!input) return;
    applyMoneyMask(input);
  });

  document.querySelector("#vehicle-search")?.addEventListener("input", event => {
    const term = event.target.value.toLowerCase();
    document.querySelectorAll(".vehicle-card").forEach(card => {
      card.hidden = !card.textContent.toLowerCase().includes(term);
    });
  });

  document.querySelector("#maintenance-search")?.addEventListener("input", event => {
    const term = event.target.value.toLowerCase();
    document.querySelectorAll(".data-table tbody tr").forEach(row => {
      row.hidden = !row.textContent.toLowerCase().includes(term);
    });
  });

  const maintenancePartsRows = document.querySelector("#maintenance-parts-rows");
  if (maintenancePartsRows) {
    const detailsForm = document.querySelector("#maintenance-details-form");
    if (detailsForm) {
      const maintenanceId = Number(detailsForm.dataset.maintenanceId);
      api(`/api/maintenance/${maintenanceId}/parts`)
        .then(parts => {
          if (parts.length) {
            parts.forEach(part => addPartRow(maintenancePartsRows, {
              quantity: part.quantity,
              name: part.notes || part.partName,
              unitCost: part.unitCost
            }));
          } else {
            addPartRow(maintenancePartsRows);
          }
        })
        .catch(() => addPartRow(maintenancePartsRows));
    } else {
      addPartRow(maintenancePartsRows);
    }
  }
  document.querySelector("#add-maintenance-part")?.addEventListener("click", () => {
    addPartRow(document.querySelector("#maintenance-parts-rows"));
  });
}

window.addEventListener("hashchange", render);
bootstrap().finally(render);
