
/* =========================================================
   KEJA LITE.CO.KE
   COMPLETE APPLICATION JAVASCRIPT
   Supabase JS v2
========================================================= */

import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";


/* =========================================================
   1. SUPABASE CONFIGURATION
========================================================= */

const SUPABASE_URL =
    "https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const STORAGE_BUCKET = "property-images";


/* =========================================================
   2. GLOBAL VARIABLES
========================================================= */

let currentUser = null;

let allProperties = [];

let deferredInstallPrompt = null;


/* =========================================================
   3. HELPER FUNCTIONS
========================================================= */

function getElement(id) {
    return document.getElementById(id);
}

function showMessage(elementId, message, success = false) {

    const element = getElement(elementId);

    if (!element) return;

    element.textContent = message;

    element.className = success
        ? "form-message success"
        : "form-message error";
}

function escapeHTML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatPrice(price) {

    return new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        maximumFractionDigits: 0
    }).format(Number(price) || 0);
}

function normalizePhone(phone) {

    let number = String(phone || "")
        .replace(/\D/g, "");

    if (number.startsWith("0")) {
        number = "254" + number.substring(1);
    }

    return number;
}


/* =========================================================
   4. CHECK AUTHENTICATION
========================================================= */

async function checkAuthentication() {

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error) {
        console.error("Authentication error:", error.message);
        return;
    }

    currentUser = user;

    updateNavigation();

    if (currentUser) {
        await loadProfile();
    }

}


/* =========================================================
   5. UPDATE NAVIGATION
========================================================= */

function updateNavigation() {

    const loginLink = getElement("login");

    if (loginLink) {

        if (currentUser) {

            loginLink.textContent = "My Account";
            loginLink.href = "#profile";

        } else {

            loginLink.textContent = "Login";
            loginLink.href = "login.html";

        }

    }

}


/* =========================================================
   6. REGISTER USER
   Works on register.html if registerForm exists.
========================================================= */

const registerForm = getElement("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const username =
            getElement("username")?.value.trim();

        const email =
            getElement("email")?.value.trim();

        const password =
            getElement("password")?.value;

        const confirmPassword =
            getElement("confirmPassword")?.value;

        if (!username || !email || !password) {

            alert("Please complete all required fields.");

            return;
        }

        if (password !== confirmPassword) {

            alert("Passwords do not match.");

            return;
        }

        if (password.length < 6) {

            alert("Password must be at least 6 characters.");

            return;
        }

        const submitButton =
            registerForm.querySelector('[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Creating Account...";
        }

        try {

            const { data, error } =
                await supabase.auth.signUp({

                    email: email,

                    password: password,

                    options: {
                        data: {
                            username: username
                        },

                        emailRedirectTo:
                            window.location.origin +
                            "/login.html"
                    }

                });

            if (error) throw error;

            if (data.user && !data.session) {

                alert(
                    "Registration successful!\n\n" +
                    "Please check your email and confirm " +
                    "your account before logging in."
                );

                window.location.href = "login.html";

            } else {

                alert("Account created successfully!");

                window.location.href = "index.html";

            }

        } catch (error) {

            console.error("Registration error:", error);

            alert(error.message);

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent = "Create Account";

            }

        }

    });

}


/* =========================================================
   7. LOGIN USER
========================================================= */

const loginForm = getElement("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email =
            getElement("email")?.value.trim();

        const password =
            getElement("password")?.value;

        if (!email || !password) {

            alert("Enter your email and password.");

            return;
        }

        const submitButton =
            loginForm.querySelector('[type="submit"]');

        if (submitButton) {

            submitButton.disabled = true;

            submitButton.textContent = "Logging In...";

        }

        try {

            const { error } =
                await supabase.auth.signInWithPassword({

                    email: email,

                    password: password

                });

            if (error) throw error;

            alert("Welcome back to Keja Lite!");

            window.location.href = "index.html";

        } catch (error) {

            console.error("Login error:", error);

            alert(error.message);

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent = "Login";

            }

        }

    });

}


/* =========================================================
   8. LOAD USER PROFILE
========================================================= */

