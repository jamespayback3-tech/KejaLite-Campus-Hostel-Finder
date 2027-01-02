
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================
   KEJA LITEHOME — SUPABASE CONFIGURATION
========================================= */

const SUPABASE_URL = "https://hnziakrklhqargzcrvuy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

let allProperties = [];
let currentUser = null;
let currentProfile = null;
let deferredInstallPrompt = null;

const PROPERTY_TABLE = "properties";
const PROFILE_TABLE = "profiles";
const STORAGE_BUCKET = "property-images";

const MAX_IMAGES = 15;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const getElement = id => document.getElementById(id);

/* =========================================
   GENERAL HELPERS
========================================= */

function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.className = `message ${type}`;
  element.style.display = "block";
}

function hideMessage(element) {
  if (!element) return;

  element.textContent = "";
  element.style.display = "none";
}

function showToast(message) {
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
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createUniqueFileName() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/* =========================================
   KENYAN PHONE NUMBER HELPERS
========================================= */

function normalizePhone(phone) {
  if (!phone) return "";

  let number = String(phone).replace(/\D/g, "");

  if (number.startsWith("0")) {
    number = "254" + number.substring(1);
  } else if (
    !number.startsWith("254") &&
    (number.startsWith("7") || number.startsWith("1"))
  ) {
    number = "254" + number;
  }

  return number;
}

function isValidKenyanPhone(phone) {
  return /^254[17][0-9]{8}$/.test(normalizePhone(phone));
}

function formatPhoneForDisplay(phone) {
  const normalized = normalizePhone(phone);
  return normalized ? "+" + normalized : "";
}

function createWhatsAppLink(phone, propertyTitle = "property") {
  const normalized = normalizePhone(phone);

  if (!isValidKenyanPhone(phone)) return "";

  const message = encodeURIComponent(
    `Hello, I saw your property "${propertyTitle}" on Keja LiteHome. I am interested and would like to know more about it.`
  );

  return `https://wa.me/${normalized}?text=${message}`;
}

/* =========================================
   OWNER PROFILE
   RETRIEVE PHONE FROM PROFILES TABLE
========================================= */

async function loadOwnerProfile(user = currentUser) {
  if (!user?.id) {
    currentProfile = null;
    return null;
  }

  try {
    const { data, error } = await supabase
      .from(PROFILE_TABLE)
      .select("id, full_name, phone, account_type")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    currentProfile = data || {
      id: user.id,
      full_name: user.user_metadata?.full_name || "",
      phone: user.user_metadata?.phone || "",
      account_type: user.user_metadata?.account_type || ""
    };

    // Use Auth metadata as a fallback if the profile phone is empty.
    if (!currentProfile.phone && user.user_metadata?.phone) {
      currentProfile.phone = user.user_metadata.phone;
    }

    fillRegisteredPhone();

    return currentProfile;

  } catch (error) {
    console.error("Unable to retrieve owner profile:", error);

    // Fallback to the registration metadata.
    currentProfile = {
      id: user.id,
      full_name: user.user_metadata?.full_name || "",
      phone: user.user_metadata?.phone || "",
      account_type: user.user_metadata?.account_type || ""
    };

    fillRegisteredPhone();

    return currentProfile;
  }
}

/* =========================================
   AUTOMATIC PHONE FIELD FILLING
========================================= */

function fillRegisteredPhone() {
  const phoneInput = getElement("propertyPhone");

  if (!phoneInput || !currentUser || !currentProfile) return;

  const registeredPhone = currentProfile.phone || "";

  if (registeredPhone) {
    phoneInput.value = formatPhoneForDisplay(registeredPhone);

    phoneInput.dataset.registeredPhone = "true";

    phoneInput.setAttribute(
      "placeholder",
      "Your registered phone number"
    );

    phoneInput.title =
      "This number was retrieved from your Keja LiteHome profile.";

  } else {
    phoneInput.dataset.registeredPhone = "false";

    phoneInput.setAttribute(
      "placeholder",
      "Enter your contact number"
    );
  }
}

/* =========================================
   MOTIFITI-STYLE CONTACT DESIGN
========================================= */

function installContactStyles() {
  if (getElement("keja-contact-styles")) return;

  const style = document.createElement("style");
  style.id = "keja-contact-styles";

  style.textContent = `
    .keja-owner-contact {
      margin-top: 18px;
      padding-top: 17px;
      border-top: 1px solid #e5ebe7;
    }

    .keja-owner-contact h4 {
      margin: 0 0 12px;
      font-size: 15px;
      font-weight: 700;
      color: #202b25;
    }

    .keja-contact-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }

    .keja-contact-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      min-height: 48px;
      padding: 13px 17px;
      border-radius: 9px;
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: background .2s, border-color .2s, transform .2s;
      box-sizing: border-box;
    }

    .keja-message-owner {
      background: #b8ff63;
      color: #15230d;
      border: 1px solid #b8ff63;
    }

    .keja-message-owner:hover {
      background: #a4ed4c;
      border-color: #a4ed4c;
      transform: translateY(-1px);
    }

    .keja-call-owner {
      background: #ffffff;
      color: #202b25;
      border: 1px solid #dce3de;
    }

    .keja-call-owner:hover {
      background: #f5f8f6;
      border-color: #159447;
    }

    .keja-reveal-owner {
      background: #ffffff;
      color: #08752f;
      border: 1px solid #159447;
    }

    .keja-reveal-owner:hover {
      background: #eaf7ee;
    }

    .keja-revealed-phone {
      margin-top: 12px;
      padding: 14px;
      background: #f3f9f4;
      border: 1px solid #d6eadb;
      border-radius: 9px;
    }

    .keja-revealed-phone[hidden] {
      display: none !important;
    }

    .keja-revealed-phone small {
      display: block;
      color: #68746d;
      margin-bottom: 7px;
      font-size: 12px;
    }

    .keja-revealed-phone a {
      color: #08752f;
      font-size: 19px;
      font-weight: 800;
      text-decoration: none;
      overflow-wrap: anywhere;
    }

    .keja-no-phone {
      color: #68746d;
      font-size: 13px;
      line-height: 1.6;
    }

    @media (max-width: 520px) {
      .keja-contact-actions {
        display: grid;
        grid-template-columns: 1fr;
      }

      .keja-contact-btn {
        width: 100%;
        min-height: 50px;
      }
    }
  `;

  document.head.appendChild(style);
}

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

    if (currentUser) {
      await loadOwnerProfile(currentUser);
    }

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
      profileMessage.textContent = `Signed in as ${currentUser.email}`;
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

    currentProfile = null;
  }
}

