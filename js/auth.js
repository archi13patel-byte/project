(() => {
  "use strict";

  const isLoginPage = Boolean(document.getElementById("login-form"));
  NovaStore.renderShell(isLoginPage ? "login" : "signup");

  const params = new URLSearchParams(window.location.search);
  const redirectTarget = params.get("redirect");

  if (isLoginPage) {
    const form = document.getElementById("login-form");
    const errorEl = document.getElementById("login-error");
    const emailEl = document.getElementById("login-email");
    const passEl = document.getElementById("login-password");

    document.getElementById("fill-customer-btn").addEventListener("click", () => {
      emailEl.value = "aarav@novamart.in";
      passEl.value = "User@123";
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      const res = NovaStore.login(emailEl.value, passEl.value);
      if (!res.ok) {
        errorEl.textContent = res.error;
        errorEl.hidden = false;
        return;
      }

      NovaStore.showToast(`Welcome back, ${res.user.name}`);
      setTimeout(() => {
        window.location.href = redirectTarget || "index.html";
      }, 350);
    });
  } else {
    const form = document.getElementById("signup-form");
    const errorEl = document.getElementById("signup-error");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      const name = document.getElementById("signup-name").value.trim();
      const email = document.getElementById("signup-email").value.trim();
      const password = document.getElementById("signup-password").value;
      const confirm = document.getElementById("signup-confirm").value;

      if (password !== confirm) {
        errorEl.textContent = "Passwords do not match.";
        errorEl.hidden = false;
        return;
      }

      const res = NovaStore.signup(name, email, password);
      if (!res.ok) {
        errorEl.textContent = res.error;
        errorEl.hidden = false;
        return;
      }

      NovaStore.showToast("Account created!");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 350);
    });
  }
})();
