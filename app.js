const byId = (id) => document.getElementById(id);
const dialog = byId("login-dialog");
const openLogin = byId("open-login");
const loginForm = byId("login-form");
const cpf = byId("cpf");
const password = byId("password");
const accessToggle = byId("access-toggle");
const accessOptions = byId("access-options");
const desktop = matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)");
const usersStorage = "proerd:prototype:users";
const coordinator = "coordinator";

const demos = {
  coordinator: {
    name: "Coordenador de demonstração", cpf: "000.000.000-01", password: "ProerdDemo!26",
    role: coordinator, firstAccess: false,
  },
  firstAccess: {
    name: "Coordenador de primeiro acesso", cpf: "000.000.000-02", password: "ProerdInicio!26",
    role: coordinator, firstAccess: true,
  },
};

const demoRecord = {
  re: "127070-2",
  rank: "2º Sgt PM",
  name: "Alex de Souza (demonstração)",
  cpf: "000.000.000-03",
  command: "Comando de demonstração",
  battalion: "Batalhão de demonstração",
  company: "Companhia de demonstração",
  group: "Grupo de demonstração",
  city: "Município de demonstração/SP",
  corporateEmail: "alex.souza@corporativo.example",
  personalEmail: "alex.souza@pessoal.example",
};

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
let account = null;
let view = "overview";
let lookupRecord = null;
let users = Object.create(null);

try {
  users = Object.assign(users, JSON.parse(localStorage.getItem(usersStorage) || "{}"));
} catch {
  statusMessage("form-message", "Os cadastros deste navegador não puderam ser carregados.");
}

function persistUser(user) {
  const updated = { ...users, [user.cpf]: user };
  localStorage.setItem(usersStorage, JSON.stringify(updated));
  users = updated;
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
  cpf.setCustomValidity("");
  setPasswordVisibility(password, false);
  setAccessOptions(false);
  statusMessage("form-message", "");
  if (!account) openLogin.focus();
});

for (const option of accessOptions.querySelectorAll("[data-demo]")) {
  option.addEventListener("click", () => {
    const demo = demos[option.dataset.demo];
    cpf.value = demo.cpf;
    cpf.setCustomValidity("");
    password.value = users[demo.cpf] ? "" : demo.password;
    setPasswordVisibility(password, false);
    statusMessage("form-message", "");
    setAccessOptions(false);
    password.focus();
  });
}