async function logoutUser() {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    currentUser = null;
    currentProfile = null;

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
   LOGIN
========================================= */

async function handleLogin(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const email = form.querySelector('[name="email"]')?.value.trim();
  const password = form.querySelector('[name="password"]')?.value;

  const message =
    getElement("loginMessage") ||
    form.querySelector(".message");

  hideMessage(message);

  if (!email || !password) {
    showMessage(message, "Please enter your email and password.");
    return;
  }

  const button = form.querySelector('[type="submit"]');

  if (button) {
    button.disabled = true;
    button.textContent = "Signing in...";
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    currentUser = data.user;

    await loadOwnerProfile(currentUser);

    showMessage(message, "Login successful. Redirecting...", "success");

    setTimeout(() => {
      window.location.href = "index.html";
    }, 1000);

  } catch (error) {
    showMessage(message, error.message || "Login failed. Please try again.");

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Login";
    }
  }
}

/* =========================================
   REGISTRATION FALLBACK
   MAIN REGISTRATION PAGE USES register.js
========================================= */

async function handleRegistration(event) {
  event.preventDefault();

  const form = event.currentTarget;

  const email = form.querySelector('[name="email"]')?.value.trim();
  const password = form.querySelector('[name="password"]')?.value;

  const confirmPassword =
    form.querySelector('[name="confirmPassword"]')?.value ||
    form.querySelector('[name="confirm_password"]')?.value;

  const fullName =
    form.querySelector('[name="fullName"]')?.value.trim() ||
    form.querySelector('[name="name"]')?.value.trim() ||
    "";

  const rawPhone = form.querySelector('[name="phone"]')?.value.trim() || "";

  const accountType =
    form.querySelector('[name="accountType"]')?.value || "";

  const message =
    getElement("registerMessage") ||
    form.querySelector(".message");

  hideMessage(message);

  if (!email || !password || !fullName || !rawPhone || !accountType) {
    showMessage(message, "Please complete all required fields.");
    return;
  }

  if (!isValidKenyanPhone(rawPhone)) {
    showMessage(
      message,
      "Enter a valid Kenyan mobile number, for example 0712345678."
    );
    return;
  }

  if (!["tenant", "owner"].includes(accountType)) {
    showMessage(message, "Please select a valid account type.");
    return;
  }

  if (password.length < 8) {
    showMessage(message, "Your password must contain at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage(message, "Passwords do not match.");
    return;
  }

  const button = form.querySelector('[type="submit"]');

  if (button) {
    button.disabled = true;
    button.textContent = "Creating account...";
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: normalizePhone(rawPhone),
          account_type: accountType
        },
        emailRedirectTo:
          window.location.origin +
          window.location.pathname.replace(/[^/]*$/, "index.html")
      }
    });

    if (error) throw error;

    if (data.session) {
      showMessage(message, "Account created successfully. Redirecting...", "success");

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
    showMessage(message, error.message || "Registration failed.");

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Create Account";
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

    const invalidFile = files.find(file =>
      !ALLOWED_IMAGE_TYPES.includes(file.type) ||
      file.size > MAX_IMAGE_SIZE
    );

    if (invalidFile) {
      const reason = !ALLOWED_IMAGE_TYPES.includes(invalidFile.type)
        ? "Only JPG, PNG, and WEBP images are allowed."
        : "Each image must be 10 MB or smaller.";

      showMessage(propertyMessage, reason);
      photoInput.value = "";
      return;
    }

    files.forEach(file => {
      const image = document.createElement("img");

      image.src = URL.createObjectURL(file);
      image.alt = "Property image preview";
      image.className = "upload-preview-image";

      previewContainer.appendChild(image);
    });
  });
}

