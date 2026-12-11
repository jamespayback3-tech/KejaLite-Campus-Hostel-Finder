
/* ==========================================
   KEJALITE - MAIN APPLICATION
   app.js
   JavaScript + Supabase
========================================== */


/* ==========================================
   1. SUPABASE CONFIGURATION
========================================== */

// Install/configure your Supabase project first.
// Replace these placeholders with your actual
// Supabase Project URL and Publishable Key.

const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";

const SUPABASE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

let supabase = null;

async function initializeSupabase() {

    if (
        SUPABASE_URL === "YOUR_SUPABASE_PROJECT_URL" ||
        SUPABASE_KEY === "YOUR_SUPABASE_PUBLISHABLE_KEY"
    ) {
        console.warn("KejaLite: Supabase credentials not configured.");
        return null;
    }

    const { createClient } = await import(
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
    );

    supabase = createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    return supabase;
}


/* ==========================================
   2. NOTIFICATION SYSTEM
========================================== */

function showMessage(message, type = "success") {

    let notification = document.getElementById(
        "kejaliteNotification"
    );

    if (!notification) {

        notification = document.createElement("div");

        notification.id = "kejaliteNotification";

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 99999;
            padding: 15px 22px;
            border-radius: 9px;
            color: white;
            font-size: 14px;
            max-width: 90%;
            box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        `;

        document.body.appendChild(notification);
    }

    notification.style.background =
        type === "error" ? "#dc2626" : "#0f766e";

    notification.textContent = message;

    notification.style.display = "block";

    clearTimeout(notification.timer);

    notification.timer = setTimeout(() => {
        notification.style.display = "none";
    }, 4000);
}


/* ==========================================
   3. USER REGISTRATION
========================================== */

async function registerUser({
    username,
    email,
    password,
    accountType
}) {

    if (!supabase) {
        showMessage("Supabase is not configured yet.", "error");
        return false;
    }

    try {

        const { data, error } = await supabase.auth.signUp({

            email: email,

            password: password,

            options: {
                data: {
                    username: username,
                    account_type: accountType
                }
            }

        });

        if (error) throw error;

        showMessage(
            "Registration submitted. Check your email if verification is required."
        );

        return data;

    } catch (error) {

        showMessage(error.message, "error");

        return false;
    }
}


/* ==========================================
   4. USER LOGIN
========================================== */

async function loginUser(email, password) {

    if (!supabase) {
        showMessage("Supabase is not configured yet.", "error");
        return false;
    }

    try {

        const { data, error } =
            await supabase.auth.signInWithPassword({

                email: email,
                password: password

            });

        if (error) throw error;

        showMessage("Login successful!");

        window.location.href = "../dashboard.html";

        return data;

    } catch (error) {

        showMessage(error.message, "error");

        return false;
    }
}


/* ==========================================
   5. USER LOGOUT
========================================== */

async function logoutUser() {

    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) {

        showMessage(error.message, "error");

        return;
    }

    window.location.href = "../index.html";
}


/* ==========================================
   6. CHECK AUTHENTICATED USER
========================================== */

async function getCurrentUser() {

    if (!supabase) return null;

    const { data, error } =
        await supabase.auth.getUser();

    if (error) {
        console.error(error.message);
        return null;
    }

    return data.user;
}


/* ==========================================
   7. REGISTRATION FORM HANDLER
========================================== */

function initializeRegistrationForm() {

    const form = document.getElementById("registerForm");

    if (!form) return;

    form.addEventListener("submit", async function(event) {

        event.preventDefault();

        const username =
            document.getElementById("username").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const accountType =
            document.getElementById("accountType").value;

        const terms =
            document.getElementById("terms").checked;

        const button =
            document.getElementById("registerButton");

        if (password !== confirmPassword) {

            showMessage("Passwords do not match.", "error");

            return;
        }

        if (!terms) {

            showMessage("Please accept the terms.", "error");

            return;
        }

        button.disabled = true;

        button.textContent = "Creating Account...";

        const result = await registerUser({
            username,
            email,
            password,
            accountType
        });

        button.disabled = false;

        button.textContent = "Create Account";

        if (result && result.user) {

            form.reset();

        }

    });
}


/* ==========================================
   8. LOGIN FORM HANDLER
========================================== */

function initializeLoginForm() {

    const form = document.getElementById("loginForm");

    if (!form) return;

    form.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const button = form.querySelector(
            'button[type="submit"]'
        );

        if (button) {
            button.disabled = true;
            button.textContent = "Signing In...";
        }

        await loginUser(email, password);

        if (button) {
            button.disabled = false;
            button.textContent = "Sign In";
        }

    });
}


/* ==========================================
   9. PROPERTY SEARCH
========================================== */

function initializePropertySearch() {

    const searchForm = document.getElementById(
        "propertySearchForm"
    );

    if (!searchForm) return;

    searchForm.addEventListener("submit", function(event) {

        event.preventDefault();

        filterProperties();

    });

}


function filterProperties() {

    const location = (
        document.getElementById("searchLocation")?.value || ""
    ).toLowerCase().trim();

    const propertyType = (
        document.getElementById("propertyType")?.value || ""
    ).toLowerCase();

    const maxPrice = Number(
        document.getElementById("maxPrice")?.value
    ) || Infinity;

    const properties = document.querySelectorAll(
        "[data-property-card]"
    );

    let results = 0;

    properties.forEach(property => {

        const propertyLocation = (
            property.dataset.location || ""
        ).toLowerCase();

        const propertyCategory = (
            property.dataset.type || ""
        ).toLowerCase();

        const propertyPrice = Number(
            property.dataset.price
        ) || 0;

        const matchesLocation =
            !location || propertyLocation.includes(location);

        const matchesType =
            !propertyType || propertyCategory === propertyType;

        const matchesPrice =
            propertyPrice <= maxPrice;

        const visible =
            matchesLocation &&
            matchesType &&
            matchesPrice;

        property.style.display = visible ? "" : "none";

        if (visible) results++;

    });

    showMessage(
        results + " matching properties found."
    );
}


/* ==========================================
   10. PROPERTY FAVOURITES
========================================== */

function getFavourites() {

    try {

        return JSON.parse(
            localStorage.getItem("kejaliteFavourites") || "[]"
        );

    } catch {

        return [];

    }
}


function toggleFavourite(propertyId) {

    let favourites = getFavourites();

    if (favourites.includes(propertyId)) {

        favourites = favourites.filter(
            id => id !== propertyId
        );

        showMessage("Property removed from favourites.");

    } else {

        favourites.push(propertyId);

        showMessage("Property added to favourites.");

    }

    localStorage.setItem(
        "kejaliteFavourites",
        JSON.stringify(favourites)
    );

    updateFavouriteButtons();
}


function updateFavouriteButtons() {

    const favourites = getFavourites();

    document.querySelectorAll("[data-favourite]").forEach(button => {

        const id = button.dataset.favourite;

        const active = favourites.includes(id);

        button.textContent = active ? "♥ Saved" : "♡ Save";

        button.classList.toggle("active", active);

    });

}


function initializeFavouriteButtons() {

    document.querySelectorAll("[data-favourite]").forEach(button => {

        button.addEventListener("click", function() {

            toggleFavourite(this.dataset.favourite);

        });

    });

    updateFavouriteButtons();
}


/* ==========================================
   11. MOBILE NAVIGATION
========================================== */

function initializeMobileNavigation() {

    const menuButton = document.getElementById("menuToggle");

    const navigation = document.getElementById("navLinks");

    if (!menuButton || !navigation) return;

    menuButton.addEventListener("click", function() {

        navigation.classList.toggle("active");

        const expanded =
            navigation.classList.contains("active");

        menuButton.setAttribute(
            "aria-expanded",
            String(expanded)
        );

    });

}


/* ==========================================
   12. PASSWORD VISIBILITY
========================================== */

function initializePasswordVisibility() {

    document.querySelectorAll(".toggle-password, .show-password")
        .forEach(button => {

            button.addEventListener("click", function() {

                const target = this.dataset.target;

                const input = document.getElementById(target);

                if (!input) return;

                const visible = input.type === "password";

                input.type = visible ? "text" : "password";

                this.textContent = visible ? "Hide" : "Show";

            });

        });

}


/* ==========================================
   13. AUTHENTICATION SESSION
========================================== */

async function initializeAuthSession() {

    if (!supabase) return;

    const user = await getCurrentUser();

    document.querySelectorAll("[data-user-email]").forEach(element => {

        element.textContent = user?.email || "Guest";

    });

    document.querySelectorAll("[data-auth-required]").forEach(element => {

        element.style.display = user ? "" : "none";

    });

    document.querySelectorAll("[data-guest-only]").forEach(element => {

        element.style.display = user ? "none" : "";

    });

    supabase.auth.onAuthStateChange((event, session) => {

        document.dispatchEvent(
            new CustomEvent("kejalite:auth", {
                detail: { event, session }
            })
        );

    });

}


/* ==========================================
   14. LOGOUT BUTTONS
========================================== */

function initializeLogoutButtons() {

    document.querySelectorAll("[data-logout]").forEach(button => {

        button.addEventListener("click", logoutUser);

    });

}


/* ==========================================
   15. APPLICATION INITIALIZATION
========================================== */

async function initializeKejaLite() {

    await initializeSupabase();

    initializeRegistrationForm();

    initializeLoginForm();

    initializePropertySearch();

    initializeFavouriteButtons();

    initializeMobileNavigation();

    initializePasswordVisibility();

    initializeLogoutButtons();

    await initializeAuthSession();

    console.log("KejaLite application initialized.");

}


/* START APPLICATION */

document.addEventListener(
    "DOMContentLoaded",
    initializeKejaLite
);


/* ==========================================
   END OF KEJALITE APP.JS
========================================== */

