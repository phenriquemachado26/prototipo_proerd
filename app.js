const byId = (id) => document.getElementById(id);
const dialog = byId("login-dialog");
const openLogin = byId("open-login");
const loginForm = byId("login-form");
const cpf = byId("cpf");
const password = byId("password");
const accessToggle = byId("access-toggle");
const accessOptions = byId("access-options");
const desktop = matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)");
const compactMenu = matchMedia("(max-width: 720px), (hover: none) and (pointer: coarse)");
const menuToggle = byId("admin-menu-toggle");
const adminSidebar = byId("admin-sidebar");
const usersStorage = "proerd:prototype:users";
const coordinator = "coordinator";
const directorateLabel = "Diretoria";
const areaLabels = { overview: "Visão geral", profiles: "Perfis / Acesso", users: "Usuários / Acessos", audit: "Auditoria" };
const directorate = { id: coordinator, name: directorateLabel, permissions: Object.keys(areaLabels), fixed: true };

function fictitiousCpf(base) {
  const sum = Array.from(base).reduce((total, digit, position) => total + Number(digit) * (10 - position), 0);
  // Mantém o formato do CPF com um dígito verificador deliberadamente inválido.
  const invalidDigit = ((sum * 10 % 11) % 10 + 1) % 10;
  return base.slice(0, 3) + "." + base.slice(3, 6) + "." + base.slice(6) + "-" + invalidDigit + "0";
}

const mainCoordinator = {
  re: "124682-5",
  rank: "1º Sgt PM",
  name: "Marcelo Henrique Duarte",
  cpf: fictitiousCpf("238614759"),
  command: "CPI-2",
  battalion: "8º BPMI",
  company: "2ª Cia",
  group: "1º Gp PM",
  city: "Campinas/SP",
  corporateEmail: "marcelo.duarte@policiamilitar.example",
  personalEmail: "marcelo.h.duarte@correio.example",
};

const demos = {
  coordinator: {
    cpf: mainCoordinator.cpf, password: "ProerdDemo!26",
  },
  firstAccess: {
    name: "Ricardo Augusto Ribeiro", cpf: fictitiousCpf("374928615"), password: "ProerdInicio!26",
    role: coordinator, firstAccess: true,
  },
};

const demoRecord = {
  re: "127070-2",
  rank: "2º Sgt PM",
  name: "Alex Gustavo de Souza",
  cpf: fictitiousCpf("362814597"),
  command: "CPI-9",
  battalion: "10º BPMI",
  company: "1ª Cia",
  group: "2º Gp PM",
  city: "Piracicaba/SP",
  corporateEmail: "alex.souza@policiamilitar.example",
  personalEmail: "alex.g.souza@correio.example",
};

const secondDemoRecord = {
  ...demoRecord,
  re: "135201-7",
  rank: "Cb PM",
  name: "Marina Azevedo Costa",
  cpf: fictitiousCpf("318472659"),
  company: "3ª Cia",
  group: "1º Gp PM",
  corporateEmail: "marina.costa@policiamilitar.example",
  personalEmail: "marina.a.costa@correio.example",
};

const demoReStart = 126000;
const demoReEnd = 126100;
const demoGivenNames = ["Ana", "Bruno", "Camila", "Daniel", "Elisa", "Felipe", "Helena", "Igor", "Júlia", "Lucas", "Mariana"];
const demoFamilyNames = ["Almeida", "Barros", "Campos", "Dias", "Esteves", "Ferreira", "Gomes", "Lima", "Moura", "Ribeiro"];
const demoMiddleNames = ["Cardoso", "Nogueira", "Vieira", "Teixeira"];
const demoRanks = ["Sd PM", "Cb PM", "3º Sgt PM", "2º Sgt PM", "1º Sgt PM"];
const demoUnits = [
  { command: "CPI-2", battalion: "8º BPMI", city: "Campinas/SP" },
  { command: "CPI-9", battalion: "36º BPMI", city: "Limeira/SP" },
  { command: "CPI-9", battalion: "37º BPMI", city: "Rio Claro/SP" },
];

const demoDirectory = Array.from({ length: demoReEnd - demoReStart + 1 }, (_, index) => {
  const name = [
    demoGivenNames[index % demoGivenNames.length],
    demoMiddleNames[index % demoMiddleNames.length],
    demoFamilyNames[Math.floor(index / demoGivenNames.length)],
  ].join(" ");
  const mailbox = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll(" ", ".");
  return {
    ...demoUnits[index % demoUnits.length],
    re: String(demoReStart + index),
    rank: demoRanks[index % demoRanks.length],
    name,
    cpf: fictitiousCpf(String(274528360 + index * 317)),
    company: (index % 4 + 1) + "ª Cia",
    group: (index % 3 + 1) + "º Gp PM",
    corporateEmail: mailbox + "@policiamilitar.example",
    personalEmail: mailbox + "@correio.example",
  };
});

const seedCredential = {
  salt: "proerd-seed-coordinator-v1",
  hash: "7d3e4e6a97d5538420e6dcd1af834b42fe4fa5dfe07fef1e60856aa5dab1750f",
};

function availableDirectoryRecords(existing, startRe) {
  const occupied = new Set(Object.values(existing).map((user) => user.re));
  const offset = startRe - demoReStart;
  return [...demoDirectory.slice(offset), ...demoDirectory.slice(0, offset)]
    .filter((record) => !occupied.has(record.re) && !existing[record.cpf]);
}

function withAdditionalInactive(existing) {
  const seeded = availableDirectoryRecords(existing, 126091).slice(0, 2).map((record) => [
    record.cpf, { ...record, ...seedCredential, role: coordinator, firstAccess: false, inactive: true },
  ]);
  return { ...existing, ...Object.fromEntries(seeded) };
}

function initialUsers(existing = {}) {
  const seeded = availableDirectoryRecords(existing, 126080).slice(0, 11).map((record, index) => {
    const user = index < 8
      ? { ...record, ...seedCredential, role: coordinator, firstAccess: false, inactive: index >= 3 }
      : { ...record, pending: true };
    return [record.cpf, user];
  });
  return withAdditionalInactive(withMainCoordinator({ ...Object.fromEntries(seeded), ...existing }));
}