async function loadProfile() {

    if (!currentUser) return;

    try {

        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", currentUser.id)
            .maybeSingle();

        if (error) throw error;

        if (!data) return;

        if (getElement("profileUsernameInput")) {

            getElement("profileUsernameInput").value =
                data.username || "";

        }

        if (getElement("bio")) {

            getElement("bio").value =
                data.bio || "";

        }

        if (getElement("userLocation")) {

            getElement("userLocation").value =
                data.user_location || "";

        }

        if (getElement("whatsappPhone")) {

            getElement("whatsappPhone").value =
                data.whatsapp_phone || "";

        }

    } catch (error) {

        console.error("Profile loading error:", error);

    }

}


/* =========================================================
   9. SAVE USER PROFILE
========================================================= */

const profileForm = getElement("profileForm");

if (profileForm) {

    profileForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!currentUser) {

            showMessage(
                "profileMessage",
                "Please log in to save your profile."
            );

            return;
        }

        const username =
            getElement("profileUsernameInput")
                ?.value.trim();

        const bio =
            getElement("bio")?.value.trim();

        const userLocation =
            getElement("userLocation")?.value.trim();

        const whatsappPhone =
            getElement("whatsappPhone")?.value.trim();

        if (!username) {

            showMessage(
                "profileMessage",
                "Username is required."
            );

            return;
        }

        const submitButton =
            profileForm.querySelector('[type="submit"]');

        if (submitButton) {

            submitButton.disabled = true;

            submitButton.textContent = "Saving Profile...";

        }

        try {

            const { error } = await supabase
                .from("profiles")
                .upsert({

                    id: currentUser.id,

                    username: username,

                    bio: bio,

                    user_location: userLocation,

                    whatsapp_phone: whatsappPhone

                }, {

                    onConflict: "id"

                });

            if (error) throw error;

            showMessage(
                "profileMessage",
                "Profile saved successfully!",
                true
            );

        } catch (error) {

            console.error("Profile save error:", error);

            showMessage(
                "profileMessage",
                error.message
            );

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent = "Save Profile";

            }

        }

    });

}


/* =========================================================
   10. LOGOUT USER
========================================================= */

const logoutButton = getElement("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async function () {

        const confirmLogout =
            confirm("Are you sure you want to logout?");

        if (!confirmLogout) return;

        try {

            const { error } =
                await supabase.auth.signOut();

            if (error) throw error;

            currentUser = null;

            alert("You have logged out successfully.");

            window.location.href = "login.html";

        } catch (error) {

            console.error("Logout error:", error);

            alert(error.message);

        }

    });

}


/* =========================================================
   11. PROPERTY IMAGE UPLOAD
   Supports 12 to 15 images.
========================================================= */

async function uploadPropertyImages(files) {

    if (!currentUser) {

        throw new Error("Please log in first.");

    }

    if (files.length < 12 || files.length > 15) {

        throw new Error(
            "Please select between 12 and 15 property images."
        );

    }

    const uploadedURLs = [];

    for (let i = 0; i < files.length; i++) {

        const file = files[i];

        if (!file.type.startsWith("image/")) {

            throw new Error(
                "Only image files are allowed."
            );

        }

        const extension =
            file.name.split(".").pop().toLowerCase();

        const filePath =
            `${currentUser.id}/${Date.now()}_${i}.${extension}`;

        const { error } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, file, {

                cacheControl: "3600",

                upsert: false

            });

        if (error) throw error;

        const { data } = supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(filePath);

        uploadedURLs.push(data.publicUrl);

    }

    return uploadedURLs;

}


/* =========================================================
   12. PUBLISH PROPERTY
========================================================= */

const propertyForm = getElement("propertyForm");

