
/* =========================================================
   KEJA LITE.CO.KE
   COMPLETE APPLICATION JAVASCRIPT
   HTML: index.html, register.html, login.html, confirm.html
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

const LOGIN_URL = WEBSITE_URL + "login.html";
const REGISTER_URL = WEBSITE_URL + "register.html";
const CONFIRM_URL = WEBSITE_URL + "confirm.html";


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
    const trimmed = String(text || "").trim();

    if (!trimmed) return 0;

    return trimmed.split(/\s+/).length;
}

async function getCurrentUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error) return null;

    return data.user;
}

function normalizePhone(phone) {
    let number = String(phone || "").replace(/\D/g, "");

    if (number.startsWith("0")) {
        number = "254" + number.substring(1);
    }

    if (number.startsWith("7") || number.startsWith("1")) {
        number = "254" + number;
    }

    return number;
}

function getMessageElement() {
    return getElement("message") ||
           getElement("confirmMessage") ||
           getElement("profileMessage");
}


/* =========================================================
   3. REGISTRATION
========================================================= */

const registerForm = getElement("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        const username = getElement("username")?.value.trim();
        const email = getElement("email")?.value.trim().toLowerCase();
        const password = getElement("password")?.value;
        const confirmPassword = getElement("confirmPassword")?.value;

        const button = getElement("registerButton");
        const message = getElement("message");

        if (!username || !email || !password || !confirmPassword) {
            showMessage(message, "Please complete all required fields.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage(message, "Your passwords do not match.");
            return;
        }

        if (password.length < 6) {
            showMessage(message, "Password must contain at least 6 characters.");
            return;
        }

        if (button) {
            button.disabled = true;
            button.textContent = "Creating Account...";
        }

        try {

            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        username
                    }
                }
            });

            if (error) throw error;

            if (!data.user) {
                throw new Error("Unable to create your account.");
            }

            showMessage(
                message,
                "Account created! Check your email for the verification code.",
                true
            );

            setTimeout(() => {
                window.location.href =
                    CONFIRM_URL + "?email=" + encodeURIComponent(email);
            }, 1200);

        } catch (error) {

            showMessage(message, error.message);

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Create Account";
            }

        }

    });

}


/* =========================================================
   4. LOGIN
========================================================= */

const loginForm = getElement("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        const email = getElement("email")?.value.trim().toLowerCase();
        const password = getElement("password")?.value;

        const button = getElement("loginButton");
        const message = getElement("message");

        if (!email || !password) {
            showMessage(message, "Please enter your email and password.");
            return;
        }

        if (button) {
            button.disabled = true;
            button.textContent = "Logging in...";
        }

        try {

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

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

        } finally {

            if (button) {
                button.disabled = false;
                button.textContent = "Login";
            }

        }

    });

}


/* =========================================================
   5. EMAIL CONFIRMATION CODE
========================================================= */

const confirmForm = getElement("confirmForm");

