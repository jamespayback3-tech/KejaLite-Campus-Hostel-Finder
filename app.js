
/* =====================================================
   KEJA LITE.CO.KE
   Supabase Application JavaScript
===================================================== */

import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/* =====================================================
   1. SUPABASE CONFIGURATION
===================================================== */

const SUPABASE_URL =
"https://hnziakrklhqargzcrvuy.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
"sb_publishable_3AGatf3ldXM54WBaQAHVRw_x40nyNoQ";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

/* =====================================================
   2. HELPER FUNCTIONS
===================================================== */

function getElement(id) {
    return document.getElementById(id);
}

function showMessage(message, type = "success") {
    const messageBox = getElement("message");

    if (messageBox) {
        messageBox.textContent = message;
        messageBox.className = `message ${type}`;
    } else {
        alert(message);
    }
}

function getValue(id) {
    const element = getElement(id);
    return element ? element.value.trim() : "";
}

async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
        return null;
    }

    return data.user;
}

/* =====================================================
   3. USER REGISTRATION
   Works with register.html
===================================================== */

const registerForm = getElement("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const username = getValue("username");
        const email = getValue("email");
        const password = getElement("password").value;
        const confirmPassword =
            getElement("confirmPassword").value;

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.", "error");
            return;
        }

        if (password.length < 8) {
            showMessage(
                "Password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        const button = getElement("registerButton");

        if (button) {
            button.disabled = true;
            button.textContent = "Creating Account...";
        }

        try {

            const { data, error } =
                await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            username
                        },
                        emailRedirectTo:
                            window.location.origin + "/login.html"
                    }
                });

            if (error) throw error;

            if (data.user && !data.session) {

                showMessage(
                    "Account created! Please check your email and verify your account.",
                    "success"
                );

                registerForm.reset();

            } else {

                showMessage(
                    "Registration completed successfully!",
                    "success"
                );

                registerForm.reset();

            }

        } catch (error) {

            showMessage(error.message, "error");

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Create Account";
            }

        }

    });

}

/* =====================================================
   4. USER LOGIN
   Works with login.html
===================================================== */

const loginForm = getElement("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = getValue("email");
        const password = getElement("password").value;

        const button = getElement("loginButton");

        if (button) {
            button.disabled = true;
            button.textContent = "Logging In...";
        }

        try {

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            showMessage(
                "Login successful! Welcome to Keja Lite.",
                "success"
            );

            window.location.href = "index.html";

        } catch (error) {

            showMessage(error.message, "error");

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Login";
            }

        }

    });

}

/* =====================================================
   5. USER LOGOUT
===================================================== */

const logoutButton = getElement("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        const { error } = await supabase.auth.signOut();

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        window.location.href = "login.html";

    });

}

/* =====================================================
   6. CHECK USER SESSION
===================================================== */

async function checkUserSession() {

    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Session error:", error.message);
        return;
    }

    const user = data.session?.user;

    if (user) {

        console.log("Logged in user:", user.email);

        const emailElement = getElement("userEmail");

        if (emailElement) {
            emailElement.textContent = user.email;
        }

    }

}

checkUserSession();

/* =====================================================
   7. LOAD USER PROFILE
===================================================== */

async function loadUserProfile() {

    const user = await getCurrentUser();

    if (!user) return null;

    const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

    if (error) {
        console.error("Profile loading error:", error.message);
        return null;
    }

    const usernameElement = getElement("profileUsername");
    const bioElement = getElement("profileBio");
    const locationElement = getElement("profileLocation");
    const avatarElement = getElement("profileImage");

    if (usernameElement) {
        usernameElement.textContent = data.username;
    }

    if (bioElement) {
        bioElement.textContent = data.bio || "";
    }

    if (locationElement) {
        locationElement.textContent = data.user_location || "";
    }

    if (avatarElement && data.avatar_url) {
        avatarElement.src = data.avatar_url;
    }

    return data;

}

loadUserProfile();

/* =====================================================
   8. UPDATE USER PROFILE
===================================================== */

const profileForm = getElement("profileForm");

if (profileForm) {

    profileForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const user = await getCurrentUser();

        if (!user) {
            showMessage("Please login first.", "error");
            return;
        }

        const username = getValue("profileUsernameInput");
        const bio = getValue("profileBioInput");
        const location = getValue("profileLocationInput");
        const whatsapp = getValue("whatsappPhoneInput");

        const { error } = await supabase
            .from("profiles")
            .update({
                username,
                bio,
                user_location: location,
                whatsapp_phone: whatsapp
            })
            .eq("id", user.id);

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        showMessage("Profile updated successfully!");

        loadUserProfile();

    });

}