/* =========================================
   UPLOAD PROPERTY IMAGES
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

    const extension =
      file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/png"
          ? "png"
          : "webp";

    const fileName =
      `${currentUser.id}/${Date.now()}-${createUniqueFileName()}.${extension}`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(fileName);

    uploadedURLs.push(data.publicUrl);
  }

  return uploadedURLs;
}

/* =========================================
   PUBLISH PROPERTY
   AUTOMATICALLY USES REGISTERED PHONE
========================================= */

async function handlePropertySubmission(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const message = getElement("propertyMessage");

  hideMessage(message);

  if (!currentUser) {
    showMessage(message, "Please login before listing your property.");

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
  const description = formData.get("description")?.toString().trim();

  const photoInput = getElement("propertyPhotos");
  const files = Array.from(photoInput?.files || []);

  if (!title || !category || !location || !description) {
    showMessage(message, "Please complete all required property details.");
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    showMessage(message, "Enter a valid property price.");
    return;
  }

  if (!files.length) {
    showMessage(message, "Please upload at least one property image.");
    return;
  }

  if (files.length > MAX_IMAGES) {
    showMessage(message, `You can upload a maximum of ${MAX_IMAGES} images.`);
    return;
  }

  const invalidFile = files.find(file =>
    !ALLOWED_IMAGE_TYPES.includes(file.type) ||
    file.size > MAX_IMAGE_SIZE
  );

  if (invalidFile) {
    showMessage(
      message,
      "Check your images. Only JPG, PNG and WEBP files up to 10 MB are allowed."
    );
    return;
  }

  const button = form.querySelector('[type="submit"]');

  if (button) {
    button.disabled = true;
    button.textContent = "Publishing property...";
  }

  try {
    // Verify the current authenticated user.
    const {
      data: authData,
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !authData.user?.id) {
      throw new Error("Please sign in again before publishing.");
    }

    const authenticatedUser = authData.user;
    currentUser = authenticatedUser;

    // Retrieve the latest phone number from profiles.
    const profile = await loadOwnerProfile(authenticatedUser);

    const registeredPhone = normalizePhone(
      profile?.phone ||
      authenticatedUser.user_metadata?.phone ||
      ""
    );

    // Allow manual entry only if the profile has no phone.
    const manualPhone =
      formData.get("phone")?.toString().trim() || "";

    const phone = registeredPhone || normalizePhone(manualPhone);

    if (!phone || !isValidKenyanPhone(phone)) {
      showMessage(
        message,
        "Your profile does not have a valid phone number. Please update your registered phone number before publishing."
      );

      getElement("propertyPhone")?.focus();
      return;
    }

    showMessage(message, "Uploading property images. Please wait...", "success");

    // Upload images only after validating the owner's contact number.
    const photoURLs = await uploadPropertyImages(files);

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
      phone,
      photo_urls: photoURLs
    };

    const { error } = await supabase
      .from(PROPERTY_TABLE)
      .insert(propertyData);

    if (error) throw error;

    showMessage(
      message,
      "Your property has been published successfully!",
      "success"
    );

    form.reset();

    const preview = getElement("uploadPreview");

    if (preview) {
      preview.innerHTML = "";
    }

    // Restore the registered phone after resetting the form.
    fillRegisteredPhone();

    await loadProperties();

    showToast("Your property has been published.");

    setTimeout(() => {
      getElement("properties")?.scrollIntoView({
        behavior: "smooth"
      });
    }, 1000);

  } catch (error) {
    console.error("Property upload error:", error);

    showMessage(
      message,
      error.message || "Unable to list your property. Please try again."
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Publish Property";
    }
  }
}