if (confirmForm) {

    const confirmEmail = getElement("confirmEmail");
    const verificationCode = getElement("verificationCode");
    const verifyButton = getElement("verifyButton");
    const resendButton = getElement("resendCodeButton");
    const confirmMessage = getElement("confirmMessage");

    const queryEmail =
        new URLSearchParams(window.location.search).get("email");

    if (queryEmail && confirmEmail) {
        confirmEmail.value = queryEmail;
    }

    confirmForm.addEventListener("submit", async event => {

        event.preventDefault();

        const email = confirmEmail.value.trim().toLowerCase();
        const token = verificationCode.value.trim();

        if (!email || !/^\d{6}$/.test(token)) {
            showMessage(
                confirmMessage,
                "Enter your email and the 6-digit verification code."
            );
            return;
        }

        verifyButton.disabled = true;
        verifyButton.textContent = "Verifying...";

        try {

            const { data, error } = await supabase.auth.verifyOtp({
                email,
                token,
                type: "signup"
            });

            if (error) throw error;

            showMessage(
                confirmMessage,
                "Email verified successfully! Redirecting...",
                true
            );

            setTimeout(() => {
                window.location.href = WEBSITE_URL;
            }, 1200);

        } catch (error) {

            showMessage(confirmMessage, error.message);

        } finally {

            verifyButton.disabled = false;
            verifyButton.textContent = "Verify Email";

        }

    });

    if (resendButton) {

        resendButton.addEventListener("click", async () => {

            const email = confirmEmail.value.trim().toLowerCase();

            if (!email) {
                showMessage(
                    confirmMessage,
                    "Please enter your email address first."
                );
                return;
            }

            resendButton.disabled = true;
            resendButton.textContent = "Sending...";

            try {

                const { error } = await supabase.auth.resend({
                    type: "signup",
                    email
                });

                if (error) throw error;

                showMessage(
                    confirmMessage,
                    "A new verification code has been sent.",
                    true
                );

            } catch (error) {

                showMessage(confirmMessage, error.message);

            } finally {

                resendButton.disabled = false;
                resendButton.textContent = "Resend Verification Code";

            }

        });

    }

}


/* =========================================================
   6. MOBILE NAVIGATION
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
   7. PROPERTY PHOTO SELECTION AND PREVIEW
========================================================= */

const propertyPhotosInput = getElement("propertyPhotos");
const photoPreview = getElement("photoPreview");
const photoCount = getElement("photoCount");

let selectedPropertyPhotos = [];

if (propertyPhotosInput) {

    propertyPhotosInput.addEventListener("change", () => {

        const files = Array.from(propertyPhotosInput.files || []);

        const validFiles = files.every(file =>
            ["image/jpeg", "image/png", "image/webp"].includes(file.type)
        );

        if (!validFiles) {

            alert("Only JPG, PNG, and WEBP images are accepted.");

            propertyPhotosInput.value = "";
            selectedPropertyPhotos = [];

            if (photoPreview) photoPreview.innerHTML = "";
            if (photoCount) photoCount.textContent = "0 / 15 photos selected";

            return;
        }

        if (files.length < 12 || files.length > 15) {

            alert("Please select at least 12 and no more than 15 photos.");

            propertyPhotosInput.value = "";
            selectedPropertyPhotos = [];

            if (photoPreview) photoPreview.innerHTML = "";
            if (photoCount) photoCount.textContent = "0 / 15 photos selected";

            return;
        }

        selectedPropertyPhotos = files;

        if (photoCount) {
            photoCount.textContent =
                `${files.length} / 15 photos selected`;
        }

        if (photoPreview) {

            photoPreview.innerHTML = "";

            files.forEach(file => {

                const image = document.createElement("img");
                const objectUrl = URL.createObjectURL(file);

                image.src = objectUrl;
                image.alt = "Property photo preview";

                image.onload = () => URL.revokeObjectURL(objectUrl);

                photoPreview.appendChild(image);

            });

        }

    });

}


/* =========================================================
   8. UPLOAD PHOTOS TO SUPABASE STORAGE
========================================================= */

async function uploadPropertyPhotos(userId, files) {

    if (files.length < 12 || files.length > 15) {
        throw new Error("Please upload between 12 and 15 photos.");
    }

    const uploadedPhotoUrls = [];

    for (const file of files) {

        const extension = file.name.split(".").pop().toLowerCase();

        const filePath =
            `${userId}/${crypto.randomUUID()}.${extension}`;

        const { error } = await supabase.storage
            .from("property-images")
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: false,
                contentType: file.type
            });

        if (error) throw error;

        const { data } = supabase.storage
            .from("property-images")
            .getPublicUrl(filePath);

        uploadedPhotoUrls.push(data.publicUrl);

    }

    return uploadedPhotoUrls;

}


