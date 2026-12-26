
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =========================================
   KEJA LITE - SUPABASE CONFIGURATION
========================================= */

const SUPABASE_URL =
    "https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

/* =========================================
   GLOBAL ELEMENTS
========================================= */

const propertyListings =
    document.getElementById("propertyListings");

const searchLocation =
    document.getElementById("searchLocation");

const searchPropertyType =
    document.getElementById("searchPropertyType");

const searchButton =
    document.getElementById("searchButton");

const loginForm =
    document.getElementById("loginForm");

const propertyForm =
    document.getElementById("propertyForm");

const profileForm =
    document.getElementById("profileForm");

const logoutButton =
    document.getElementById("logoutButton");

const message =
    document.getElementById("message");

/* =========================================
   HELPER FUNCTIONS
========================================= */

function showMessage(element, text, success = false) {
    if (!element) return;

    element.textContent = text;

    element.style.color = success
        ? "#15803d"
        : "#dc2626";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

function formatPrice(price) {
    return Number(price || 0).toLocaleString("en-KE", {
        maximumFractionDigits: 2
    });
}

function getSafeImage(url) {
    if (!url) return "";

    try {
        const parsed = new URL(url);

        if (parsed.protocol === "https:" ||
            parsed.protocol === "http:") {
            return parsed.href;
        }
    } catch {
        return "";
    }

    return "";
}

function getWhatsAppLink(phone) {
    if (!phone) return null;

    let cleaned = String(phone).replace(/\D/g, "");

    // Kenyan local number: 07XXXXXXXX or 01XXXXXXXX
    if (cleaned.startsWith("0") && cleaned.length === 10) {
        cleaned = "254" + cleaned.substring(1);
    }

    // Kenyan number with country code
    if (cleaned.startsWith("254") &&
        cleaned.length === 12) {
        return "https://wa.me/" + cleaned;
    }

    return null;
}

/* =========================================
   AUTHENTICATION
========================================= */

async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
        console.error("Authentication error:", error.message);
        return null;
    }

    return data.user;
}

/* =========================================
   LOGIN
========================================= */

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const loginButton =
            document.getElementById("loginButton");

        loginButton.disabled = true;
        loginButton.textContent = "Logging in...";

        showMessage(message, "");

        const { data, error } =
            await supabase.auth.signInWithPassword({
                email,
                password
            });

        loginButton.disabled = false;
        loginButton.textContent = "Login";

        if (error) {
            showMessage(message, error.message);
            return;
        }

        showMessage(
            message,
            "Login successful! Welcome to Keja Lite.",
            true
        );

        await loadProfile(data.user);
        await loadProperties();

        window.location.hash = "properties";
    });
}

/* =========================================
   REGISTRATION
========================================= */

/*
   This handles register.html when its form uses:
   registerForm, username, email, password,
   confirmPassword, registerButton, message.

   Remove any duplicate inline Supabase signup
   handler from register.html if using this handler.
*/

const registerForm =
    document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const username =
            document.getElementById("username").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const registerButton =
            document.getElementById("registerButton");

        const registerMessage =
            document.getElementById("message");

        if (password !== confirmPassword) {
            showMessage(
                registerMessage,
                "Passwords do not match."
            );
            return;
        }

        if (password.length < 6) {
            showMessage(
                registerMessage,
                "Password must contain at least 6 characters."
            );
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Creating account...";

        const redirectURL =
            new URL("index.html", window.location.href).href;

        const { data, error } =
            await supabase.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: redirectURL,
                    data: {
                        username: username
                    }
                }
            });

        registerButton.disabled = false;
        registerButton.textContent = "Create Account";

        if (error) {
            showMessage(registerMessage, error.message);
            return;
        }

        if (data.user) {
            showMessage(
                registerMessage,
                "Account created! Check your email to verify your account.",
                true
            );
        }
    });
}

/* =========================================
   LOAD USER PROFILE
========================================= */

async function loadProfile(user = null) {
    if (!profileForm) return;

    if (!user) {
        user = await getCurrentUser();
    }

    if (!user) return;

    const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Profile loading error:", error.message);
        return;
    }

    if (!data) return;

    const usernameInput =
        document.getElementById("profileUsernameInput");

    const bioInput =
        document.getElementById("bio");

    const locationInput =
        document.getElementById("userLocation");

    const phoneInput =
        document.getElementById("whatsappPhone");

    if (usernameInput) usernameInput.value = data.username || "";
    if (bioInput) bioInput.value = data.bio || "";

    if (locationInput) {
        locationInput.value = data.user_location || "";
    }

    if (phoneInput) {
        phoneInput.value = data.whatsapp_phone || "";
    }
}

