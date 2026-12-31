
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================
   KEJA LITEHOME - SUPABASE CONFIGURATION
========================================= */

const SUPABASE_URL = "https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

/* =========================================
   GLOBAL VARIABLES
========================================= */

let allProperties = [];
let currentUser = null;
let deferredInstallPrompt = null;

const PROPERTY_TABLE = "properties";
const STORAGE_BUCKET = "property-images";

const MAX_IMAGES = 15;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/* =========================================
   DOM HELPERS
========================================= */

const getElement = (id) => document.getElementById(id);

const showMessage = (element, message, type = "error") => {
  if (!element) return;

  element.textContent = message;
  element.className = `message ${type}`;
  element.style.display = "block";
};

const hideMessage = (element) => {
  if (!element) return;

  element.textContent = "";
  element.style.display = "none";
};

const showToast = (message) => {
  const toast = getElement("toast");

  if (!toast) {
    console.log(message);
    return;
  }

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
};

/* =========================================
   AUTHENTICATION
========================================= */

async function checkUserSession() {
  try {
    const {
      data: { session },
      error
    } = await supabase.auth.getSession();

    if (error) throw error;

    currentUser = session?.user || null;

    updateNavigation();
  } catch (error) {
    console.error("Session error:", error);
  }
}

function updateNavigation() {
  const loginNav = getElement("loginNav");
  const logoutBtn = getElement("logoutBtn");
  const profileMessage = getElement("profileMessage");
  const profileAction = getElement("profileAction");

  if (currentUser) {
    if (loginNav) loginNav.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-flex";

    if (profileMessage) {
      profileMessage.textContent =
        `Signed in as ${currentUser.email}`;
    }

    if (profileAction) {
      profileAction.textContent = "Your account is active";
    }
  } else {
    if (loginNav) loginNav.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";

    if (profileMessage) {
      profileMessage.textContent =
        "Sign in to manage your property listings.";
    }

    if (profileAction) {
      profileAction.textContent = "Login or create an account";
    }
  }
}

async function logoutUser() {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    currentUser = null;
    updateNavigation();

    showToast("You have logged out successfully.");

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1000);
  } catch (error) {
    console.error(error);
    showToast(error.message || "Logout failed.");
  }
}

/* =========================================
   LOGIN FORM
========================================= */

async function handleLogin(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const email =
    form.querySelector('[name="email"]')?.value.trim();

  const password =
    form.querySelector('[name="password"]')?.value;

  const message =
    getElement("loginMessage") ||
    form.querySelector(".message");

  hideMessage(message);

  if (!email || !password) {
    showMessage(message, "Please enter your email and password.");
    return;
  }

  const submitButton = form.querySelector('[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Signing in...";
  }

  try {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    currentUser = data.user;

    showMessage(
      message,
      "Login successful. Redirecting...",
      "success"
    );

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1000);
  } catch (error) {
    showMessage(
      message,
      error.message || "Login failed. Please try again."
    );
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Login";
    }
  }
}

/* =========================================
   REGISTRATION FORM
========================================= */

async function handleRegistration(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const email =
    form.querySelector('[name="email"]')?.value.trim();

  const password =
    form.querySelector('[name="password"]')?.value;

  const confirmPassword =
    form.querySelector('[name="confirmPassword"]')?.value ||
    form.querySelector('[name="confirm_password"]')?.value;

  const fullName =
    form.querySelector('[name="fullName"]')?.value.trim() ||
    form.querySelector('[name="name"]')?.value.trim() ||
    "";

  const message =
    getElement("registerMessage") ||
    form.querySelector(".message");

  hideMessage(message);

  if (!email || !password) {
    showMessage(message, "Email and password are required.");
    return;
  }

  if (password.length < 6) {
    showMessage(
      message,
      "Your password must contain at least 6 characters."
    );
    return;
  }

  if (confirmPassword && password !== confirmPassword) {
    showMessage(message, "Passwords do not match.");
    return;
  }

  const submitButton = form.querySelector('[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) throw error;

    if (data.session) {
      showMessage(
        message,
        "Account created successfully. Redirecting...",
        "success"
      );

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1200);
    } else {
      showMessage(
        message,
        "Account created. Please check your email for the confirmation link.",
        "success"
      );
    }
  } catch (error) {
    showMessage(
      message,
      error.message || "Registration failed."
    );
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Create Account";
    }
  }
}

/* =========================================
   PROPERTY IMAGE PREVIEW
========================================= */

