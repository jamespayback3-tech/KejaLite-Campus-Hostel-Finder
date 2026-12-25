
const $ = id => document.getElementById(id);

let user = {
    username: "",
    email: "",
    bio: "",
    from: "",
    whatsapp: ""
};

let listings = [];
let demoCode = "";
let selectedImages = [];

function toast(message) {
    alert(message);
}

// REGISTRATION
$("registerForm").addEventListener("submit", function(e) {
    e.preventDefault();

    if ($("password").value !== $("confirmPassword").value) {
        toast("Passwords do not match!");
        return;
    }

    user.username = $("username").value;
    user.email = $("email").value;

    demoCode = String(Math.floor(100000 + Math.random() * 900000));

    $("verifyPanel").classList.remove("hidden");

    $("demoCodeNote").textContent =
        "DEMO verification code: " + demoCode;

    toast("Demo verification code generated.");
});

// EMAIL VERIFICATION DEMO
$("verifyBtn").onclick = function() {
    if ($("verifyCode").value !== demoCode) {
        toast("Incorrect verification code!");
        return;
    }

    $("authScreen").classList.add("hidden");
    $("locationScreen").classList.remove("hidden");
};

// LOCATION ACCESS
$("enableLocation").onclick = function() {
    if (!navigator.geolocation) {
        toast("Location is not supported.");
        return;
    }

    $("locationStatus").textContent = "Requesting location...";

    navigator.geolocation.getCurrentPosition(
        function(position) {
            $("locationScreen").classList.add("hidden");
            $("app").classList.remove("hidden");

            $("profileName").textContent = user.username;

            toast("Welcome to Keja Lite!");
        },
        function() {
            $("locationStatus").textContent =
                "Location is required. Enable permission and try again.";
        }
    );
};

// PAGE NAVIGATION
function showPage(page) {
    ["homePage", "profilePage", "listingPage"].forEach(id => {
        $(id).classList.add("hidden");
    });

    $(page).classList.remove("hidden");

    $("notificationsPanel").classList.add("hidden");
}

$("homeBtn").onclick = () => showPage("homePage");

$("bottomProfileBtn").onclick = () => showPage("profilePage");

$("openListing").onclick = () => showPage("listingPage");

$("emptyListBtn").onclick = () => showPage("listingPage");

$("profileListBtn").onclick = () => showPage("listingPage");

$("cancelListing").onclick = () => showPage("homePage");

// NOTIFICATIONS
$("notificationBtn").onclick = function() {
    $("notificationsPanel").classList.toggle("hidden");
};

$("closeNotifications").onclick = function() {
    $("notificationsPanel").classList.add("hidden");
};

// PROFILE PHOTO
$("profileImage").onchange = function(e) {
    const file = e.target.files[0];

    if (file) {
        $("profilePreview").src = URL.createObjectURL(file);
    }
};

// SAVE PROFILE
$("profileForm").onsubmit = function(e) {
    e.preventDefault();

    user.bio = $("bio").value;
    user.from = $("userFrom").value;
    user.whatsapp = $("whatsappNumber").value;

    toast("Profile saved successfully!");
};

// WHATSAPP
$("whatsappOpen").onclick = function() {
    if (!user.whatsapp) {
        toast("Add your WhatsApp number first.");
        return;
    }

    const number = user.whatsapp.replace(/\D/g, "");

    window.open(
        "https://wa.me/" + number,
        "_blank"
    );
};

// DESCRIPTION WORD COUNTER
$("description").oninput = function() {
    const words = this.value.trim().split(/\s+/).filter(Boolean);

    $("wordCount").textContent = words.length + " / 50 words";

    if (words.length > 50) {
        $("wordCount").style.color = "red";
    } else {
        $("wordCount").style.color = "green";
    }
};

// PROPERTY IMAGE UPLOAD
$("propertyImages").onchange = function(e) {
    const files = Array.from(e.target.files);

    if (files.length > 15) {
        toast("Maximum 15 images allowed.");
        this.value = "";
        return;
    }

    selectedImages = files;

    $("imagePreview").innerHTML = "";

    files.forEach(file => {
        const img = document.createElement("img");

        img.src = URL.createObjectURL(file);

        $("imagePreview").appendChild(img);
    });
};

// CREATE PROPERTY LISTING
$("listingForm").onsubmit = function(e) {
    e.preventDefault();

    const words = $("description").value
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length > 50) {
        toast("Description must not exceed 50 words.");
        return;
    }

    if (selectedImages.length > 15) {
        toast("Maximum 15 images allowed.");
        return;
    }

    const property = {
        id: Date.now(),
        type: $("propertyType").value,
        price: Number($("price").value),
        location: $("propertyLocation").value,
        description: $("description").value,
        images: selectedImages.map(file =>
            URL.createObjectURL(file)
        ),
        owner: user.username,
        whatsapp: user.whatsapp
    };

    listings.push(property);

    this.reset();

    selectedImages = [];

    $("imagePreview").innerHTML = "";

    $("wordCount").textContent = "0 / 50 words";

    renderListings();

    showPage("homePage");

    toast("Property listed successfully!");
};

// DISPLAY PROPERTY LISTINGS
function renderListings() {
    const search = $("searchInput").value.toLowerCase();
    const filter = $("filterType").value;

    const filtered = listings.filter(property => {
        return (
            property.location.toLowerCase().includes(search) &&
            (!filter || property.type === filter)
        );
    });

    $("listingGrid").innerHTML = "";

    $("emptyState").style.display =
        filtered.length ? "none" : "block";

    filtered.forEach(property => {
        const card = document.createElement("div");

        card.className = "property-card";

        card.innerHTML = `
            <img src="${property.images[0] || ""}" alt="Property">

            <div class="property-info">
                <h3>${property.type}</h3>

                <p>${property.location}</p>

                <div class="price">
                    KSH ${property.price.toLocaleString()}
                </div>

                <p>${property.description}</p>

                <p>Listed by ${property.owner}</p>

                <button class="contactBtn">
                    <i class="fa-brands fa-whatsapp"></i>
                    WhatsApp
                </button>
            </div>
        `;

        card.querySelector(".contactBtn").onclick = function() {
            const number = property.whatsapp.replace(/\D/g, "");

            if (number) {
                window.open("https://wa.me/" + number, "_blank");
            } else {
                toast("Seller has not added WhatsApp.");
            }
        };

        $("listingGrid").appendChild(card);
    });

    // PROFILE PROPERTY LISTINGS
    $("myListings").innerHTML = "";

    listings.forEach(property => {
        const item = document.createElement("div");

        item.className = "panel";

        item.innerHTML = `
            <h3>${property.type}</h3>
            <p>${property.location}</p>
            <strong>KSH ${property.price.toLocaleString()}</strong>
            <button class="deleteBtn">Delete</button>
        `;

        item.querySelector(".deleteBtn").onclick = function() {
            listings = listings.filter(p => p.id !== property.id);
            renderListings();
            toast("Property deleted.");
        };

        $("myListings").appendChild(item);
    });
}

// SEARCH PROPERTY
$("searchInput").oninput = renderListings;

// FILTER PROPERTY
$("filterType").onchange = renderListings;