function withMainCoordinator(existing) {
  if (existing[mainCoordinator.cpf] || Object.values(existing).some((user) => user.re === mainCoordinator.re)) {
    return existing;
  }
  const user = {
    ...mainCoordinator, ...seedCredential, role: coordinator, firstAccess: false,
    additionalEmail: "marcelo.duarte@pessoal.example",
  };
  return { [user.cpf]: user, ...existing };
}

function readState(value) {
  const parsed = JSON.parse(value ?? "{}");
  if (parsed.version === 4) return parsed;
  let records = parsed.records;
  if (parsed.version === 2) records = withAdditionalInactive(records);
  else if (parsed.version === 1) records = withAdditionalInactive(withMainCoordinator(records));
  else if (parsed.version !== 3) records = initialUsers(parsed);
  return { records, profiles: {}, audit: [] };
}

const directoryRecord = location.protocol === "file:"
  ? new Promise((resolve) => {
    const fixture = document.createElement("script");
    fixture.src = "./cadastro-local.js";
    fixture.onload = () => resolve(globalThis.proerdLocalRecord ?? demoRecord);
    fixture.onerror = () => resolve(demoRecord);
    document.head.append(fixture);
  })
  : Promise.resolve(demoRecord);

const recordLabels = {
  rank: "Posto / Graduação", name: "Nome completo", cpf: "CPF", command: "Grande Comando",
  battalion: "Batalhão", company: "Cia", group: "GP", city: "Cidade",
  corporateEmail: "E-mail corporativo", personalEmail: "E-mail particular",
};

const statusMessage = (id, text) => { byId(id).textContent = text; };
const digitsOnly = (value) => value.replace(/[^0-9]/g, "");
const normalizeSearch = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
let account = null;
let view = "overview";
let lookupRecord = null;
let users = initialUsers();
let profiles = {};
let auditLog = [];
let userTab = "all";
let usersPage = 1;
let editorMode = "";

try {
  applyState(readState(localStorage.getItem(usersStorage)));
} catch {
  statusMessage("form-message", "Os cadastros deste navegador não puderam ser carregados.");
}

function applyState(state) {
  users = state.records;
  profiles = state.profiles;
  auditLog = state.audit;
}

function auditEntry(area, action, detail, actor = account) {
  return { time: new Date().toISOString(), actor: actor?.name ?? "Sistema", area, action, detail };
}

function saveState(changes, entry) {
  const updated = {
    version: 4, records: users, profiles, audit: entry ? [entry, ...auditLog] : auditLog, ...changes,
  };
  localStorage.setItem(usersStorage, JSON.stringify(updated));
  applyState(updated);
}

function persistUser(user, entry) {
  saveState({ records: { ...users, [user.cpf]: user } }, entry);
}

function formatRe(value) {
  const digits = digitsOnly(value).slice(0, 7);
  return digits.length === 7 ? digits.slice(0, 6) + "-" + digits.slice(6) : digits;
}

async function findDirectoryRecord(re) {
  const number = Number(re);
  if (re.length === 6 && number >= demoReStart && number <= demoReEnd) {
    return demoDirectory[number - demoReStart];
  }
  const primary = await directoryRecord;
  return [primary, secondDemoRecord, mainCoordinator].find((record) => record.re === re || record.re.split("-")[0] === re);
}

function registeredDirectoryUser(record) {
  return users[record.cpf] ?? Object.values(users).find((user) => user.re === record.re);
}

async function hashPassword(value, salt) {
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(value), "PBKDF2", false, ["deriveBits"],
  );
  const hash = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 600000,
  }, material, 256);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function withPassword(user, value) {
  const salt = crypto.getRandomValues(new Uint8Array(16)).join("-");
  const { password: demoPassword, ...record } = user;
  return { ...record, salt, hash: await hashPassword(value, salt) };
}

function setPasswordVisibility(input, visible) {
  const toggle = document.querySelector('.password-toggle[aria-controls="' + input.id + '"]');
  input.type = visible ? "text" : "password";
  toggle.setAttribute("aria-pressed", String(visible));
  toggle.setAttribute("aria-label", visible ? "Ocultar senha" : "Exibir senha");
}

for (const toggle of document.querySelectorAll(".password-toggle")) {
  const input = byId(toggle.getAttribute("aria-controls"));
  toggle.addEventListener("click", () => setPasswordVisibility(input, input.type === "password"));
}

function setAccessOptions(open) {
  accessOptions.hidden = !open;
  accessToggle.setAttribute("aria-expanded", String(open));
}

openLogin.addEventListener("click", () => dialog.showModal());
byId("close-login").addEventListener("click", () => dialog.close());
accessToggle.addEventListener("click", () => setAccessOptions(accessOptions.hidden));

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
  if (!byId("access-switcher").contains(event.target)) setAccessOptions(false);
});

dialog.addEventListener("cancel", (event) => {
  if (accessOptions.hidden) return;
  event.preventDefault();
  setAccessOptions(false);
  accessToggle.focus();
});

dialog.addEventListener("close", () => {
  loginForm.reset();
  showAccessRequest(false);
  cpf.setCustomValidity("");
  setPasswordVisibility(password, false);
  setAccessOptions(false);
  statusMessage("form-message", "");
  if (!account) openLogin.focus();
});

for (const option of accessOptions.querySelectorAll("[data-demo]")) {
  option.addEventListener("click", () => {
    const key = option.dataset.demo;
    const demo = demos[key];
    if (loginForm.hidden) showAccessRequest(false);
    cpf.value = demo.cpf;
    cpf.setCustomValidity("");
    const stored = users[demo.cpf];
    const canFillPassword = key === "coordinator" ? stored?.salt === seedCredential.salt : !stored;
    password.value = canFillPassword ? demo.password : "";
    setPasswordVisibility(password, false);
    statusMessage("form-message", "");
    setAccessOptions(false);
    password.focus();
  });
}

function restoreInitialState() {
  applyState({ records: initialUsers(), profiles: {}, audit: [] });
  if (dialog.open) dialog.close();
  signOut();
}

byId("reset-prototype").addEventListener("click", () => {
  try {
    localStorage.removeItem(usersStorage);
    restoreInitialState();
  } catch {
    setAccessOptions(false);
    accessToggle.focus();
    statusMessage("form-message", "Não foi possível restaurar o protótipo neste navegador.");
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== usersStorage) return;
  if (event.newValue === null) {
    restoreInitialState();
    return;
  }
  const previousAccount = account && users[account.cpf];
  applyState(readState(event.newValue));
  if (previousAccount) {
    const updated = users[previousAccount.cpf];
    if (!isActiveAccount(updated)) {
      signOut();
      return;
    }
    account = updated;
  }
  if (account && !account.firstAccess) setView(view, false);
});