if (propertyForm) {

    propertyForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!currentUser) {

            alert(
                "Please log in before listing a property."
            );

            window.location.href = "login.html";

            return;
        }

        const title =
            getElement("propertyTitle")?.value.trim();

        const propertyType =
            getElement("propertyType")?.value;

        const bedrooms =
            Number(getElement("bedrooms")?.value);

        const priceKsh =
            Number(getElement("priceKsh")?.value);

        const location =
            getElement("propertyLocation")?.value.trim();

        const description =
            getElement("propertyDescription")?.value.trim();

        /*
          IMPORTANT:
          Add an image input to index.html with:
          id="propertyImages"
          multiple
          accept="image/*"
        */

        const imageInput = getElement("propertyImages");

        const files = imageInput
            ? Array.from(imageInput.files || [])
            : [];

        if (!title || !propertyType || !location || !description) {

            alert("Please complete all property details.");

            return;
        }

        if (priceKsh <= 0 || bedrooms < 0) {

            alert("Please enter valid rent and bedroom details.");

            return;
        }

        if (files.length < 12 || files.length > 15) {

            alert(
                "Please upload at least 12 and at most 15 images."
            );

            return;
        }

        const submitButton =
            propertyForm.querySelector('[type="submit"]');

        if (submitButton) {

            submitButton.disabled = true;

            submitButton.textContent =
                "Uploading Images & Publishing...";

        }

        try {

            showMessage(
                "propertyMessage",
                "Uploading property images..."
            );

            const photoURLs =
                await uploadPropertyImages(files);

            showMessage(
                "propertyMessage",
                "Publishing your property..."
            );

            const { error } = await supabase
                .from("properties")
                .insert({

                    owner_id: currentUser.id,

                    title: title,

                    property_type: propertyType,

                    bedrooms: bedrooms,

                    price_ksh: priceKsh,

                    location: location,

                    description: description,

                    photo_urls: photoURLs

                });

            if (error) throw error;

            showMessage(
                "propertyMessage",
                "Property published successfully!",
                true
            );

            propertyForm.reset();

            await loadProperties();

        } catch (error) {

            console.error("Property publishing error:", error);

            showMessage(
                "propertyMessage",
                error.message
            );

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent = "Publish Property";

            }

        }

    });

}


/* =========================================================
   13. LOAD PROPERTIES FROM SUPABASE
========================================================= */

async function loadProperties() {

    const propertyListings =
        getElement("propertyListings");

    if (!propertyListings) return;

    propertyListings.innerHTML =
        "<p>Loading properties...</p>";

    try {

        const { data, error } = await supabase
            .from("properties")
            .select(`
                *,
                owner:profiles (
                    username,
                    whatsapp_phone
                )
            `)
            .order("created_at", {

                ascending: false

            });

        if (error) throw error;

        allProperties = data || [];

        displayProperties(allProperties);

    } catch (error) {

        console.error("Property loading error:", error);

        propertyListings.innerHTML =
            "<p>Unable to load properties. Please try again.</p>";

    }

}


/* =========================================================
   14. DISPLAY PROPERTY CARDS
========================================================= */

