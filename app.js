
/* =========================================================
   KEJA LITE.CO.KE
   COMPLETE SUPABASE APPLICATION JAVASCRIPT
   ========================================================= */

/* =========================================================
   1. SUPABASE CONNECTION
========================================================= */

import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL =
"https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
"sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const WEBSITE_URL =
"https://jamespayback3-tech.github.io/KejaLite-Campus-Hostel-Finder/";


/* =========================================================
   2. HELPER FUNCTIONS
========================================================= */

function getElement(id) {
    return document.getElementById(id);
}

function showMessage(element, message, success = false) {
    if (!element) return;

    element.textContent = message;

    element.style.color = success
        ? "#15803d"
        : "#dc2626";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function formatPrice(price) {
    return Number(price || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}

function countWords(text) {
    const trimmed = text.trim();

    if (!trimmed) return 0;

    return trimmed.split(/\s+/).length;
}

function normalizePhone(phone) {
    let number = String(phone || "").replace(/\D/g, "");

    if (number.startsWith("0")) {
        number = "254" + number.substring(1);
    }

    return number;
}

async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
        return null;
    }

    return data.user;
}


/* =========================================================
   3. REGISTRATION
   Works with register.html
========================================================= */

const registerForm = getElement("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        const username = getElement("username")?.value.trim();
        const email = getElement("email")?.value.trim();
        const password = getElement("password")?.value;
        const confirmPassword =
            getElement("confirmPassword")?.value;

        const registerButton = getElement("registerButton");
        const message = getElement("message");

        if (!username || !email || !password || !confirmPassword) {
            showMessage(message, "Please fill in all fields.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage(message, "Passwords do not match.");
            return;
        }

        if (password.length < 6) {
            showMessage(
                message,
                "Your password must contain at least 6 characters."
            );
            return;
        }

        if (registerButton) {
            registerButton.disabled = true;
            registerButton.textContent = "Creating account...";
        }

        try {

            const { data, error } = await supabase.auth.signUp({
                email,
                password,

                options: {
                    emailRedirectTo: WEBSITE_URL,

                    data: {
                        username: username
                    }
                }
            });

            if (error) {
                throw error;
            }

            if (data.user) {

                // If a session exists, save the username immediately.
                if (data.session) {

                    const { error: profileError } =
                        await supabase
                            .from("profiles")
                            .upsert({
                                id: data.user.id,
                                username: username
                            });

                    if (profileError) {
                        console.error(profileError);
                    }

                    showMessage(
                        message,
                        "Account created successfully! Welcome to Keja Lite.",
                        true
                    );

                    setTimeout(() => {
                        window.location.href = WEBSITE_URL;
                    }, 1500);

                } else {

                    showMessage(
                        message,
                        "Account created! Please check your email and confirm your account before logging in.",
                        true
                    );

                }

            }

        } catch (error) {

            showMessage(message, error.message);

        } finally {

            if (registerButton) {
                registerButton.disabled = false;
                registerButton.textContent = "Create Account";
            }

        }

    });

}


/* =========================================================
   4. LOGIN
   Works with login.html and index.html
========================================================= */

const loginForm = getElement("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        const email = getElement("email")?.value.trim();
        const password = getElement("password")?.value;

        const loginButton = getElement("loginButton");
        const message = getElement("message");

        if (!email || !password) {
            showMessage(message, "Enter your email and password.");
            return;
        }

        if (loginButton) {
            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";
        }

        try {

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) {
                throw error;
            }

            showMessage(
                message,
                "Login successful! Welcome to Keja Lite.",
                true
            );

            setTimeout(() => {
                window.location.href = WEBSITE_URL;
            }, 1000);

        } catch (error) {

            showMessage(message, error.message);

            if (loginButton) {
                loginButton.disabled = false;
                loginButton.textContent = "Login";
            }

        }

    });

}


/* =========================================================
   5. MOBILE NAVIGATION
========================================================= */

const menuToggle = getElement("menuToggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {
        navLinks.classList.toggle("mobile-open");
    });

    navLinks.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {
            navLinks.classList.remove("mobile-open");
        });

    });

}


/* =========================================================
   6. PROPERTY LISTINGS
========================================================= */

const propertyListings = getElement("propertyListings");

let allProperties = [];