/* =====================================================
   9. CREATE PROPERTY LISTING
===================================================== */

const propertyForm = getElement("propertyForm");

if (propertyForm) {

    propertyForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const user = await getCurrentUser();

        if (!user) {
            showMessage("Please login before listing a property.", "error");
            return;
        }

        const title = getValue("propertyTitle");
        const propertyType = getValue("propertyType");
        const bedrooms = Number(getValue("bedrooms") || 0);
        const price = Number(getValue("propertyPrice"));
        const location = getValue("propertyLocation");
        const description = getValue("propertyDescription");

        if (description.split(/\s+/).filter(Boolean).length > 50) {
            showMessage(
                "Property description must not exceed 50 words.",
                "error"
            );
            return;
        }

        if (price < 0 || !Number.isFinite(price)) {
            showMessage("Please enter a valid property price.", "error");
            return;
        }

        const { error } = await supabase
            .from("properties")
            .insert({
                owner_id: user.id,
                title,
                property_type: propertyType,
                bedrooms,
                price_ksh: price,
                location,
                description,
                photo_urls: []
            });

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        showMessage("Property listed successfully!");

        propertyForm.reset();

        loadProperties();

    });

}

/* =====================================================
   10. LOAD PROPERTY LISTINGS
===================================================== */

async function loadProperties() {

    const propertyContainer = getElement("propertyContainer");

    if (!propertyContainer) return;

    const { data, error } = await supabase
        .from("properties")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Property loading error:", error.message);
        return;
    }

    propertyContainer.innerHTML = "";

    data.forEach(property => {

        const card = document.createElement("div");

        card.className = "property-card";

        const title = document.createElement("h3");
        title.textContent = property.title;

        const type = document.createElement("p");
        type.textContent = property.property_type;

        const location = document.createElement("p");
        location.textContent = property.location;

        const price = document.createElement("p");
        price.textContent =
            "KSH " + Number(property.price_ksh).toLocaleString();

        const description = document.createElement("p");
        description.textContent = property.description;

        card.append(title, type, location, price, description);

        propertyContainer.appendChild(card);

    });

}

loadProperties();

/* =====================================================
   11. DELETE OWN PROPERTY
===================================================== */

async function deleteProperty(propertyId) {

    const user = await getCurrentUser();

    if (!user) {
        showMessage("Please login first.", "error");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this property?"
    );

    if (!confirmed) return;

    const { error } = await supabase
        .from("properties")
        .delete()
        .eq("id", propertyId)
        .eq("owner_id", user.id);

    if (error) {
        showMessage(error.message, "error");
        return;
    }

    showMessage("Property deleted successfully!");

    loadProperties();

}

/* =====================================================
   12. SEARCH PROPERTIES
===================================================== */

const searchButton = getElement("searchButton");

if (searchButton) {

    searchButton.addEventListener("click", async () => {

        const searchLocation = getValue("searchLocation");

        const propertyContainer = getElement("propertyContainer");

        if (!propertyContainer) return;

        let query = supabase
            .from("properties")
            .select("*")
            .order("created_at", { ascending: false });

        if (searchLocation) {
            query = query.ilike("location", `%${searchLocation}%`);
        }

        const { data, error } = await query;

        if (error) {
            showMessage(error.message, "error");
            return;
        }

        propertyContainer.innerHTML = "";

        data.forEach(property => {

            const card = document.createElement("div");

            card.className = "property-card";

            card.innerHTML = `
                <h3></h3>
                <p></p>
                <p></p>
                <p></p>
                <p></p>
            `;

            card.children[0].textContent = property.title;
            card.children[1].textContent = property.property_type;
            card.children[2].textContent = property.location;
            card.children[3].textContent =
                "KSH " + Number(property.price_ksh).toLocaleString();
            card.children[4].textContent = property.description;

            propertyContainer.appendChild(card);

        });

    });

}

/* =====================================================
   13. SUPABASE AUTH STATE CHANGE
===================================================== */

supabase.auth.onAuthStateChange((event, session) => {

    console.log("Auth event:", event);

    if (event === "SIGNED_IN") {
        console.log("User signed in.");
    }

    if (event === "SIGNED_OUT") {
        console.log("User signed out.");
    }

});

/* =====================================================
   KEJA LITE APPLICATION COMPLETE
===================================================== */