/* =========================================
   SAVE PROFILE
========================================= */

if (profileForm) {
    profileForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const user = await getCurrentUser();

        if (!user) {
            alert("Please login before updating your profile.");
            return;
        }

        const username =
            document.getElementById("profileUsernameInput")
                .value.trim();

        const bio =
            document.getElementById("bio").value.trim();

        const userLocation =
            document.getElementById("userLocation")
                .value.trim();

        const whatsappPhone =
            document.getElementById("whatsappPhone")
                .value.trim();

        const { error } = await supabase
            .from("profiles")
            .upsert({
                id: user.id,
                username: username,
                bio: bio,
                user_location: userLocation,
                whatsapp_phone: whatsappPhone
            });

        if (error) {
            alert("Profile update failed: " + error.message);
            return;
        }

        alert("Your profile has been updated successfully!");
    });
}

/* =========================================
   LOAD PROPERTY LISTINGS
========================================= */

async function loadProperties() {
    if (!propertyListings) return;

    propertyListings.innerHTML = `
        <div class="loading-message">
            <div class="loader"></div>
            <p>Loading available houses...</p>
        </div>
    `;

    let query = supabase
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });

    const location =
        searchLocation?.value.trim();

    const propertyType =
        searchPropertyType?.value;

    if (location) {
        query = query.ilike("location", `%${location}%`);
    }

    if (propertyType) {
        query = query.eq("property_type", propertyType);
    }

    const { data: properties, error } = await query;

    if (error) {
        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load houses</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        console.error("Property loading error:", error.message);
        return;
    }

    if (!properties || properties.length === 0) {
        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>No houses found</h3>
                <p>Try searching another location or property type.</p>
            </div>
        `;

        return;
    }

    // Load owner contact details
    const ownerIds = [
        ...new Set(properties.map(property => property.owner_id))
    ];

    const { data: owners, error: ownersError } =
        await supabase
            .from("profiles")
            .select("id, username, whatsapp_phone")
            .in("id", ownerIds);

    if (ownersError) {
        console.warn(
            "Owner contact information unavailable:",
            ownersError.message
        );
    }

    const ownerMap = new Map(
        (owners || []).map(owner => [owner.id, owner])
    );

    propertyListings.innerHTML = properties
        .map(property => {
            const owner = ownerMap.get(property.owner_id);

            const title = escapeHTML(property.title);
            const location = escapeHTML(property.location);
            const type = escapeHTML(property.property_type);
            const description = escapeHTML(property.description);

            const bedrooms = Number(property.bedrooms || 0);

            const photos = Array.isArray(property.photo_urls)
                ? property.photo_urls
                : [];

            const image = getSafeImage(photos[0]);

            const imageHTML = image
                ? `<img class="property-image"
                        src="${escapeHTML(image)}"
                        alt="${title}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80';">`
                : `<img class="property-image"
                        src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80"
                        alt="${title}"
                        loading="lazy">`;

            const whatsappLink =
                getWhatsAppLink(owner?.whatsapp_phone);

            const contactHTML = whatsappLink
                ? `<a class="contact-btn"
                       href="${escapeHTML(whatsappLink)}"
                       target="_blank"
                       rel="noopener noreferrer">
                       WhatsApp Owner
                   </a>`
                : `<button class="contact-btn"
                           type="button"
                           disabled
                           title="Owner contact is unavailable">
                       Contact Unavailable
                   </button>`;

            return `
                <article class="property-card">

                    <div class="property-image-container">

                        ${imageHTML}

                        <span class="property-badge">
                            ${type}
                        </span>

                    </div>

                    <div class="property-card-content">

                        <div class="property-price">
                            KSh ${formatPrice(property.price_ksh)}
                            <span>/ month</span>
                        </div>

                        <h3 class="property-title">
                            ${title}
                        </h3>

                        <p class="property-location">
                            📍 ${location}
                        </p>

                        <p class="property-description">
                            ${description}
                        </p>

                        <div class="property-details">

                            <span>
                                🛏️ ${bedrooms} Bedroom(s)
                            </span>

                            <span>
                                🏠 ${type}
                            </span>

                        </div>

                        <div class="property-actions">

                            ${contactHTML}

                            <button
                                class="details-btn"
                                type="button"
                                data-property-id="${escapeHTML(property.id)}">
                                Details
                            </button>

                        </div>

                    </div>

                </article>
            `;
        })
        .join("");
}

/* =========================================
   PROPERTY SEARCH
========================================= */

if (searchButton) {
    searchButton.addEventListener("click", function () {
        loadProperties();
    });
}

if (searchLocation) {
    searchLocation.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault();
            loadProperties();
        }
    });
}

if (searchPropertyType) {
    searchPropertyType.addEventListener("change", function () {
        loadProperties();
    });
}

/* =========================================
   CATEGORY FILTER BUTTONS
========================================= */

document.querySelectorAll(".category-card").forEach(card => {
    card.addEventListener("click", function () {
        const type = card.dataset.type;

        if (searchPropertyType) {
            searchPropertyType.value = type;
        }

        loadProperties();

        document.getElementById("properties")
            ?.scrollIntoView({ behavior: "smooth" });
    });
});

/* =========================================
   PROPERTY DETAILS
========================================= */

if (propertyListings) {
    propertyListings.addEventListener("click", async function (event) {
        const button = event.target.closest(".details-btn");

        if (!button) return;

        const propertyId = button.dataset.propertyId;

        const { data, error } = await supabase
            .from("properties")
            .select("*")
            .eq("id", propertyId)
            .maybeSingle();

        if (error || !data) {
            alert("Unable to load property details.");
            return;
        }

        alert(
            "PROPERTY DETAILS\n\n" +
            "Title: " + data.title + "\n" +
            "Type: " + data.property_type + "\n" +
            "Bedrooms: " + data.bedrooms + "\n" +
            "Price: KSh " + formatPrice(data.price_ksh) + "\n" +
            "Location: " + data.location + "\n\n" +
            "Description:\n" + data.description
        );
    });
}

/* =========================================
   POST PROPERTY
========================================= */

if (propertyForm) {
    propertyForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const user = await getCurrentUser();

        if (!user) {
            alert("Please login before publishing a property.");
            document.getElementById("login")
                ?.scrollIntoView({ behavior: "smooth" });
            return;
        }

        const title =
            document.getElementById("propertyTitle")
                .value.trim();

        const propertyType =
            document.getElementById("propertyType").value;

        const bedrooms =
            Number(document.getElementById("bedrooms").value);

        const priceKsh =
            Number(document.getElementById("priceKsh").value);

        const location =
            document.getElementById("propertyLocation")
                .value.trim();

        const description =
            document.getElementById("propertyDescription")
                .value.trim();

        const wordCount = description
            .split(/\s+/)
            .filter(Boolean)
            .length;

        if (wordCount > 50) {
            alert("The description must not exceed 50 words.");
            return;
        }

        if (priceKsh < 0 || bedrooms < 0) {
            alert("Price and bedrooms cannot be negative.");
            return;
        }

        const propertyData = {
            owner_id: user.id,
            title: title,
            property_type: propertyType,
            bedrooms: bedrooms,
            price_ksh: priceKsh,
            location: location,
            description: description,
            photo_urls: []
        };

        const { error } = await supabase
            .from("properties")
            .insert(propertyData);

        if (error) {
            alert("Property publishing failed: " + error.message);
            console.error(error);
            return;
        }

        alert("Your property has been published successfully!");

        propertyForm.reset();

        await loadProperties();

        document.getElementById("properties")
            ?.scrollIntoView({ behavior: "smooth" });
    });
}

/* =========================================
   LOGOUT
========================================= */

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const { error } = await supabase.auth.signOut();

        if (error) {
            alert("Logout failed: " + error.message);
            return;
        }

        alert("You have been logged out.");

        window.location.reload();
    });
}

/* =========================================
   MOBILE NAVIGATION
========================================= */

const menuToggle =
    document.getElementById("menuToggle");

const navLinks =
    document.querySelector(".nav-links");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function () {
        navLinks.classList.toggle("mobile-open");
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", function () {
            navLinks.classList.remove("mobile-open");
        });
    });
}

/* =========================================
   INITIALIZE KEJA LITE
========================================= */

async function initializeKejaLite() {
    await loadProperties();

    const user = await getCurrentUser();

    if (user) {
        await loadProfile(user);
    }
}

initializeKejaLite();

/* =========================================
   AUTH STATE CHANGES
========================================= */

supabase.auth.onAuthStateChange(async function (event, session) {
    if (event === "SIGNED_IN" && session?.user) {
        await loadProperties();
        await loadProfile(session.user);
    }

    if (event === "SIGNED_OUT") {
        await loadProperties();
    }
});