async function loadProperties() {

    if (!propertyListings) return;

    propertyListings.innerHTML = `
        <div class="loading-message">
            <div class="loader"></div>
            <p>Loading available houses...</p>
        </div>
    `;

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

        if (error) {
            throw error;
        }

        allProperties = data || [];

        renderProperties(allProperties);

    } catch (error) {

        console.error("Property loading error:", error);

        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load houses</h3>
                <p>
                    ${escapeHTML(error.message)}
                </p>
                <p>
                    Please check your Supabase connection
                    and property table permissions.
                </p>
            </div>
        `;

    }

}


/* =========================================================
   7. DISPLAY PROPERTY CARDS
========================================================= */

function renderProperties(properties) {

    if (!propertyListings) return;

    if (!properties || properties.length === 0) {

        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>No houses available yet</h3>
                <p>
                    Be the first property owner to list a house
                    on Keja Lite.
                </p>
            </div>
        `;

        return;
    }

    propertyListings.innerHTML = properties.map(property => {

        const photos = Array.isArray(property.photo_urls)
            ? property.photo_urls
            : [];

        const image = photos.length > 0
            ? photos[0]
            : "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=85";

        const owner = property.owner || {};

        const phone = normalizePhone(owner.whatsapp_phone);

        const currentUserId =
            supabase.auth.getSession().then(result => result.data.session?.user.id);

        const title = escapeHTML(property.title);
        const location = escapeHTML(property.location);
        const description = escapeHTML(property.description);
        const type = escapeHTML(property.property_type);
        const username = escapeHTML(owner.username || "Property Owner");

        const price = formatPrice(property.price_ksh);

        const whatsappLink = phone
            ? `https://wa.me/${phone}?text=${encodeURIComponent(
                "Hello, I am interested in your property: " +
                property.title +
                " in " +
                property.location
            )}`
            : null;

        return `
            <article class="property-card">

                <div class="property-image-container">

                    <img
                        class="property-image"
                        src="${escapeHTML(image)}"
                        alt="${title}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=85';">

                    <span class="property-badge">
                        ${type}
                    </span>

                </div>

                <div class="property-card-content">

                    <div class="property-price">
                        KSh ${price}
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
                            🛏 ${Number(property.bedrooms || 0)}
                            Bedroom(s)
                        </span>

                        <span>
                            👤 ${username}
                        </span>

                    </div>

                    <div class="property-actions">

                        ${
                            whatsappLink
                            ? `
                                <a
                                    class="contact-btn"
                                    href="${whatsappLink}"
                                    target="_blank"
                                    rel="noopener noreferrer">
                                    Contact Owner
                                </a>
                            `
                            : `
                                <button
                                    class="contact-btn"
                                    type="button"
                                    disabled>
                                    Contact unavailable
                                </button>
                            `
                        }

                        <button
                            class="details-btn"
                            type="button"
                            data-property-id="${escapeHTML(property.id)}">
                            View Details
                        </button>

                    </div>

                </div>

            </article>
        `;

    }).join("");

}


/* =========================================================
   8. SEARCH PROPERTIES
========================================================= */

const searchButton = getElement("searchButton");
const searchLocation = getElement("searchLocation");
const searchPropertyType = getElement("searchPropertyType");

function searchProperties() {

    const locationQuery =
        searchLocation?.value.trim().toLowerCase() || "";

    const typeQuery =
        searchPropertyType?.value || "";

    const filteredProperties = allProperties.filter(property => {

        const locationMatch =
            String(property.location || "")
                .toLowerCase()
                .includes(locationQuery);

        const typeMatch =
            !typeQuery ||
            property.property_type === typeQuery;

        return locationMatch && typeMatch;

    });

    renderProperties(filteredProperties);

}

if (searchButton) {

    searchButton.addEventListener("click", searchProperties);

}

if (searchLocation) {

    searchLocation.addEventListener("keydown", event => {

        if (event.key === "Enter") {
            event.preventDefault();
            searchProperties();
        }

    });

}

if (searchPropertyType) {

    searchPropertyType.addEventListener("change", searchProperties);

}


/* =========================================================
   9. CATEGORY FILTER BUTTONS
========================================================= */

document.querySelectorAll(".category-card").forEach(card => {

    card.addEventListener("click", () => {

        const type = card.dataset.type;

        if (searchPropertyType) {
            searchPropertyType.value = type;
        }

        if (searchLocation) {
            searchLocation.value = "";
        }

        searchProperties();

        getElement("properties")?.scrollIntoView({
            behavior: "smooth"
        });

    });

});


/* =========================================================
   10. VIEW PROPERTY DETAILS
========================================================= */

if (propertyListings) {

    propertyListings.addEventListener("click", event => {

        const detailsButton =
            event.target.closest(".details-btn");

        if (!detailsButton) return;

        const propertyId =
            detailsButton.dataset.propertyId;

        const property = allProperties.find(item =>
            item.id === propertyId
        );

        if (!property) return;

        alert(
            "PROPERTY DETAILS\n\n" +
            "Title: " + property.title + "\n" +
            "Type: " + property.property_type + "\n" +
            "Location: " + property.location + "\n" +
            "Monthly Rent: KSh " + formatPrice(property.price_ksh) + "\n" +
            "Bedrooms: " + property.bedrooms + "\n\n" +
            "Description:\n" + property.description
        );

    });

}