function setupImagePreview() {
  const photoInput = getElement("propertyPhotos");
  const previewContainer = getElement("uploadPreview");
  const propertyMessage = getElement("propertyMessage");

  if (!photoInput || !previewContainer) return;

  photoInput.addEventListener("change", () => {
    previewContainer.innerHTML = "";
    hideMessage(propertyMessage);

    const files = Array.from(photoInput.files || []);

    if (files.length > MAX_IMAGES) {
      showMessage(
        propertyMessage,
        `You can upload a maximum of ${MAX_IMAGES} images.`
      );

      photoInput.value = "";
      return;
    }

    const invalidFile = files.find((file) => {
      return (
        !ALLOWED_IMAGE_TYPES.includes(file.type) ||
        file.size > MAX_IMAGE_SIZE
      );
    });

    if (invalidFile) {
      const reason = !ALLOWED_IMAGE_TYPES.includes(invalidFile.type)
        ? "Only JPG, PNG, and WEBP images are allowed."
        : "Each image must be 10 MB or smaller.";

      showMessage(propertyMessage, reason);
      photoInput.value = "";
      previewContainer.innerHTML = "";
      return;
    }

    files.forEach((file) => {
      const imageURL = URL.createObjectURL(file);

      const image = document.createElement("img");
      image.src = imageURL;
      image.alt = "Property image preview";
      image.className = "upload-preview-image";

      previewContainer.appendChild(image);
    });
  });
}


/* =========================================
   UPLOAD PROPERTY IMAGES TO SUPABASE
========================================= */

async function uploadPropertyImages(files) {
  const uploadedURLs = [];

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error("Only JPG, PNG, and WEBP images are allowed.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error("Each image must be 10 MB or smaller.");
    }

    const fileExtension =
      file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/png"
          ? "png"
          : "webp";

    const fileName =
      `${currentUser.id}/${Date.now()}-${crypto.randomUUID()}.${fileExtension}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(fileName);

    uploadedURLs.push(data.publicUrl);
  }

  return uploadedURLs;
}

/* =========================================
   LIST PROPERTY
========================================= */

async function handlePropertySubmission(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const propertyMessage = getElement("propertyMessage");

  hideMessage(propertyMessage);

  if (!currentUser) {
    showMessage(
      propertyMessage,
      "Please login before listing your property."
    );

    setTimeout(() => {
      window.location.href = "login.html";
    }, 1500);

    return;
  }

  const formData = new FormData(form);

  const title = formData.get("title")?.toString().trim();
  const category = formData.get("category")?.toString().trim();
  const price = Number(formData.get("price"));
  const location = formData.get("location")?.toString().trim();

  // Phone/availability are not included in the known properties table schema.
  const description =
    formData.get("description")?.toString().trim();

  const photoInput = getElement("propertyPhotos");
  const files = Array.from(photoInput?.files || []);

  if (!title || !category || !location || !description) {
    showMessage(
      propertyMessage,
      "Please complete all required property details."
    );
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    showMessage(
      propertyMessage,
      "Enter a valid property price."
    );
    return;
  }

  if (files.length === 0) {
    showMessage(
      propertyMessage,
      "Please upload at least one property image."
    );
    return;
  }

  if (files.length > MAX_IMAGES) {
    showMessage(
      propertyMessage,
      `You can upload a maximum of ${MAX_IMAGES} images.`
    );
    return;
  }

  const submitButton = form.querySelector('[type="submit"]');

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Uploading property...";
  }

  try {
    showMessage(
      propertyMessage,
      "Uploading images. Please wait...",
      "success"
    );

    const photoURLs = await uploadPropertyImages(files);

    // Fetch the authenticated Supabase user directly before publishing.
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user?.id) {
      throw new Error("Please sign in again before publishing.");
    }

    const authenticatedUser = authData.user;

    // Convert category to the property_type / bedrooms columns in this table.
    const normalizedCategory = category.toLowerCase();

    const bedrooms =
      normalizedCategory.includes("3") ? 3 :
      normalizedCategory.includes("2") ? 2 :
      normalizedCategory.includes("1") ? 1 : 0;

    const propertyData = {
      owner_id: authenticatedUser.id,
      title,
      property_type: category,
      bedrooms,
      price_ksh: price,
      location,
      description,
      photo_urls: photoURLs
    };

    const { error } = await supabase
      .from(PROPERTY_TABLE)
      .insert(propertyData);

    if (error) throw error;

    showMessage(
      propertyMessage,
      "Property listed successfully!",
      "success"
    );

    form.reset();

    const previewContainer = getElement("uploadPreview");

    if (previewContainer) {
      previewContainer.innerHTML = "";
    }

    await loadProperties();

    showToast("Your property has been published.");

    setTimeout(() => {
      document
        .getElementById("properties")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 1000);
  } catch (error) {
    console.error("Property upload error:", error);

    showMessage(
      propertyMessage,
      error.message ||
        "Unable to list your property. Please try again."
    );
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "List Property";
    }
  }
}

/* =========================================
   DISPLAY PROPERTY CARDS
========================================= */

function createPropertyCard(property) {
  const card = document.createElement("article");

  card.className = "property-card";

  const photos = Array.isArray(property.photo_urls)
    ? property.photo_urls
    : [];

  const firstPhoto =
    photos[0] ||
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=3840&q=100";

  const price = Number(property.price_ksh ?? property.price ?? 0);

  const formattedPrice = price.toLocaleString("en-KE");

  const imageHTML = `
    <div class="property-image-wrapper">
      <img
        class="property-image"
        src="${escapeHTML(firstPhoto)}"
        alt="${escapeHTML(property.title || "Property")}"
        loading="lazy"
      />

      ${photos.length > 1
        ? `<span class="image-count">📷 ${photos.length} photos</span>`
        : ""}
    </div>
  `;

  const whatsappPhone = normalizePhone(property.phone);

  const whatsappMessage = encodeURIComponent(
    `Hello, I am interested in your property: ${property.title}`
  );

  const whatsappLink = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${whatsappMessage}`
    : "#";

  card.innerHTML = `
    ${imageHTML}

    <div class="property-card-content">
      <span class="property-category">
        ${escapeHTML(property.property_type || property.category || "Property")}
      </span>

      <h3 class="property-title">
        ${escapeHTML(property.title || "Untitled property")}
      </h3>

      <p class="property-location">
        📍 ${escapeHTML(property.location || "Location not provided")}
      </p>

      <div class="property-price">
        KSh ${formattedPrice}
        <span>/ month</span>
      </div>

      <p class="property-description">
        ${escapeHTML(property.description || "")}
      </p>

      ${property.available_from
        ? `<p class="property-availability">
             Available from: ${escapeHTML(property.available_from)}
           </p>`
        : ""}

      <div class="property-card-actions">
        <a
          href="${whatsappLink}"
          class="contact-property-btn"
          target="_blank"
          rel="noopener noreferrer"
          ${whatsappPhone ? "" : 'aria-disabled="true"'}
        >
          Contact Owner
        </a>
      </div>
    </div>
  `;

  return card;
}

