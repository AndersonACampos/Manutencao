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

function formatDate(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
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
        </form>
        <div class="login-demo">
          Mockup local: nenhum dado é enviado. Use qualquer senha com pelo menos 8 caracteres.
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
        <div class="login-demo">Cadastro demonstrativo local. Nenhum dado pessoal é enviado.</div>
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
          <div class="security-banner" role="note">Protegido no mockup: dados simulados, nenhuma chamada externa e nenhuma credencial real.</div>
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
      <article class="card stat-card"><span>Gasto registrado</span><strong>${brl(totalSpent)}</strong><small>Período demonstrativo</small></article>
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
  const rows = state.maintenance.map(item => {
    const vehicle = vehicleById(item.vehicleId);
    return `
      <tr>
        <td>${formatDate(item.date)}</td>
        <td><strong>${esc(vehicle ? `${vehicle.make} ${vehicle.model}` : "-")}</strong></td>
        <td>${esc(item.type)}</td>
        <td>${esc(item.center)}</td>
        <td>${Number(item.odometer).toLocaleString("pt-BR")} km</td>
        <td><strong>${brl(maintenanceTotal(item))}</strong></td>
        <td><button class="button button-secondary" data-view-maintenance="${item.id}">Detalhes</button></td>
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
  const options = state.vehicles.map(vehicle => `<option value="${vehicle.id}">${esc(vehicle.make)} ${esc(vehicle.model)} • ${esc(vehicle.plate)}</option>`).join("");
  return shell("Nova manutenção", `
    <section class="card form-card">
      <form id="maintenance-form">
        <div class="form-grid">
          <div class="field"><label for="vehicleId">Veículo</label><select id="vehicleId" name="vehicleId" required>${options}</select></div>
          ${textField("Data", "date", new Date().toISOString().slice(0, 10))}
          ${textField("Centro de serviço", "center", "", "Ex.: Oficina autorizada", true)}
          ${numberField("Quilometragem", "odometer", 0, 0, 9999999)}
          ${textField("Tipo", "type", "", "Ex.: Troca de óleo", true)}
          ${numberField("Mão de obra", "labor", 0, 0, 999999)}
          ${numberField("Peças", "parts", 0, 0, 999999)}
          ${numberField("Outros custos", "other", 0, 0, 999999)}
        </div>
        <div class="field"><label for="description">Descrição</label><textarea id="description" name="description" maxlength="1000" placeholder="Descreva o serviço realizado"></textarea></div>
        <div class="form-actions">
          <button type="button" class="button button-secondary" data-cancel>Cancelar</button>
          <button type="submit" class="button button-primary">Salvar manutenção</button>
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
            ${textField("Telefone", "phone", p.phone)}
            ${textField("Data de nascimento", "birthDate", p.birthDate)}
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
  } else if (route === "/profile") {
    app.innerHTML = profilePage();
  } else {
    app.innerHTML = shell("Página não encontrada", `<div class="card empty-state"><strong>404</strong>Este endereço não existe no mockup.</div>`, "");
  }
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.route));
  });

  document.querySelector("#logout")?.addEventListener("click", () => {
    state.authenticated = false;
    saveState();
    navigate("/login");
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
    if (password.length < 8) {
      document.querySelector("#password-error").textContent = "A senha deve ter pelo menos 8 caracteres.";
      return;
    }
    state.authenticated = true;
    saveState();
    navigate("/");
  });

  document.querySelector("#register-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("registerPassword") || "");
    const confirmation = String(data.get("confirmPassword") || "");
    if (password.length < 8) {
      notify("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      notify("As senhas informadas não coincidem.");
      return;
    }
    state.profile.fullName = String(data.get("userName") || "").trim();
    state.profile.email = String(data.get("registerEmail") || "").trim();
    state.authenticated = true;
    saveState();
    notify("Conta demonstrativa criada.");
    navigate("/");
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

  document.querySelectorAll("[data-delete-vehicle]").forEach(button => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.deleteVehicle);
      const vehicle = vehicleById(id);
      if (!vehicle) return;
      if (!confirm(`Remover ${vehicle.make} ${vehicle.model}?`)) return;
      state.vehicles = state.vehicles.filter(item => item.id !== id);
      state.maintenance = state.maintenance.filter(item => item.vehicleId !== id);
      saveState();
      notify("Veículo removido do mockup.");
      render();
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
    if (editMatch) {
      const id = Number(editMatch[1]);
      state.vehicles = state.vehicles.map(vehicle => vehicle.id === id ? { ...vehicle, ...payload } : vehicle);
      notify("Veículo atualizado.");
    } else {
      state.vehicles.push({ id: Date.now(), ...payload });
      notify("Veículo cadastrado.");
    }
    saveState();
    navigate("/vehicles");
  });

  document.querySelector("#maintenance-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const labor = Number(data.get("labor"));
    const parts = Number(data.get("parts"));
    const other = Number(data.get("other"));
    const odometer = Number(data.get("odometer"));
    if ([labor, parts, other, odometer].some(value => value < 0)) {
      notify("Custos e quilometragem devem ser positivos.");
      return;
    }
    state.maintenance.unshift({
      id: Date.now(),
      vehicleId: Number(data.get("vehicleId")),
      date: String(data.get("date")),
      center: String(data.get("center")).trim(),
      odometer,
      type: String(data.get("type")).trim(),
      labor,
      parts,
      other,
      description: String(data.get("description")).trim()
    });
    saveState();
    notify("Manutenção registrada.");
    navigate("/maintenance");
  });

  document.querySelector("#profile-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.profile = {
      fullName: String(data.get("fullName")).trim(),
      preferredName: String(data.get("preferredName")).trim(),
      email: String(data.get("email")).trim(),
      phone: String(data.get("phone")).trim(),
      birthDate: String(data.get("birthDate")).trim()
    };
    saveState();
    notify("Perfil atualizado no mockup.");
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
}

window.addEventListener("hashchange", render);
render();