function displayProperties(properties) {

    const propertyListings =
        getElement("propertyListings");

    if (!propertyListings) return;

    if (!properties || properties.length === 0) {

        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>No houses available</h3>
                <p>Check back later for new listings.</p>
            </div>
        `;

        return;
    }

    propertyListings.innerHTML =
        properties.map(property => {

            const photos =
                Array.isArray(property.photo_urls)
                    ? property.photo_urls
                    : [];

            const firstPhoto =
                photos.length > 0
                    ? photos[0]
                    : "";

            const ownerName =
                property.owner?.username || "Property Owner";

            const phone =
                normalizePhone(
                    property.owner?.whatsapp_phone
                );

            const whatsappURL =
                phone
                    ? `https://wa.me/${phone}?text=${encodeURIComponent(
                        "Hello, I am interested in your property: " +
                        property.title
                    )}`
                    : "";

            return `

                <article class="property-card">

                    <div class="property-image">

                        ${
                            firstPhoto
                                ? `
                                    <img
                                        src="${escapeHTML(firstPhoto)}"
                                        alt="${escapeHTML(property.title)}"
                                        loading="lazy">
                                  `
                                : `
                                    <div class="no-image">
                                        🏠 No Image
                                    </div>
                                  `
                        }

                        <span class="property-type-badge">
                            ${escapeHTML(property.property_type)}
                        </span>

                    </div>

                    <div class="property-details">

                        <h3>
                            ${escapeHTML(property.title)}
                        </h3>

                        <p class="property-location">
                            📍 ${escapeHTML(property.location)}
                        </p>

                        <p class="property-price">
                            ${formatPrice(property.price_ksh)}
                            <small>/ month</small>
                        </p>

                        <p class="property-bedrooms">
                            🛏 ${escapeHTML(property.bedrooms)}
                            Bedrooms
                        </p>

                        <p class="property-description">
                            ${escapeHTML(property.description)}
                        </p>

                        <p class="property-owner">
                            Listed by:
                            ${escapeHTML(ownerName)}
                        </p>

                        ${
                            whatsappURL
                                ? `
                                    <a
                                        class="whatsapp-btn"
                                        href="${escapeHTML(whatsappURL)}"
                                        target="_blank"
                                        rel="noopener noreferrer">

                                        Contact on WhatsApp

                                    </a>
                                  `
                                : `
                                    <p>
                                        Contact details unavailable.
                                    </p>
                                  `
                        }

                    </div>

                </article>

            `;

        }).join("");

}


/* =========================================================
   15. SEARCH PROPERTIES
========================================================= */

const searchButton = getElement("searchButton");

if (searchButton) {

    searchButton.addEventListener("click", function () {

        const location =
            getElement("searchLocation")
                ?.value.trim().toLowerCase();

        const propertyType =
            getElement("searchPropertyType")
                ?.value;

        const filteredProperties =
            allProperties.filter(property => {

                const matchesLocation =
                    !location ||
                    String(property.location || "")
                        .toLowerCase()
                        .includes(location);

                const matchesType =
                    !propertyType ||
                    property.property_type === propertyType;

                return matchesLocation && matchesType;

            });

        displayProperties(filteredProperties);

    });

}


/* =========================================================
   16. PROPERTY CATEGORY FILTER
========================================================= */

document.querySelectorAll(".category-card")
    .forEach(card => {

        card.addEventListener("click", function () {

            const selectedType =
                card.dataset.type;

            const filteredProperties =
                allProperties.filter(property => {

                    return property.property_type === selectedType;

                });

            displayProperties(filteredProperties);

            const propertiesSection =
                getElement("properties");

            if (propertiesSection) {

                propertiesSection.scrollIntoView({

                    behavior: "smooth"

                });

            }

        });

    });


/* =========================================================
   17. NOTIFICATIONS
========================================================= */

const notificationButton =
    getElement("notificationButton");

if (notificationButton) {

    notificationButton.addEventListener("click", function () {

        alert(
            "Keja Lite Notifications\n\n" +
            "You will receive updates about your account " +
            "and property listings here."
        );

    });

}


/* =========================================================
   18. PWA INSTALL BUTTON
========================================================= */

const installAppButton =
    getElement("installAppButton");

const installBannerButton =
    getElement("installBannerButton");

const installButtons = [
    installAppButton,
    installBannerButton
].filter(Boolean);

function updateInstallButtons(text, disabled = false) {

    installButtons.forEach(button => {

        button.textContent = text;

        button.disabled = disabled;

    });

}

window.addEventListener(
    "beforeinstallprompt",
    function (event) {

        event.preventDefault();

        deferredInstallPrompt = event;

        updateInstallButtons("⬇ Install App");

    }
);

async function installKejaLite() {

    if (!deferredInstallPrompt) {

        alert(
            "Keja Lite installation is not available yet.\n\n" +
            "On your browser, open the menu and choose " +
            "'Install App' or 'Add to Home Screen'."
        );

        return;
    }

    deferredInstallPrompt.prompt();

    const choice =
        await deferredInstallPrompt.userChoice;

    if (choice.outcome === "accepted") {

        updateInstallButtons("✓ Installing...");

    }

    deferredInstallPrompt = null;

}

installButtons.forEach(button => {

    button.addEventListener(
        "click",
        installKejaLite
    );

});

window.addEventListener("appinstalled", function () {

    updateInstallButtons("✓ App Installed", true);

});


/* =========================================================
   19. MOBILE NAVIGATION
========================================================= */

const menuToggle =
    getElement("menuToggle");

const navLinks =
    getElement("navLinks");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", function () {

        navLinks.classList.toggle("active");

    });

    navLinks.querySelectorAll("a")
        .forEach(link => {

            link.addEventListener("click", function () {

                navLinks.classList.remove("active");

            });

        });

}


/* =========================================================
   20. SERVICE WORKER
========================================================= */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", function () {

        navigator.serviceWorker
            .register("service-worker.js")
            .then(function (registration) {

                console.log(
                    "Keja Lite Service Worker registered:",
                    registration.scope
                );

            })
            .catch(function (error) {

                console.error(
                    "Service Worker registration failed:",
                    error
                );

            });

    });

}


/* =========================================================
   21. AUTHENTICATION STATE LISTENER
========================================================= */

supabase.auth.onAuthStateChange(
    async function (event, session) {

        currentUser = session?.user || null;

        updateNavigation();

        if (event === "SIGNED_IN") {

            await loadProfile();

        }

    }
);


/* =========================================================
   22. INITIALIZE KEJA LITE
========================================================= */

async function initializeKejaLite() {

    await checkAuthentication();

    await loadProperties();

    console.log(
        "Keja Lite application initialized successfully."
    );

}

initializeKejaLite();