cpf.addEventListener("input", () => {
  const digitsBeforeCaret = digitsOnly(cpf.value.slice(0, cpf.selectionStart)).length;
  const digits = digitsOnly(cpf.value).slice(0, 11);
  cpf.value = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)]
    .filter(Boolean).join(".") + (digits.length > 9 ? "-" + digits.slice(9) : "");

  let formattedCaret = 0;
  let digitsSeen = 0;
  while (formattedCaret < cpf.value.length && digitsSeen < digitsBeforeCaret) {
    if (/[0-9]/.test(cpf.value[formattedCaret])) digitsSeen += 1;
    formattedCaret += 1;
  }
  cpf.setSelectionRange(formattedCaret, formattedCaret);
  cpf.setCustomValidity("");
});

cpf.addEventListener("invalid", () => cpf.setCustomValidity("Informe um CPF com 11 dígitos."));

function profileFor(id) {
  return id === coordinator ? directorate : profiles[id];
}

function isActiveAccount(user) {
  const profile = profileFor(user?.role);
  return Boolean(user && !user.pending && !user.inactive && profile && !profile.inactive);
}

function hasArea(area) {
  return isActiveAccount(account) && !account.firstAccess
    && (area === "overview" || desktop.matches) && profileFor(account.role).permissions.includes(area);
}

function canAssignProfile(profile) {
  return Boolean(profile && account && (account.role === coordinator || (!profile.fixed
    && profile.permissions.every((area) => profileFor(account.role).permissions.includes(area)))));
}

function canChangeUser(user) {
  return Boolean(canManageUsers() && user && (user.pending || canAssignProfile(profileFor(user.role))));
}

function canManageUsers() {
  return hasArea("users");
}

function setView(next, focus = true) {
  const available = Object.fromEntries(Object.keys(areaLabels).map((area) => [area, hasArea(area)]));
  view = available[next] ? next : Object.keys(available).find((name) => available[name]) ?? "unavailable";
  for (const name of [...Object.keys(areaLabels), "unavailable"]) {
    byId(name + "-view").hidden = view !== name;
  }
  byId("management-menu").hidden = !available.profiles && !available.users && !available.audit;
  for (const item of document.querySelectorAll(".admin-nav [data-view]")) {
    item.hidden = !available[item.dataset.view];
    if (item.dataset.view === view) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  if (!available.users && (lookupDialog.open || result.open || !enrollment.hidden)) closeEditor();
  if (!available.profiles && profileDialog.open) profileDialog.close();
  if (!available.audit && auditDialog.open) auditDialog.close();
  if (account) statusMessage("account-role", profileFor(account.role)?.name ?? "");
  if (view === "users") renderUsers();
  if (view === "overview") renderOverview();
  if (view === "profiles") renderProfiles();
  if (view === "audit") renderAudit();
  if (focus) byId(view + "-view").querySelector("h1").focus();
}

function showAccount() {
  byId("opening").hidden = Boolean(account);
  byId("first-access").hidden = !account?.firstAccess;
  byId("admin").hidden = !account || account.firstAccess;
  if (!account) {
    openLogin.focus();
    return;
  }
  if (account.firstAccess) {
    byId("first-access-title").focus();
    return;
  }
  statusMessage("account-name", account.name);
  setView("overview");
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = loginForm.querySelector('button[type="submit"]');
  if (submit.disabled) return;
  const enteredCpf = cpf.value;
  const enteredPassword = password.value;
  const stored = users[enteredCpf];
  const user = stored ?? (enteredCpf === demos.firstAccess.cpf ? demos.firstAccess : null);

  submit.disabled = true;
  try {
    const valid = user && !user.pending && (user.hash
      ? await hashPassword(enteredPassword, user.salt) === user.hash
      : enteredPassword === user.password);
    if (!dialog.open || cpf.value !== enteredCpf || password.value !== enteredPassword) return;
    if (!valid) {
      statusMessage("form-message", "CPF ou senha inválidos.");
      return;
    }
    const authenticated = stored ? users[enteredCpf] : user;
    if (!isActiveAccount(authenticated)) {
      statusMessage("form-message", "Este acesso está indisponível. Consulte o responsável pelo cadastro.");
      return;
    }
    saveState({}, auditEntry("Acesso", "Entrada no sistema", "Entrou com o perfil " + profileFor(authenticated.role).name + ".", authenticated));
    account = authenticated;
    dialog.close();
    showAccount();
  } catch {
    statusMessage("form-message", "Não foi possível verificar a senha neste navegador.");
  } finally {
    submit.disabled = false;
  }
});

byId("forgot-password").addEventListener("click", () => {
  statusMessage("form-message", "A recuperação de senha ainda não está disponível no protótipo.");
});

const requestForm = byId("access-request-form");
const requestRe = byId("request-re");

function showAccessRequest(show) {
  loginForm.hidden = show;
  requestForm.hidden = !show;
  byId("request-access").hidden = show;
  byId("back-to-login").hidden = !show;
  statusMessage("login-title", show ? "Solicitar acesso" : "Acesse sua conta");
  if (show) {
    setAccessOptions(false);
    requestRe.focus();
  } else {
    requestForm.reset();
    statusMessage("request-status", "");
  }
}

byId("request-access").addEventListener("click", () => showAccessRequest(true));
byId("back-to-login").addEventListener("click", () => {
  showAccessRequest(false);
  cpf.focus();
});
requestRe.addEventListener("input", () => {
  requestRe.value = formatRe(requestRe.value);
  statusMessage("request-status", "");
});

requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const requestedRe = requestRe.value;
  const record = await findDirectoryRecord(requestedRe);
  if (!dialog.open || requestForm.hidden || requestRe.value !== requestedRe) return;
  if (!record) {
    statusMessage("request-status", "RE não localizado. Confira o número informado.");
    return;
  }
  const existing = registeredDirectoryUser(record);
  if (existing) {
    statusMessage("request-status", existing.pending
      ? "Já existe uma solicitação em análise para este RE."
      : "Este RE já possui cadastro. Consulte o responsável pelo acesso.");
    return;
  }
  try {
    persistUser({ ...record, pending: true }, auditEntry(areaLabels.users, "Solicitação enviada",
      "Solicitou acesso com o RE " + record.re + ".", record));
    requestForm.reset();
    statusMessage("request-status", "Solicitação enviada para análise.");
  } catch {
    statusMessage("request-status", "Não foi possível registrar a solicitação neste navegador.");
  }
});