/* =========================================================
   9. LOAD PROPERTY LISTINGS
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

        if (error) throw error;

        allProperties = data || [];

        renderProperties(allProperties);

    } catch (error) {

        console.error("Property loading error:", error);

        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load houses</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Please check your Supabase permissions.</p>
            </div>
        `;

    }

}


/* =========================================================
   10. DISPLAY PROPERTY CARDS
========================================================= */

function renderProperties(properties) {

    if (!propertyListings) return;

    if (!properties.length) {

        propertyListings.innerHTML = `
            <div class="empty-state">
                <h3>No houses available yet</h3>
                <p>Be the first property owner to list a house on Keja Lite.</p>
            </div>
        `;

        return;
    }

    propertyListings.innerHTML = properties.map(property => {

        const photos = Array.isArray(property.photo_urls)
            ? property.photo_urls
            : [];

        const image = photos[0] ||
            "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=85";

        const owner = property.owner || {};

        const phone = normalizePhone(owner.whatsapp_phone);

        const whatsappLink = phone
            ? `https://wa.me/${phone}?text=${encodeURIComponent(
                "Hello, I am interested in your property: " +
                property.title + " in " + property.location
            )}`
            : "";

        const title = escapeHTML(property.title);
        const location = escapeHTML(property.location);
        const description = escapeHTML(property.description);
        const type = escapeHTML(property.property_type);
        const username = escapeHTML(owner.username || "Property Owner");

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
                            🛏 ${Number(property.bedrooms || 0)} Bedroom(s)
                        </span>

                        <span>
                            👤 ${username}
                        </span>

                        <span>
                            📷 ${photos.length} photos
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
                                <button class="contact-btn" disabled>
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

                    <div class="owner-actions">

                        <button
                            type="button"
                            class="delete-property-btn"
                            data-delete-id="${escapeHTML(property.id)}">
                            Delete Listing
                        </button>

                    </div>

                </div>

            </article>
        `;

    }).join("");

}


/* =========================================================
   11. SEARCH PROPERTY LISTINGS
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
   12. CATEGORY FILTERING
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
   13. VIEW PROPERTY DETAILS
========================================================= */

if (propertyListings) {

    propertyListings.addEventListener("click", event => {

        const detailsButton = event.target.closest(".details-btn");

        if (!detailsButton) return;

        const propertyId = detailsButton.dataset.propertyId;

        const property = allProperties.find(item =>
            item.id === propertyId
        );

        if (!property) return;

        const photos = Array.isArray(property.photo_urls)
            ? property.photo_urls
            : [];

        alert(
            "PROPERTY DETAILS\n\n" +
            "Title: " + property.title + "\n" +
            "Type: " + property.property_type + "\n" +
            "Location: " + property.location + "\n" +
            "Rent: KSh " + formatPrice(property.price_ksh) + " per month\n" +
            "Bedrooms: " + property.bedrooms + "\n" +
            "Photos: " + photos.length + "\n\n" +
            "Description:\n" + property.description
        );

    });

}


/* =========================================================
   14. PUBLISH PROPERTY
========================================================= */

const propertyForm = getElement("propertyForm");

if (propertyForm) {

    propertyForm.addEventListener("submit", async event => {

        event.preventDefault();

        const message = getElement("message");

        const title = getElement("propertyTitle")?.value.trim();
        const propertyType = getElement("propertyType")?.value;
        const bedrooms = Number(getElement("bedrooms")?.value || 0);
        const priceKsh = Number(getElement("priceKsh")?.value);
        const location = getElement("propertyLocation")?.value.trim();
        const description = getElement("propertyDescription")?.value.trim();

        const submitButton =
            getElement("publishPropertyButton") ||
            propertyForm.querySelector('button[type="submit"]');

        if (!title || !propertyType || !location || !description) {
            showMessage(message, "Please fill in all required fields.");
            return;
        }

        if (countWords(description) > 50) {
            showMessage(message, "Description cannot exceed 50 words.");
            return;
        }

        if (!Number.isFinite(priceKsh) || priceKsh < 0) {
            showMessage(message, "Please enter a valid monthly rent.");
            return;
        }

        if (!Number.isInteger(bedrooms) || bedrooms < 0) {
            showMessage(message, "Please enter a valid bedroom count.");
            return;
        }

        if (selectedPropertyPhotos.length < 12 ||
            selectedPropertyPhotos.length > 15) {

            showMessage(
                message,
                "Please upload at least 12 and no more than 15 property photos."
            );

            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Publishing Property...";
        }

        try {

            const user = await getCurrentUser();

            if (!user) {
                throw new Error("Please login before publishing a property.");
            }

            showMessage(message, "Uploading property photos...", true);

            const uploadedPhotoUrls = await uploadPropertyPhotos(
                user.id,
                selectedPropertyPhotos
            );

            showMessage(message, "Saving property listing...", true);

            const { error } = await supabase
                .from("properties")
                .insert({
                    owner_id: user.id,
                    title,
                    property_type: propertyType,
                    bedrooms,
                    price_ksh: priceKsh,
                    location,
                    description,
                    photo_urls: uploadedPhotoUrls
                });

            if (error) throw error;

            showMessage(
                message,
                "Your property has been published successfully!",
                true
            );

            propertyForm.reset();

            selectedPropertyPhotos = [];

            if (photoPreview) {
                photoPreview.innerHTML = "";
            }

            if (photoCount) {
                photoCount.textContent = "0 / 15 photos selected";
            }

            await loadProperties();

            getElement("properties")?.scrollIntoView({
                behavior: "smooth"
            });

        } catch (error) {

            console.error("Publishing error:", error);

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
   15. USER PROFILE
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
            .maybeSingle();

        if (error) throw error;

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

        const message = getElement("profileMessage");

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
                throw new Error("Please login to save your profile.");
            }

            const { error } = await supabase
                .from("profiles")
                .upsert({
                    id: user.id,
                    username,
                    bio,
                    user_location: userLocation,
                    whatsapp_phone: whatsappPhone
                });

            if (error) throw error;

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
   16. DELETE PROPERTY
========================================================= */

async function deleteProperty(propertyId) {

    const user = await getCurrentUser();

    if (!user) {
        alert("Please login to manage your property listings.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this property listing?"
    );

    if (!confirmed) return;

    try {

        const { error } = await supabase
            .from("properties")
            .delete()
            .eq("id", propertyId)
            .eq("owner_id", user.id);

        if (error) throw error;

        alert("Property listing deleted successfully.");

        await loadProperties();

    } catch (error) {

        alert("Unable to delete listing: " + error.message);

    }

}

if (propertyListings) {

    propertyListings.addEventListener("click", event => {

        const deleteButton =
            event.target.closest(".delete-property-btn");

        if (!deleteButton) return;

        const propertyId = deleteButton.dataset.deleteId;

        if (propertyId) {
            deleteProperty(propertyId);
        }

    });

}


/* =========================================================
   17. LOGOUT
========================================================= */

const logoutButton = getElement("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        const confirmed = confirm("Are you sure you want to logout?");

        if (!confirmed) return;

        try {

            const { error } = await supabase.auth.signOut();

            if (error) throw error;

            window.location.href = LOGIN_URL;

        } catch (error) {

            alert("Logout failed: " + error.message);

        }

    });

}


/* =========================================================
   18. AUTHENTICATION STATE
========================================================= */

supabase.auth.onAuthStateChange((event, session) => {

    console.log(
        "Keja Lite authentication:",
        event,
        session?.user?.email || "No user"
    );

});


/* =========================================================
   19. INITIALIZE APPLICATION
========================================================= */

async function initializeKejaLite() {

    await loadProperties();

    await loadProfile();

}

initializeKejaLite();