/* =========================================
   HTML ESCAPING
========================================= */

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* =========================================
   KENYAN PHONE NUMBER NORMALIZATION
========================================= */

function normalizePhone(phone) {
  if (!phone) return "";

  let number = String(phone).replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = "254" + number.substring(1);
  }

  if (number.startsWith("254")) {
    return number;
  }

  if (number.startsWith("7") || number.startsWith("1")) {
    return "254" + number;
  }

  return number;
}


/* =========================================
   LOAD PROPERTIES FROM SUPABASE
========================================= */

async function loadProperties() {
  const propertyGrid = getElement("propertyGrid");
  const resultCount = getElement("resultCount");
  const emptyState = getElement("emptyState");

  if (!propertyGrid) return;

  propertyGrid.innerHTML = `
    <div class="loading-message">
      Loading available houses...
    </div>
  `;

  try {
    const { data, error } = await supabase
      .from(PROPERTY_TABLE)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    allProperties = data || [];

    displayProperties(allProperties);

    if (resultCount) {
      resultCount.textContent =
        `${allProperties.length} properties found`;
    }

    if (emptyState) {
      emptyState.style.display =
        allProperties.length === 0 ? "block" : "none";
    }
  } catch (error) {
    console.error("Loading properties failed:", error);

    propertyGrid.innerHTML = `
      <div class="loading-message">
        Unable to load properties. Please refresh the page.
      </div>
    `;
  }
}

function displayProperties(properties) {
  const propertyGrid = getElement("propertyGrid");
  const resultCount = getElement("resultCount");
  const emptyState = getElement("emptyState");

  if (!propertyGrid) return;

  propertyGrid.innerHTML = "";

  if (!properties || properties.length === 0) {
    if (emptyState) emptyState.style.display = "block";

    if (resultCount) {
      resultCount.textContent = "0 properties found";
    }

    return;
  }

  if (emptyState) emptyState.style.display = "none";

  properties.forEach((property) => {
    const card = createPropertyCard(property);
    propertyGrid.appendChild(card);
  });

  if (resultCount) {
    resultCount.textContent =
      `${properties.length} properties found`;
  }
}

/* =========================================
   PROPERTY SEARCH AND FILTERS
========================================= */