const changeForm = byId("change-password-form");
const newPassword = byId("new-password");
const confirmPassword = byId("confirm-password");

changeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!account?.firstAccess) return;
  const pendingAccount = account;
  const enteredPassword = newPassword.value;
  if (enteredPassword.length < 8 || enteredPassword !== confirmPassword.value) {
    statusMessage("change-status", "As senhas devem coincidir e ter pelo menos 8 caracteres.");
    return;
  }
  const submit = changeForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const unchanged = pendingAccount.hash
      ? await hashPassword(enteredPassword, pendingAccount.salt) === pendingAccount.hash
      : enteredPassword === pendingAccount.password;
    if (unchanged) {
      statusMessage("change-status", "Escolha uma senha diferente da senha temporária.");
      return;
    }
    const updated = await withPassword({ ...pendingAccount, firstAccess: false }, enteredPassword);
    if (account !== pendingAccount || !isActiveAccount(account)) return;
    persistUser(updated, auditEntry("Acesso", "Senha alterada", "Concluiu a troca de senha do primeiro acesso."));
    account = updated;
    changeForm.reset();
    setPasswordVisibility(newPassword, false);
    statusMessage("change-status", "");
    showAccount();
  } catch {
    statusMessage("change-status", "Não foi possível salvar a senha neste navegador.");
  } finally {
    submit.disabled = false;
  }
});

function signOut() {
  account = null;
  changeForm.reset();
  setPasswordVisibility(newPassword, false);
  statusMessage("change-status", "");
  closeEditor();
  if (profileDialog.open) profileDialog.close();
  if (auditDialog.open) auditDialog.close();
  byId("users-search").value = "";
  byId("users-page-size").value = "10";
  statusMessage("users-status", "");
  selectUsersTab("all");
  showAccount();
}

for (const logout of document.querySelectorAll("[data-logout]")) {
  logout.addEventListener("click", () => {
    try {
      if (account) saveState({}, auditEntry("Acesso", "Saída do sistema", "Encerrou a sessão."));
    } catch {
      statusMessage("form-message", "Não foi possível registrar a saída neste navegador.");
    } finally {
      signOut();
    }
  });
}

function setAdminMenu(expanded) {
  adminSidebar.hidden = !expanded;
  menuToggle.setAttribute("aria-expanded", String(expanded));
  menuToggle.setAttribute("aria-label", expanded ? "Recolher menu" : "Abrir menu");
}

setAdminMenu(!compactMenu.matches);
menuToggle.addEventListener("click", () => setAdminMenu(adminSidebar.hidden));
compactMenu.addEventListener("change", () => {
  const restoreFocus = adminSidebar.contains(document.activeElement);
  setAdminMenu(!compactMenu.matches);
  if (compactMenu.matches && restoreFocus) menuToggle.focus();
});

for (const link of document.querySelectorAll("[data-view]")) {
  link.addEventListener("click", () => {
    if (compactMenu.matches) setAdminMenu(false);
    setView(link.dataset.view);
  });
}

desktop.addEventListener("change", () => {
  if (account && !account.firstAccess) setView(view);
});

const lookupDialog = byId("lookup-dialog");
const profileDialog = byId("profile-dialog");
const auditDialog = byId("audit-dialog");
const lookupForm = byId("lookup-form");
const reInput = byId("registration-re");
const enrollment = byId("enrollment-form");
const saveUser = byId("save-user");
const newRole = byId("new-role");
const additionalEmail = byId("additional-email");
const result = byId("access-result");
const temporaryPassword = byId("temporary-password");
const usersSearch = byId("users-search");
const usersPageSize = byId("users-page-size");
const usersPagination = byId("users-pagination");
const pageButtons = Array.from(usersPagination.querySelectorAll("[data-page-action]"));
const tabs = Array.from(document.querySelectorAll("[data-user-tab]"));

function buildSwitch(label, checked, disabled) {
  const control = document.createElement("label");
  control.className = "switch";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = checked;
  input.disabled = disabled;
  input.setAttribute("role", "switch");
  input.setAttribute("aria-label", label);
  const track = document.createElement("span");
  track.className = "switch-track";
  track.setAttribute("aria-hidden", "true");
  control.append(input, track);
  return { control, input };
}

function permissionControls(container, permissions, editable) {
  container.replaceChildren();
  for (const [area, label] of Object.entries(areaLabels)) {
    const { control, input } = buildSwitch(label, permissions.includes(area),
      !editable || !profileFor(account.role).permissions.includes(area));
    input.name = "permissions";
    input.value = area;
    control.append(document.createTextNode(label));
    container.append(control);
  }
}

function updatePermissions() {
  const profile = profileFor(newRole.value);
  const controls = byId("coordinator-permissions");
  controls.hidden = !profile;
  if (profile) permissionControls(controls, profile.permissions, false);
  else controls.replaceChildren();
  statusMessage("permission-summary", !profile ? "Selecione um perfil para ver as permissões."
    : profile.fixed ? "A Diretoria tem acesso a todas as funcionalidades. As permissões deste perfil são fixas."
      : "Os acessos deste perfil são definidos em Perfis / Acesso.");
}

function setRoleOptions(current) {
  const options = [directorate, ...Object.values(profiles)]
    .filter((profile) => canAssignProfile(profile) && (!profile.inactive || profile.id === current))
    .map((profile) => new Option(profile.name + (profile.inactive ? " (inativo)" : ""), profile.id));
  newRole.replaceChildren(new Option("Selecione o perfil", ""), ...options);
  newRole.value = current ?? "";
}

function clearEnrollment() {
  lookupRecord = null;
  enrollment.reset();
  enrollment.hidden = true;
  updatePermissions();
  byId("military-record").replaceChildren();
  statusMessage("enrollment-status", "");
}

function clearResult() {
  if (result.open) result.close();
  temporaryPassword.value = "";
  statusMessage("access-user-name", "");
  statusMessage("access-user-cpf", "");
  byId("email-recipients").replaceChildren();
  statusMessage("copy-status", "");
}

