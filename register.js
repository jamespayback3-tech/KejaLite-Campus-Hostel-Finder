
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================
   KEJA LITEHOME — REGISTRATION
========================================= */

const SUPABASE_URL = "https://hnziakrklhqargzcrvuy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const registerForm = document.getElementById("registerForm");
const registerMessage = document.getElementById("registerMessage");
const registerButton = document.getElementById("registerSubmit");

/* =========================================
   HELPERS
========================================= */

function showMessage(message, type = "error") {
  if (!registerMessage) return;

  registerMessage.textContent = message;
  registerMessage.className = `register-message ${type}`;
  registerMessage.style.display = "block";
}

function normalizePhone(phone) {
  let number = String(phone || "").replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = "254" + number.substring(1);
  } else if (number.startsWith("7") || number.startsWith("1")) {
    number = "254" + number;
  }

  return number;
}

function validKenyanPhone(phone) {
  return /^254[17][0-9]{8}$/.test(normalizePhone(phone));
}

/* =========================================
   SHOW / HIDE PASSWORD
========================================= */

document.querySelectorAll(".show-password").forEach(button => {
  button.addEventListener("click", () => {
    const targetId = button.dataset.target;
    const passwordInput = document.getElementById(targetId);

    if (!passwordInput) return;

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    button.textContent = isPassword ? "Hide" : "Show";
  });
});

/* =========================================
   ACCOUNT REGISTRATION
========================================= */

registerForm?.addEventListener("submit", async event => {
  event.preventDefault();

  registerMessage.style.display = "none";

  const fullName = document
    .getElementById("fullName")
    .value.trim();

  const email = document
    .getElementById("email")
    .value.trim()
    .toLowerCase();

  const rawPhone = document
    .getElementById("phone")
    .value.trim();

  const phone = normalizePhone(rawPhone);

  const accountType = document
    .getElementById("accountType")
    .value;

  const password = document
    .getElementById("password")
    .value;

  const confirmPassword = document
    .getElementById("confirmPassword")
    .value;

  /* Validate details */

  if (!fullName || !email || !rawPhone || !accountType) {
    showMessage("Please complete all required fields.");
    return;
  }

  if (!validKenyanPhone(rawPhone)) {
    showMessage(
      "Enter a valid Kenyan mobile number, for example 0712345678 or +254712345678."
    );
    return;
  }

  if (!["tenant", "owner"].includes(accountType)) {
    showMessage("Please select a valid account type.");
    return;
  }

  if (password.length < 8) {
    showMessage("Your password must contain at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("Your passwords do not match.");
    return;
  }

  /* Disable button */

  registerButton.disabled = true;
  registerButton.textContent = "Creating your account...";

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,

      options: {
        data: {
          full_name: fullName,
          phone: phone,
          account_type: accountType
        },

        emailRedirectTo: window.location.origin +
          window.location.pathname.replace(/[^/]*$/, "index.html")
      }
    });

    if (error) throw error;

    if (data.session) {
      showMessage(
        "Your account has been created successfully. Welcome to Keja LiteHome!",
        "success"
      );

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1500);

    } else {
      showMessage(
        "Your account has been created. Please check your email and confirm your account before logging in.",
        "success"
      );
    }

  } catch (error) {
    console.error("Registration error:", error);

    showMessage(
      error.message || "Registration failed. Please try again."
    );

  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Create Account";
  }
});

