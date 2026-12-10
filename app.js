const dialog = document.querySelector("#login-dialog");
const openLogin = document.querySelector("#open-login");
const closeLogin = document.querySelector("#close-login");
const form = document.querySelector("#login-form");
const cpf = document.querySelector("#cpf");
const password = document.querySelector("#password");
const passwordToggle = document.querySelector("#toggle-password");
const message = document.querySelector("#form-message");

function setPasswordVisibility(visible) {
  password.type = visible ? "text" : "password";
  passwordToggle.setAttribute("aria-pressed", String(visible));
  passwordToggle.setAttribute("aria-label", visible ? "Ocultar senha" : "Exibir senha");
}

function showMessage(text) {
  message.textContent = text;
}

openLogin.addEventListener("click", () => dialog.showModal());
closeLogin.addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => {
  form.reset();
  cpf.setCustomValidity("");
  setPasswordVisibility(false);
  showMessage("");
  openLogin.focus();
});

cpf.addEventListener("input", () => {
  const caret = cpf.selectionStart;
  const digitsBeforeCaret = cpf.value.slice(0, caret).replace(/[^0-9]/g, "").length;
  const digits = cpf.value.replace(/[^0-9]/g, "").slice(0, 11);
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

cpf.addEventListener("invalid", () => {
  cpf.setCustomValidity("Informe um CPF com 11 dígitos.");
});

passwordToggle.addEventListener("click", () => setPasswordVisibility(password.type === "password"));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  form.reset();
  setPasswordVisibility(false);
  showMessage("Login demonstrativo. Nenhum dado foi enviado.");
});

document.querySelector("#forgot-password").addEventListener("click", () => {
  showMessage("A recuperação de senha estará disponível quando o login for integrado.");
});

document.querySelector("#request-access").addEventListener("click", () => {
  showMessage("A solicitação de acesso estará disponível quando o login for integrado.");
});