byId("close-access-result").addEventListener("click", () => result.close());
result.addEventListener("click", (event) => {
  if (event.target === result) result.close();
});
result.addEventListener("close", () => {
  if (result.open) return;
  clearResult();
  if (view === "users" && canManageUsers()) byId("new-user").focus();
});

function closeEditor() {
  editorMode = "";
  if (lookupDialog.open) lookupDialog.close();
  lookupForm.reset();
  statusMessage("lookup-status", "");
  clearEnrollment();
  clearResult();
}

function openEditor(militaryRecord, mode) {
  if (mode !== "create") closeEditor();
  editorMode = mode;
  clearEnrollment();
  const record = byId("military-record");
  for (const [key, label] of Object.entries(recordLabels)) {
    const field = document.createElement("div");
    field.dataset.field = key;
    const name = document.createElement("dt");
    const value = document.createElement("dd");
    name.textContent = label;
    value.textContent = militaryRecord[key];
    field.append(name, value);
    record.append(field);
  }
  lookupRecord = militaryRecord;
  additionalEmail.value = militaryRecord.additionalEmail ?? "";
  setRoleOptions(militaryRecord.role);
  updatePermissions();
  statusMessage("editor-title", mode === "edit" ? "Editar usuário" : mode === "approve" ? "Analisar solicitação" : "Dados do usuário");
  saveUser.textContent = mode === "edit" ? "Salvar alterações" : mode === "approve" ? "Aprovar acesso" : "Confirmar cadastro";
  enrollment.hidden = false;
  byId("editor-title").focus();
}

byId("new-user").addEventListener("click", () => {
  if (!canManageUsers()) return;
  closeEditor();
  editorMode = "create";
  lookupDialog.showModal();
});

byId("close-lookup").addEventListener("click", () => lookupDialog.close());
lookupDialog.addEventListener("click", (event) => {
  if (event.target === lookupDialog) lookupDialog.close();
});
lookupDialog.addEventListener("close", () => {
  if (lookupDialog.open) return;
  lookupForm.reset();
  statusMessage("lookup-status", "");
  if (!lookupRecord && editorMode === "create") {
    editorMode = "";
    if (view === "users" && canManageUsers()) byId("new-user").focus();
  }
});

for (const cancel of document.querySelectorAll("[data-cancel-editor]")) {
  cancel.addEventListener("click", () => {
    closeEditor();
    byId("new-user").focus();
  });
}

async function lookup() {
  const enteredRe = reInput.value;
  if (digitsOnly(enteredRe).length < 6) {
    statusMessage("lookup-status", "Informe o RE com pelo menos 6 dígitos.");
    return;
  }
  const militaryRecord = await findDirectoryRecord(enteredRe);
  if (!canManageUsers() || !lookupDialog.open || editorMode !== "create" || enteredRe !== reInput.value) return;
  if (!militaryRecord) {
    statusMessage("lookup-status", "RE não localizado. Confira os números informados.");
    return;
  }
  const existing = registeredDirectoryUser(militaryRecord);
  if (existing) {
    statusMessage("lookup-status", existing.pending
      ? "Este RE está na aba Pendências."
      : "Este usuário já foi cadastrado.");
    return;
  }
  lookupDialog.close();
  openEditor(militaryRecord, "create");
}

reInput.addEventListener("input", () => {
  reInput.value = formatRe(reInput.value);
  statusMessage("lookup-status", "");
});

lookupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  lookup();
});

newRole.addEventListener("change", updatePermissions);

function selectUsersTab(tab) {
  userTab = tab;
  usersPage = 1;
  for (const button of tabs) {
    const selected = button.dataset.userTab === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  byId("users-panel").setAttribute("aria-labelledby", tab + "-tab");
  renderUsers();
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    statusMessage("users-status", "");
    selectUsersTab(tab.dataset.userTab);
  });
}

byId("user-tabs").addEventListener("keydown", (event) => {
  const index = tabs.findIndex((tab) => tab.dataset.userTab === userTab);
  let next;
  switch (event.key) {
    case "ArrowRight": next = (index + 1) % tabs.length; break;
    case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
    case "Home": next = 0; break;
    case "End": next = tabs.length - 1; break;
    default: return;
  }
  event.preventDefault();
  tabs[next].click();
  tabs[next].focus();
});

usersSearch.addEventListener("input", () => {
  statusMessage("users-status", "");
  usersPage = 1;
  renderUsers();
});

usersPageSize.addEventListener("change", () => {
  usersPage = 1;
  renderUsers();
});

for (const button of pageButtons) {
  button.addEventListener("click", () => {
    usersPage = Number(button.dataset.page);
    renderUsers();
    if (button.disabled) byId("users-page-summary").focus();
  });
}

function userStatus(user) {
  if (user.pending) return "Solicitação pendente";
  if (user.inactive) return "Inativo";
  return user.firstAccess ? "Primeiro acesso pendente" : "Ativo";
}

function userCategory(user) {
  return user.pending ? "pending" : user.inactive ? "inactive" : "registered";
}

function renderOverview() {
  const counts = { registered: 0, pending: 0, inactive: 0 };
  const canSeePending = profileFor(account.role).permissions.includes("users");
  byId("overview-pending-panel").hidden = !canSeePending;
  const pendingRows = byId("overview-pending-list");
  pendingRows.replaceChildren();
  for (const user of Object.values(users)) {
    if (!user.re) continue;
    const category = userCategory(user);
    counts[category] += 1;
    if (category === "pending" && canSeePending) {
      const row = pendingRows.insertRow();
      row.insertCell().textContent = user.name;
      row.insertCell().textContent = user.re;
      row.insertCell().append(statusBadge("Pendente", "pending"));
    }
  }
  byId("overview-pending-empty").hidden = counts.pending > 0;
  const total = counts.registered + counts.pending + counts.inactive;
  for (const [category, count] of Object.entries({ total, ...counts })) {
    const metric = byId("overview-" + category);
    metric.textContent = count;
    metric.style.setProperty("--metric-share", (total ? count / total * 100 : 0) + "%");
    statusMessage("distribution-" + category, count);
  }
  const ring = byId("distribution-ring");
  ring.dataset.empty = String(total === 0);
  ring.style.setProperty("--registered-end", (total ? counts.registered / total * 100 : 0) + "%");
  ring.style.setProperty("--pending-end", (total ? (counts.registered + counts.pending) / total * 100 : 0) + "%");
}