/* =========================================================
   11. PUBLISH PROPERTY
========================================================= */

const propertyForm = getElement("propertyForm");

if (propertyForm) {

    propertyForm.addEventListener("submit", async event => {

        event.preventDefault();

        const message = getElement("message");

        const title =
            getElement("propertyTitle")?.value.trim();

        const propertyType =
            getElement("propertyType")?.value;

        const bedrooms =
            Number(getElement("bedrooms")?.value || 0);

        const priceKsh =
            Number(getElement("priceKsh")?.value);

        const location =
            getElement("propertyLocation")?.value.trim();

        const description =
            getElement("propertyDescription")?.value.trim();

        const submitButton =
            propertyForm.querySelector('button[type="submit"]');

        if (!title || !propertyType || !location || !description) {

            showMessage(message, "Please fill in all required fields.");

            return;
        }

        if (countWords(description) > 50) {

            showMessage(
                message,
                "Your property description must not exceed 50 words."
            );

            return;
        }

        if (priceKsh < 0 || !Number.isFinite(priceKsh)) {

            showMessage(
                message,
                "Please enter a valid monthly rent."
            );

            return;
        }

        if (bedrooms < 0 || !Number.isInteger(bedrooms)) {

            showMessage(
                message,
                "Please enter a valid bedroom count."
            );

            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Publishing...";
        }

        try {

            const user = await getCurrentUser();

            if (!user) {

                throw new Error(
                    "You must login before publishing a property."
                );

            }

            const { error } = await supabase
                .from("properties")
                .insert({
                    owner_id: user.id,
                    title: title,
                    property_type: propertyType,
                    bedrooms: bedrooms,
                    price_ksh: priceKsh,
                    location: location,
                    description: description,
                    photo_urls: []
                });

            if (error) {
                throw error;
            }

            showMessage(
                message,
                "Your property has been published successfully!",
                true
            );

            propertyForm.reset();

            await loadProperties();

        } catch (error) {

            showMessage(message, error.message);

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Publish Property";
            }

        }

    });

}


/* =========================================================
   12. USER PROFILE
========================================================= */

const profileForm = getElement("profileForm");

async function loadProfile() {

    if (!profileForm) return;

    const user = await getCurrentUser();

    if (!user) return;

    try {

        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) {
            throw error;
        }

        if (data) {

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

        }

    } catch (error) {

        console.error("Profile loading error:", error);

    }

}


if (profileForm) {

    profileForm.addEventListener("submit", async event => {

        event.preventDefault();

        const message = getElement("message");

        const username =
            getElement("profileUsernameInput")?.value.trim();

        const bio =
            getElement("bio")?.value.trim();

        const userLocation =
            getElement("userLocation")?.value.trim();

        const whatsappPhone =
            getElement("whatsappPhone")?.value.trim();

        try {

            const user = await getCurrentUser();

            if (!user) {

                throw new Error(
                    "Please login to save your profile."
                );

            }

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
                throw error;
            }

            showMessage(
                message,
                "Your profile has been saved successfully!",
                true
            );

        } catch (error) {

            showMessage(message, error.message);

        }

    });

}


/* =========================================================
   13. DELETE YOUR OWN PROPERTY
========================================================= */

async function deleteProperty(propertyId) {

    const user = await getCurrentUser();

    if (!user) {

        alert("Please login before deleting a property.");

        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this property?"
    );

    if (!confirmed) return;

    try {

        const { error } = await supabase
            .from("properties")
            .delete()
            .eq("id", propertyId)
            .eq("owner_id", user.id);

        if (error) {
            throw error;
        }

        alert("Property deleted successfully.");

        await loadProperties();

    } catch (error) {

        alert("Unable to delete property: " + error.message);

    }

}


/* =========================================================
   14. LOGOUT
========================================================= */

const logoutButton = getElement("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        const confirmed = confirm(
            "Are you sure you want to logout?"
        );

        if (!confirmed) return;

        try {

            const { error } = await supabase.auth.signOut();

            if (error) {
                throw error;
            }

            window.location.href = WEBSITE_URL + "login.html";

        } catch (error) {

            alert("Logout failed: " + error.message);

        }

    });

}


/* =========================================================
   15. AUTHENTICATION STATE
========================================================= */

supabase.auth.onAuthStateChange((event, session) => {

    console.log(
        "Keja Lite authentication:",
        event,
        session?.user?.email || "No user"
    );

});


/* =========================================================
   16. INITIALIZE APPLICATION
========================================================= */

async function initializeKejaLite() {

    // Load property listings on pages where the listings container exists.
    await loadProperties();

    // Load the logged-in user's profile if the profile form exists.
    await loadProfile();

}

initializeKejaLite();