function filterProperties() {
  const searchLocation =
    getElement("searchLocation")?.value.trim().toLowerCase() || "";

  const searchCategory =
    getElement("searchCategory")?.value || "";

  const searchPrice =
    Number(getElement("searchPrice")?.value || 0);

  const filteredProperties = allProperties.filter((property) => {
    const locationMatches =
      !searchLocation ||
      property.location?.toLowerCase().includes(searchLocation);

    const categoryMatches =
      !searchCategory ||
      searchCategory === "All" ||
      (property.property_type || property.category) === searchCategory;

    const priceMatches =
      !searchPrice ||
      Number(property.price_ksh ?? property.price) <= searchPrice;

    return locationMatches && categoryMatches && priceMatches;
  });

  displayProperties(filteredProperties);
}

function setupSearch() {
  const searchForm = getElement("searchForm");

  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      filterProperties();
    });
  }

  const searchLocation = getElement("searchLocation");
  const searchCategory = getElement("searchCategory");
  const searchPrice = getElement("searchPrice");

  searchLocation?.addEventListener("input", filterProperties);
  searchCategory?.addEventListener("change", filterProperties);
  searchPrice?.addEventListener("change", filterProperties);
}

/* =========================================
   CATEGORY BUTTONS
========================================= */

function setupCategoryButtons() {
  const categoryButtons =
    document.querySelectorAll("[data-category]");

  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.category;

      const searchCategory = getElement("searchCategory");

      if (searchCategory) {
        searchCategory.value = category;
      }

      filterProperties();

      document
        .getElementById("properties")
        ?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* =========================================
   MOBILE NAVIGATION
========================================= */

function setupMobileNavigation() {
  const menuToggle = getElement("menuToggle");
  const mainNav = getElement("mainNav");

  if (!menuToggle || !mainNav) return;

  menuToggle.addEventListener("click", () => {
    mainNav.classList.toggle("active");

    const expanded =
      mainNav.classList.contains("active");

    menuToggle.setAttribute(
      "aria-expanded",
      String(expanded)
    );
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* =========================================
   PWA INSTALL BUTTON
========================================= */

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();

  deferredInstallPrompt = event;

  const installBtn = getElement("installBtn");

  if (installBtn) {
    installBtn.style.display = "inline-flex";
  }
});

async function installKejaLiteHome() {
  const installBtn = getElement("installBtn");

  if (!deferredInstallPrompt) {
    showToast(
      "To install, open the browser menu and choose Install Keja LiteHome or Add to Home Screen."
    );

    return;
  }

  deferredInstallPrompt.prompt();

  const choiceResult =
    await deferredInstallPrompt.userChoice;

  if (choiceResult.outcome === "accepted") {
    showToast("Keja LiteHome installation started.");
  } else {
    showToast("Installation cancelled.");
  }

  deferredInstallPrompt = null;

  if (installBtn) {
    installBtn.style.display = "none";
  }
}

function setupInstallButton() {
  const installBtn = getElement("installBtn");

  if (!installBtn) return;

  installBtn.addEventListener("click", installKejaLiteHome);
}

window.addEventListener("appinstalled", () => {
  showToast("Keja LiteHome has been installed!");

  const installBtn = getElement("installBtn");

  if (installBtn) {
    installBtn.style.display = "none";
  }
});


/* =========================================
   SERVICE WORKER
========================================= */

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  try {
    await navigator.serviceWorker.register("./service-worker.js");

    console.log("Keja LiteHome service worker registered.");
  } catch (error) {
    console.error(
      "Service worker registration failed:",
      error
    );
  }
}

/* =========================================
   FOOTER YEAR
========================================= */

function setupFooterYear() {
  const yearElement = getElement("year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
}

/* =========================================
   AUTH STATE CHANGES
========================================= */

supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;

  updateNavigation();
});

/* =========================================
   INITIALIZE KEJA LITEHOME
========================================= */

async function initializeKejaLiteHome() {
  await checkUserSession();

  setupImagePreview();
  setupSearch();
  setupCategoryButtons();
  setupMobileNavigation();
  setupInstallButton();
  setupFooterYear();

  const propertyForm = getElement("propertyForm");

  if (propertyForm) {
    propertyForm.addEventListener(
      "submit",
      handlePropertySubmission
    );
  }

  const logoutBtn = getElement("logoutBtn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", logoutUser);
  }

  const loginForm =
    getElement("loginForm") ||
    document.querySelector('form[data-mode="login"]');

  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }

  const registerForm =
    getElement("registerForm") ||
    document.querySelector('form[data-mode="register"]');

  if (registerForm) {
    registerForm.addEventListener(
      "submit",
      handleRegistration
    );
  }

  await loadProperties();

  registerServiceWorker();
}

document.addEventListener(
  "DOMContentLoaded",
  initializeKejaLiteHome
);