function statusBadge(text, status) {
  const badge = document.createElement("span");
  badge.className = "status-badge";
  badge.dataset.status = status;
  badge.textContent = text;
  return badge;
}

function rowButton(label, action, icon) {
  const button = document.createElement("button");
  button.type = "button";
  if (icon) {
    button.className = "icon-button row-icon-button";
    button.setAttribute("aria-label", label);
    button.title = label;
    const glyph = document.createElement("span");
    glyph.className = "ui-icon icon-" + icon;
    glyph.setAttribute("aria-hidden", "true");
    button.append(glyph);
  } else {
    button.className = "text-button";
    button.textContent = label;
  }
  button.addEventListener("click", action);
  return button;
}

function activationSwitch(user) {
  const { control, input } = buildSwitch("Acesso ativo: " + user.name, !user.inactive, !canChangeUser(user));
  control.classList.add("row-switch");
  control.title = user.inactive ? "Reativar acesso" : "Inativar acesso";
  input.addEventListener("change", () => {
    if (!canChangeUser(users[user.cpf])) {
      input.checked = !user.inactive;
      return;
    }
    const active = input.checked;
    try {
      persistUser({ ...users[user.cpf], inactive: !active }, auditEntry(areaLabels.users,
        active ? "Usuário reativado" : "Usuário inativado", user.name + " (RE " + user.re + ")."));
      if (account.cpf === user.cpf && !active) {
        signOut();
        return;
      }
      if (lookupRecord?.cpf === user.cpf) closeEditor();
      renderUsers();
      statusMessage("users-status", active ? "Usuário reativado." : "Usuário inativado.");
      byId(userTab + "-tab").focus();
    } catch {
      input.checked = !active;
      statusMessage("users-status", "Não foi possível alterar o status do usuário.");
    }
  });
  return control;
}

function deleteUser(user) {
  if (!canChangeUser(users[user.cpf])) return;
  if (account.cpf === user.cpf) {
    statusMessage("users-status", "Você não pode excluir a própria conta.");
    return;
  }
  const message = user.pending ? "Excluir a solicitação de " : "Excluir o cadastro de ";
  if (!window.confirm(message + user.name + "?")) return;
  try {
    const updated = { ...users };
    delete updated[user.cpf];
    saveState({ records: updated }, auditEntry(areaLabels.users,
      user.pending ? "Solicitação excluída" : "Usuário excluído", user.name + " (RE " + user.re + ")."));
    if (lookupRecord?.cpf === user.cpf) closeEditor();
    renderUsers();
    statusMessage("users-status", user.pending ? "Solicitação excluída." : "Usuário excluído.");
    byId(userTab + "-tab").focus();
  } catch {
    statusMessage("users-status", "Não foi possível excluir o cadastro.");
  }
}

function renderUsers() {
  const tbody = byId("users-list");
  tbody.replaceChildren();
  const query = normalizeSearch(usersSearch.value);
  const digitsQuery = /^[0-9-]+$/.test(query) ? digitsOnly(query) : "";
  const statusQuery = ["ativo", "inativo", "pendente"].includes(query);
  const records = [];
  for (const user of Object.values(users)) {
    const tab = userCategory(user);
    if (!user.re || (userTab !== "all" && tab !== userTab)) continue;
    const role = user.pending ? "A definir" : profileFor(user.role)?.name ?? "Perfil indisponível";
    const status = userStatus(user);
    if (query) {
      const matches = statusQuery
        ? normalizeSearch(status).split(" ").includes(query)
        : [user.name, user.re, role, status].some((value) => normalizeSearch(value).includes(query))
          || (digitsQuery && digitsOnly(user.re).includes(digitsQuery));
      if (!matches) continue;
    }
    records.push({ user, role, status });
  }
  const pageSize = Number(usersPageSize.value);
  const lastPage = Math.max(1, Math.ceil(records.length / pageSize));
  usersPage = Math.min(usersPage, lastPage);
  const offset = (usersPage - 1) * pageSize;
  const visible = records.slice(offset, offset + pageSize);
  for (const { user, role, status } of visible) {
    const row = tbody.insertRow();
    for (const value of [user.name, user.re, role]) {
      row.insertCell().textContent = value;
    }
    const badgeStatus = user.pending || (!user.inactive && user.firstAccess) ? "pending" : user.inactive ? "inactive" : "active";
    row.insertCell().append(statusBadge(user.pending ? "Pendente" : status, badgeStatus));
    const actions = document.createElement("div");
    actions.className = "row-actions";
    if (!user.pending) actions.append(activationSwitch(user));
    const remove = rowButton("Excluir", () => deleteUser(user), "trash");
    const editable = canChangeUser(user);
    if (!editable || user.cpf === account?.cpf) {
      remove.disabled = true;
      remove.title = editable ? "Você não pode excluir a própria conta." : "Sem permissão para excluir este usuário.";
    }
    const edit = rowButton(user.pending ? "Analisar" : "Editar", () => {
      const current = users[user.cpf];
      if (canChangeUser(current)) openEditor(current, current.pending ? "approve" : "edit");
    }, user.pending ? null : "edit");
    edit.disabled = !editable;
    actions.append(edit, remove);
    row.insertCell().append(actions);
  }
  const emptyMessage = {
    all: "Nenhum registro de acesso.",
    registered: "Nenhum usuário cadastrado.",
    pending: "Nenhuma solicitação pendente.",
    inactive: "Nenhum usuário inativado.",
  };
  statusMessage("empty-users", query ? "Nenhum resultado para esta busca." : emptyMessage[userTab]);
  byId("empty-users").hidden = records.length > 0;
  byId("users-table").hidden = records.length === 0;
  usersPagination.hidden = records.length === 0;
  statusMessage("users-page-summary", records.length
    ? (offset + 1) + "–" + (offset + visible.length) + " de " + records.length
    : "");
  statusMessage("users-current-page", usersPage);
  byId("users-current-page").setAttribute("aria-label", "Página " + usersPage + " de " + lastPage);
  const destinations = {
    first: 1,
    previous: Math.max(1, usersPage - 1),
    next: Math.min(lastPage, usersPage + 1),
    last: lastPage,
  };
  for (const button of pageButtons) {
    const destination = destinations[button.dataset.pageAction];
    button.dataset.page = String(destination);
    button.disabled = usersPage === destination;
  }
}