/* =========================================
   PROPERTY OWNER CONTACT SECTION
========================================= */

function createOwnerContactSection(property) {
  const section = document.createElement("section");
  section.className = "keja-owner-contact";

  const heading = document.createElement("h4");
  heading.innerHTML =
    '<i class="fa-solid fa-user"></i> Property Owner Contact';

  section.appendChild(heading);

  const phone = normalizePhone(property.phone);

  if (!phone || !isValidKenyanPhone(property.phone)) {
    const note = document.createElement("p");
    note.className = "keja-no-phone";
    note.textContent =
      "The owner has not added a valid contact number to this listing.";

    section.appendChild(note);
    return section;
  }

  const displayPhone = formatPhoneForDisplay(property.phone);

  const whatsappLink = createWhatsAppLink(
    property.phone,
    property.title
  );

  const actions = document.createElement("div");
  actions.className = "keja-contact-actions";

  const messageButton = document.createElement("a");
  messageButton.className = "keja-contact-btn keja-message-owner";
  messageButton.href = whatsappLink;
  messageButton.target = "_blank";
  messageButton.rel = "noopener noreferrer";
  messageButton.innerHTML =
    '<i class="fa-brands fa-whatsapp"></i> Message the Owner';

  const callButton = document.createElement("a");
  callButton.className = "keja-contact-btn keja-call-owner";
  callButton.href = `tel:+${phone}`;
  callButton.innerHTML =
    '<i class="fa-solid fa-phone"></i> Call Owner';

  const revealButton = document.createElement("button");
  revealButton.type = "button";
  revealButton.className = "keja-contact-btn keja-reveal-owner";
  revealButton.setAttribute("aria-expanded", "false");
  revealButton.innerHTML =
    '<i class="fa-solid fa-eye"></i> Show Phone Number';

  const revealedPhone = document.createElement("div");
  revealedPhone.className = "keja-revealed-phone";
  revealedPhone.hidden = true;

  const label = document.createElement("small");
  label.textContent = "Owner's phone number";

  const phoneLink = document.createElement("a");
  phoneLink.href = `tel:+${phone}`;
  phoneLink.textContent = displayPhone;

  revealedPhone.appendChild(label);
  revealedPhone.appendChild(phoneLink);

  revealButton.addEventListener("click", () => {
    const reveal = revealedPhone.hidden;

    revealedPhone.hidden = !reveal;

    revealButton.setAttribute("aria-expanded", String(reveal));

    revealButton.innerHTML = reveal
      ? '<i class="fa-solid fa-eye-slash"></i> Hide Phone Number'
      : '<i class="fa-solid fa-eye"></i> Show Phone Number';
  });

  actions.appendChild(messageButton);
  actions.appendChild(callButton);
  actions.appendChild(revealButton);

  section.appendChild(actions);
  section.appendChild(revealedPhone);

  return section;
}

/* =========================================
   PROPERTY CARDS
========================================= */

function createPropertyCard(property) {
  const card = document.createElement("article");
  card.className = "property-card";

  const photos = Array.isArray(property.photo_urls)
    ? property.photo_urls
    : [];

  const firstPhoto = photos[0] ||
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85";

  const price = Number(property.price_ksh ?? property.price ?? 0);

  const formattedPrice = Number.isFinite(price)
    ? price.toLocaleString("en-KE")
    : "Not specified";

  const detailsURL =
    `property-details.html?id=${encodeURIComponent(property.id)}`;

  card.innerHTML = `
    <div class="property-image-wrapper">
      <img
        class="property-image"
        src="${escapeHTML(firstPhoto)}"
        alt="${escapeHTML(property.title || "Property")}"
        loading="lazy"
      />

      ${
        photos.length > 1
          ? `<span class="image-count">📷 ${photos.length} photos</span>`
          : ""
      }
    </div>

    <div class="property-card-content">

      <span class="property-category">
        ${escapeHTML(property.property_type || property.category || "Property")}
      </span>

      <h3 class="property-title">
        ${escapeHTML(property.title || "Untitled property")}
      </h3>

      <p class="property-location">
        <i class="fa-solid fa-location-dot"></i>
        ${escapeHTML(property.location || "Location not provided")}
      </p>

      <div class="property-price">
        KSh ${formattedPrice}
        <span>/ month</span>
      </div>

      <p class="property-description-preview">
        ${escapeHTML((property.description || "").slice(0, 110))}
        ${(property.description || "").length > 110 ? "..." : ""}
      </p>

      <div class="property-card-actions">
        <a
          href="${detailsURL}"
          class="view-details-btn"
          aria-label="View full details for ${escapeHTML(property.title || "property")}"
        >
          <i class="fa-solid fa-eye"></i>
          View Details
        </a>
      </div>

    </div>
  `;

  const content = card.querySelector(".property-card-content");

  content.appendChild(createOwnerContactSection(property));

  return card;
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
        allProperties.length ? "none" : "block";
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

  properties.forEach(property => {
    propertyGrid.appendChild(createPropertyCard(property));
  });

  if (resultCount) {
    resultCount.textContent =
      `${properties.length} properties found`;
  }
}