function restoreInitialState() {
  users = Object.create(null);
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
  if (event.key === usersStorage && event.newValue === null) restoreInitialState();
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

function hasPermission(feature) {
  return Boolean(account && !account.firstAccess && account.role === coordinator
    && (account.permissions?.[feature] ?? true));
}

function canManageUsers() {
  return hasPermission("users") && desktop.matches;
}

function setView(next, focus = true) {
  const available = { overview: hasPermission("overview"), users: canManageUsers() };
  view = available[next] ? next : Object.keys(available).find((name) => available[name]) ?? "unavailable";
  for (const name of ["overview", "users", "unavailable"]) {
    byId(name + "-view").hidden = view !== name;
  }
  byId("overview-nav").hidden = !available.overview;
  byId("users-menu").hidden = !available.users;
  for (const item of document.querySelectorAll(".admin-nav [data-view]")) {
    if (item.dataset.view === view) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  if (view === "users") renderUsers();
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
  statusMessage("account-role", "Coordenador");
  setView("overview");
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = loginForm.querySelector('button[type="submit"]');
  if (submit.disabled) return;
  const enteredCpf = cpf.value;
  const enteredPassword = password.value;
  const user = users[enteredCpf] ?? Object.values(demos).find((demo) => demo.cpf === enteredCpf);

  submit.disabled = true;
  try {
    const valid = user && (user.hash
      ? await hashPassword(enteredPassword, user.salt) === user.hash
      : enteredPassword === user.password);
    if (!dialog.open || cpf.value !== enteredCpf || password.value !== enteredPassword) return;
    if (!valid) {
      statusMessage("form-message", "CPF ou senha inválidos.");
      return;
    }
    account = user;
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

byId("request-access").addEventListener("click", () => {
  statusMessage("form-message", "No protótipo, um Coordenador cria o acesso em Usuários / Acessos.");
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
    if (account !== pendingAccount) return;
    persistUser(updated);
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
  resetLookup();
  showAccount();
}

for (const logout of document.querySelectorAll("[data-logout]")) {
  logout.addEventListener("click", signOut);
}

for (const link of document.querySelectorAll("[data-view]")) {
  link.addEventListener("click", () => setView(link.dataset.view));
}

desktop.addEventListener("change", () => {
  if (!desktop.matches) resetLookup();
  if (account && !account.firstAccess) setView(view, view === "users");
});

const lookupForm = byId("lookup-form");
const reInput = byId("registration-re");
const enrollment = byId("enrollment-form");
const newRole = byId("new-role");
const additionalEmail = byId("additional-email");
const result = byId("access-result");
const temporaryPassword = byId("temporary-password");

function updatePermissions() {
  const isCoordinator = newRole.value === coordinator;
  byId("coordinator-permissions").hidden = !isCoordinator;
  statusMessage("permission-summary", isCoordinator
    ? "As permissões do Coordenador vêm ativadas por padrão."
    : "Selecione um perfil para configurar as permissões.");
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
  result.hidden = true;
  temporaryPassword.value = "";
  byId("email-recipients").replaceChildren();
  statusMessage("copy-status", "");
}

function resetLookup() {
  lookupForm.reset();
  clearEnrollment();
  clearResult();
  statusMessage("lookup-status", "RE de exemplo: 127070-2");
}

async function lookup() {
  const militaryRecord = await directoryRecord;
  if (!canManageUsers()) return;
  if (lookupRecord?.re === reInput.value) return;
  clearEnrollment();
  clearResult();

  if (reInput.value !== militaryRecord.re) {
    statusMessage("lookup-status", "RE não localizado. Use 127070-2 para testar a consulta.");
    return;
  }
  if (users[militaryRecord.cpf]) {
    statusMessage("lookup-status", "Este usuário já foi cadastrado.");
    return;
  }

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
  enrollment.hidden = false;
  statusMessage("lookup-status", "Cadastro localizado.");
}

reInput.addEventListener("input", () => {
  const digits = digitsOnly(reInput.value).slice(0, 7);
  reInput.value = digits.length > 6 ? digits.slice(0, 6) + "-" + digits.slice(6) : digits;
  if (digits.length === 7) lookup();
  else {
    clearEnrollment();
    clearResult();
    statusMessage("lookup-status", "RE de exemplo: 127070-2");
  }
});

lookupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  lookup();
});

newRole.addEventListener("change", updatePermissions);

function renderUsers() {
  const tbody = byId("users-list");
  tbody.replaceChildren();
  for (const user of Object.values(users).filter((record) => record.re)) {
    const row = tbody.insertRow();
    for (const value of [user.name, user.re, "Coordenador", user.firstAccess ? "Primeiro acesso pendente" : "Ativo"]) {
      row.insertCell().textContent = value;
    }
  }
  byId("empty-users").hidden = tbody.rows.length > 0;
  byId("users-table").hidden = tbody.rows.length === 0;
}

enrollment.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!canManageUsers() || !lookupRecord || newRole.value !== coordinator) return;
  const enrollingAccount = account;
  const record = lookupRecord;
  const extraEmail = additionalEmail.value.trim();
  if (extraEmail && [record.corporateEmail, record.personalEmail].includes(extraEmail.toLowerCase())) {
    statusMessage("enrollment-status", "O 2º e-mail particular deve ser diferente dos e-mails já cadastrados.");
    additionalEmail.focus();
    return;
  }

  const submit = enrollment.querySelector('button[type="submit"]');
  const permissions = Object.fromEntries(Array.from(enrollment.querySelectorAll("[data-permission]"),
    (input) => [input.dataset.permission, input.checked]));
  submit.disabled = true;
  try {
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(9)), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const temporary = "Prd!" + suffix;
    const user = await withPassword({
      ...record, additionalEmail: extraEmail, role: coordinator, firstAccess: true, permissions,
    }, temporary);
    if (account !== enrollingAccount || !canManageUsers() || lookupRecord !== record || view !== "users") return;
    if (users[user.cpf]) {
      statusMessage("enrollment-status", "Este usuário já foi cadastrado.");
      return;
    }
    persistUser(user);
    clearEnrollment();
    statusMessage("lookup-status", "Cadastro confirmado.");
    temporaryPassword.value = temporary;
    for (const email of [user.corporateEmail, user.personalEmail, user.additionalEmail].filter(Boolean)) {
      const item = document.createElement("li");
      item.textContent = email;
      byId("email-recipients").append(item);
    }
    result.hidden = false;
    renderUsers();
    byId("access-title").focus();
  } catch {
    statusMessage("enrollment-status", "Não foi possível salvar o cadastro neste navegador.");
  } finally {
    submit.disabled = false;
  }
});

byId("copy-password").addEventListener("click", async () => {
  if (!canManageUsers() || !temporaryPassword.value) return;
  try {
    await navigator.clipboard.writeText(temporaryPassword.value);
    statusMessage("copy-status", "Senha copiada.");
  } catch {
    temporaryPassword.select();
    statusMessage("copy-status", "Senha selecionada. Use Ctrl+C para copiar.");
  }
});