enrollment.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!canManageUsers() || !lookupRecord) return;
  const enrollingAccount = account;
  const record = lookupRecord;
  const mode = editorMode;
  const profile = profileFor(newRole.value);
  if (!canAssignProfile(profile) || (profile.inactive && (mode !== "edit" || record.role !== profile.id))) {
    statusMessage("enrollment-status", "Selecione um perfil ativo ao qual você pode conceder acesso.");
    return;
  }
  const extraEmail = additionalEmail.value.trim();
  if (extraEmail && [record.corporateEmail, record.personalEmail].includes(extraEmail.toLowerCase())) {
    statusMessage("enrollment-status", "O 2º e-mail particular deve ser diferente dos e-mails já cadastrados.");
    additionalEmail.focus();
    return;
  }

  const changes = { additionalEmail: extraEmail, role: newRole.value };
  if (saveUser.disabled) return;
  saveUser.disabled = true;
  try {
    if (mode === "edit") {
      const existing = users[record.cpf];
      if (!canChangeUser(existing) || existing.pending) {
        statusMessage("enrollment-status", "O cadastro não está mais disponível para edição.");
        return;
      }
      const updated = { ...existing, ...changes };
      const revisions = [];
      if (existing.role !== updated.role) revisions.push("Perfil de " + (profileFor(existing.role)?.name ?? "indisponível") + " para " + profile.name + ".");
      if ((existing.additionalEmail ?? "") !== extraEmail) revisions.push("Segundo e-mail particular alterado.");
      const detail = revisions.length ? revisions.join(" ") : "Cadastro salvo sem mudanças nos campos editáveis.";
      persistUser(updated, auditEntry(areaLabels.users, "Usuário editado", updated.name + " (RE " + updated.re + "). " + detail));
      closeEditor();
      renderUsers();
      statusMessage("users-status", "Alterações salvas.");
      if (account.cpf === updated.cpf) {
        account = updated;
        setView(view);
      } else {
        byId(userTab + "-tab").focus();
      }
      return;
    }
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(9)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const temporary = "Prd!" + suffix;
    const user = await withPassword({
      ...record, ...changes, firstAccess: true, pending: false,
    }, temporary);
    if (account !== enrollingAccount || !canManageUsers() || lookupRecord !== record || editorMode !== mode || view !== "users") return;
    const existing = registeredDirectoryUser(user);
    if (!canAssignProfile(profileFor(user.role)) || profileFor(user.role).inactive
      || (mode === "approve" ? !existing?.pending : Boolean(existing))) {
      statusMessage("enrollment-status", "O cadastro foi alterado. Reabra o formulário antes de continuar.");
      return;
    }
    persistUser(user, auditEntry(areaLabels.users, mode === "approve" ? "Solicitação aprovada" : "Usuário cadastrado",
      user.name + " (RE " + user.re + ") recebeu o perfil " + profileFor(user.role).name + "."));
    closeEditor();
    usersSearch.value = "";
    selectUsersTab("registered");
    statusMessage("users-status", mode === "approve" ? "Solicitação aprovada." : "Usuário cadastrado.");
    statusMessage("access-user-name", user.name);
    statusMessage("access-user-cpf", user.cpf);
    temporaryPassword.value = temporary;
    for (const email of [user.corporateEmail, user.personalEmail, user.additionalEmail].filter(Boolean)) {
      const item = document.createElement("li");
      item.textContent = email;
      byId("email-recipients").append(item);
    }
    result.showModal();
    byId("access-title").focus();
  } catch {
    statusMessage("enrollment-status", "Não foi possível salvar o cadastro neste navegador.");
  } finally {
    saveUser.disabled = false;
  }
});

byId("copy-password").addEventListener("click", async () => {
  const value = temporaryPassword.value;
  if (!result.open || !canManageUsers() || !value) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
  } catch {
    // Quando a área de transferência está indisponível, permitimos a cópia manual.
  }
  if (!result.open || temporaryPassword.value !== value) return;
  if (!copied) temporaryPassword.select();
  if (copied) {
    try {
      saveState({}, auditEntry(areaLabels.users, "Senha provisória copiada",
        "Copiou a senha provisória do cadastro de " + byId("access-user-name").textContent + "."));
    } catch {
      statusMessage("copy-status", "Senha copiada. A ação não pôde ser registrada.");
      return;
    }
  }
  statusMessage("copy-status", copied ? "Senha copiada." : "Senha selecionada. Use Ctrl+C para copiar.");
});

const profileForm = byId("profile-form");
const profileName = byId("profile-name");
let editingProfile = "";

function permissionDescription(permissions) {
  return permissions.length ? permissions.map((area) => areaLabels[area]).join(", ") : "Sem acessos";
}

function openProfileEditor(profile) {
  if (!hasArea("profiles") || (profile && (profile.fixed || !canAssignProfile(profile)))) return;
  editingProfile = profile?.id ?? "";
  profileName.value = profile?.name ?? "";
  permissionControls(byId("profile-permissions"), profile?.permissions ?? [], true);
  statusMessage("profile-title", profile ? "Editar perfil" : "Incluir perfil");
  statusMessage("profile-status", "");
  profileDialog.showModal();
}

byId("new-profile").addEventListener("click", () => openProfileEditor());
byId("close-profile").addEventListener("click", () => profileDialog.close());
profileDialog.addEventListener("click", (event) => {
  if (event.target === profileDialog) profileDialog.close();
});

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!profileDialog.open || !hasArea("profiles")) return;
  const existing = editingProfile ? profiles[editingProfile] : null;
  if (editingProfile && (!existing || !canAssignProfile(existing))) {
    statusMessage("profile-status", "Este perfil não está disponível para edição.");
    return;
  }
  const name = profileName.value.trim();
  if (!name) {
    statusMessage("profile-status", "Informe o nome do perfil.");
    return;
  }
  if ([directorate, ...Object.values(profiles)].some((profile) => profile.id !== existing?.id
    && normalizeSearch(profile.name) === normalizeSearch(name))) {
    statusMessage("profile-status", "Já existe um perfil com esse nome.");
    return;
  }
  const selected = new FormData(profileForm).getAll("permissions");
  const permissions = profileFor(account.role).permissions.filter((area) => selected.includes(area));
  const id = existing?.id ?? crypto.randomUUID();
  const profile = { id, name, permissions, inactive: existing?.inactive ?? false };
  const detail = existing
    ? "Perfil " + existing.name + " atualizado para " + name + ". Acessos anteriores: " + permissionDescription(existing.permissions) + ". Novos acessos: " + permissionDescription(permissions) + "."
    : "Perfil " + name + " criado com os acessos: " + permissionDescription(permissions) + ".";
  try {
    saveState({ profiles: { ...profiles, [id]: profile } },
      auditEntry(areaLabels.profiles, existing ? "Perfil editado" : "Perfil criado", detail));
    profileDialog.close();
    statusMessage("profiles-status", existing ? "Perfil atualizado." : "Perfil criado.");
    setView("profiles", false);
  } catch {
    statusMessage("profile-status", "Não foi possível salvar o perfil neste navegador.");
  }
});