/* =========================================
   SEARCH AND FILTERS
========================================= */

function filterProperties() {
  const searchLocation =
    getElement("searchLocation")?.value.trim().toLowerCase() || "";

  const searchCategory =
    getElement("searchCategory")?.value || "";

  const searchPrice =
    Number(getElement("searchPrice")?.value || 0);

  const filtered = allProperties.filter(property => {
    const propertyLocation =
      String(property.location || "").toLowerCase();

    const locationMatches =
      !searchLocation ||
      propertyLocation.includes(searchLocation);

    const categoryMatches =
      !searchCategory ||
      searchCategory === "All" ||
      (property.property_type || property.category) === searchCategory;

    const propertyPrice =
      Number(property.price_ksh ?? property.price ?? 0);

    const priceMatches =
      !searchPrice || propertyPrice <= searchPrice;

    return locationMatches && categoryMatches && priceMatches;
  });

  displayProperties(filtered);
}

function setupSearch() {
  const searchForm = getElement("searchForm");

  searchForm?.addEventListener("submit", event => {
    event.preventDefault();
    filterProperties();
  });

  getElement("searchLocation")?.addEventListener("input", filterProperties);
  getElement("searchCategory")?.addEventListener("change", filterProperties);
  getElement("searchPrice")?.addEventListener("input", filterProperties);
}

/* =========================================
   CATEGORY BUTTONS
========================================= */

function setupCategoryButtons() {
  document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      const category = button.dataset.category;
      const searchCategory = getElement("searchCategory");

      if (searchCategory) {
        searchCategory.value = category;
      }

      filterProperties();

      getElement("properties")?.scrollIntoView({
        behavior: "smooth"
      });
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

    const expanded = mainNav.classList.contains("active");

    menuToggle.setAttribute("aria-expanded", String(expanded));
  });

  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

/* =========================================
   PWA INSTALLATION
========================================= */

window.addEventListener("beforeinstallprompt", event => {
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
      "Open the browser menu and choose Install Keja LiteHome or Add to Home Screen."
    );
    return;
  }

  deferredInstallPrompt.prompt();

  const result = await deferredInstallPrompt.userChoice;

  showToast(
    result.outcome === "accepted"
      ? "Keja LiteHome installation started."
      : "Installation cancelled."
  );

  deferredInstallPrompt = null;

  if (installBtn) {
    installBtn.style.display = "none";
  }
}

function setupInstallButton() {
  getElement("installBtn")?.addEventListener(
    "click",
    installKejaLiteHome
  );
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
    console.error("Service worker registration failed:", error);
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

  if (currentUser) {
    // Defer profile query to avoid running another Supabase
    // request inside the authentication callback.
    setTimeout(() => {
      loadOwnerProfile(currentUser);
    }, 0);
  }
});

/* =========================================
   INITIALIZE KEJA LITEHOME
========================================= */

async function initializeKejaLiteHome() {
  installContactStyles();

  await checkUserSession();

  setupImagePreview();
  setupSearch();
  setupCategoryButtons();
  setupMobileNavigation();
  setupInstallButton();
  setupFooterYear();

  getElement("propertyForm")?.addEventListener(
    "submit",
    handlePropertySubmission
  );

  getElement("logoutBtn")?.addEventListener(
    "click",
    logoutUser
  );

  const loginForm =
    getElement("loginForm") ||
    document.querySelector('form[data-mode="login"]');

  loginForm?.addEventListener("submit", handleLogin);

  const registerForm =
    getElement("registerForm") ||
    document.querySelector('form[data-mode="register"]');

  registerForm?.addEventListener("submit", handleRegistration);

  // Load listings.
  await loadProperties();

  // Register PWA service worker.
  registerServiceWorker();
}

document.addEventListener(
  "DOMContentLoaded",
  initializeKejaLiteHome
);