function deleteProfile(profile) {
  if (!hasArea("profiles") || !profiles[profile.id] || !canAssignProfile(profiles[profile.id])) return;
  if (Object.values(users).some((user) => user.role === profile.id)) {
    statusMessage("profiles-status", "Altere o perfil dos usuários vinculados antes de excluir " + profile.name + ".");
    return;
  }
  if (!window.confirm("Excluir o perfil " + profile.name + "?")) return;
  const updated = { ...profiles };
  delete updated[profile.id];
  try {
    saveState({ profiles: updated }, auditEntry(areaLabels.profiles, "Perfil excluído", "Perfil " + profile.name + " excluído."));
    renderProfiles();
    statusMessage("profiles-status", "Perfil excluído.");
    byId("new-profile").focus();
  } catch {
    statusMessage("profiles-status", "Não foi possível excluir o perfil neste navegador.");
  }
}

function profileSwitch(profile, editable) {
  const { control, input } = buildSwitch("Perfil ativo: " + profile.name, !profile.inactive, !editable);
  control.classList.add("row-switch");
  input.addEventListener("change", () => {
    const current = profiles[profile.id];
    const active = input.checked;
    if (!hasArea("profiles") || !current || !canAssignProfile(current)) {
      input.checked = !active;
      return;
    }
    try {
      saveState({ profiles: { ...profiles, [profile.id]: { ...current, inactive: !active } } },
        auditEntry(areaLabels.profiles, active ? "Perfil reativado" : "Perfil inativado",
          "Perfil " + current.name + (active ? " reativado." : " inativado. Os usuários vinculados ficam sem acesso enquanto o perfil estiver inativo.")));
      if (!isActiveAccount(account)) {
        signOut();
        return;
      }
      renderProfiles();
      statusMessage("profiles-status", active ? "Perfil reativado." : "Perfil inativado.");
      byId("new-profile").focus();
    } catch {
      input.checked = !active;
      statusMessage("profiles-status", "Não foi possível alterar o status do perfil.");
    }
  });
  return control;
}

function renderProfiles() {
  const list = byId("profiles-list");
  list.replaceChildren();
  for (const profile of [directorate, ...Object.values(profiles)]) {
    const row = list.insertRow();
    row.insertCell().textContent = profile.name;
    row.insertCell().textContent = profile.fixed ? "Acesso completo" : permissionDescription(profile.permissions);
    row.insertCell().append(statusBadge(profile.inactive ? "Inativo" : "Ativo", profile.inactive ? "inactive" : "active"));
    const cell = row.insertCell();
    if (profile.fixed) {
      cell.textContent = "Perfil fixo";
      continue;
    }
    const editable = canAssignProfile(profile);
    const actions = document.createElement("div");
    const edit = rowButton("Editar", () => {
      const current = profiles[profile.id];
      if (current) openProfileEditor(current);
    }, "edit");
    const remove = rowButton("Excluir", () => deleteProfile(profile), "trash");
    edit.disabled = !editable;
    remove.disabled = !editable;
    actions.className = "row-actions";
    actions.append(profileSwitch(profile, editable), edit, remove);
    cell.append(actions);
  }
}

const auditSearch = byId("audit-search");
const auditArea = byId("audit-area");
const auditAction = byId("audit-action");
const auditActor = byId("audit-actor");
const auditTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "medium", timeZone: "America/Sao_Paulo",
});

function filterAudit(entries, select, key) {
  const selected = select.value;
  const values = [...new Set(entries.map((entry) => entry[key]))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  select.replaceChildren(new Option("Todos", ""), ...values.map((value) => new Option(value, value)));
  select.value = values.includes(selected) ? selected : "";
  return select.value ? entries.filter((entry) => entry[key] === select.value) : entries;
}

function renderAudit() {
  const byArea = filterAudit(auditLog, auditArea, "area");
  const byAction = filterAudit(byArea, auditAction, "action");
  const byActor = filterAudit(byAction, auditActor, "actor");
  const query = normalizeSearch(auditSearch.value);
  const rows = byId("audit-list");
  rows.replaceChildren();
  for (const entry of byActor) {
    const when = auditTime.format(new Date(entry.time));
    if (query && ![when, entry.actor, entry.area, entry.action, entry.detail]
      .some((value) => normalizeSearch(value).includes(query))) continue;
    const row = rows.insertRow();
    row.insertCell().textContent = when;
    row.insertCell().textContent = entry.actor;
    const action = document.createElement("div");
    action.className = "audit-action";
    action.append(entry.action, rowButton("Ver detalhes", () => showAuditDetails(entry), "clipboard"));
    row.insertCell().append(action);
  }
  byId("audit-empty").hidden = rows.rows.length > 0;
  byId("audit-table").hidden = rows.rows.length === 0;
}

function showAuditDetails(entry) {
  if (!hasArea("audit")) return;
  statusMessage("audit-detail-time", auditTime.format(new Date(entry.time)));
  statusMessage("audit-detail-actor", entry.actor);
  statusMessage("audit-detail-area", entry.area);
  statusMessage("audit-detail-action", entry.action);
  statusMessage("audit-detail-description", entry.detail);
  auditDialog.showModal();
  byId("audit-title").focus();
}

auditSearch.addEventListener("input", renderAudit);
for (const filter of [auditArea, auditAction, auditActor]) filter.addEventListener("change", renderAudit);
byId("audit-clear").addEventListener("click", () => {
  for (const field of [auditSearch, auditArea, auditAction, auditActor]) field.value = "";
  renderAudit();
  auditSearch.focus();
});
byId("close-audit").addEventListener("click", () => auditDialog.close());
auditDialog.addEventListener("click", (event) => {
  if (event.target === auditDialog) auditDialog.close();
});
