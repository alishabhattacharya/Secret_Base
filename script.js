/* =====================================
   STUDY BASE - COMPLETE MAIN SCRIPT
===================================== */

const $ = id => document.getElementById(id);

const room = $("room");
const player = $("player");
const playerImage = $("playerImage");

const SAVE_KEY = "studyBaseSave";
const BASE_NAME_KEY = "mySecretBaseName";

const SESSION_LENGTH = 25 * 60 * 1000;
const SESSION_REWARD = 15;

const subjects = [
    "Mathematics",
    "Science",
    "Social Science",
    "English",
    "Sanskrit",
    "Information Technology"
];

let coins = 50;
let totalMinutes = 0;
let totalSessions = 0;
let totalStudyCoins = 0;

let selectedCharacter = "Steven";
let selectedSubject = "Mathematics";
let activeSubject = "Mathematics";

let playerX = 43;
let playerY = 55;

let isSitting = false;
let timerRunning = false;
let remainingTime = SESSION_LENGTH;
let timerEndTime = null;
let timerInterval = null;

let subjectStats = {};
let furniturePositions = {};

let placedItems = [];
let storedItems = [];
let itemCounter = 0;

let whiteboardNotes = "";
let softboardNotes = "";

let pendingWallArtItem = null;

const shopItems = [
    { id: "plant", name: "Indoor Plant", emoji: "🪴", price: 25, width: 55, height: 75 },
    { id: "wallart", name: "Wall Art", emoji: "🖼️", price: 30, width: 85, height: 65 },
    { id: "teddy", name: "Teddy Bear", emoji: "🧸", price: 40, width: 55, height: 65 },
    { id: "stool", name: "Small Stool", emoji: "🪑", price: 35, width: 60, height: 55 },
    { id: "clock", name: "Wall Clock", emoji: "🕰️", price: 45, width: 55, height: 55 },
    { id: "window", name: "Window", emoji: "🪟", price: 50, width: 85, height: 70 },
    { id: "whiteboard", name: "Whiteboard", emoji: "📝", price: 60, width: 90, height: 65 },
    { id: "softboard", name: "Soft Board", emoji: "📌", price: 60, width: 90, height: 65 }
];

/* =====================================
   SUBJECT STATISTICS
===================================== */

function createEmptySubjectStats() {
    const result = {};

    subjects.forEach(subject => {
        result[subject] = {
            minutes: 0,
            sessions: 0,
            coins: 0
        };
    });

    return result;
}

subjectStats = createEmptySubjectStats();

/* =====================================
   SAVE AND LOAD
===================================== */

function saveGame() {
    const data = {
        coins,
        totalMinutes,
        totalSessions,
        totalStudyCoins,

        selectedCharacter,
        selectedSubject,
        activeSubject,

        playerX,
        playerY,

        isSitting,
        timerRunning,
        remainingTime,
        timerEndTime,

        subjectStats,
        furniturePositions,

        placedItems,
        storedItems,
        itemCounter,

        whiteboardNotes,
        softboardNotes
    };

    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error("Could not save game:", error);

        $("roomMessage").textContent =
            "Storage is full. Try using a smaller Wall Art image.";
    }
}

function loadGame() {
    let data;

    try {
        data = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    } catch (error) {
        data = null;
    }

    // A completely new game starts with 50 coins.
    if (!data) {
        coins = 50;
        return;
    }

    coins = Number.isFinite(data.coins) ? data.coins : 50;

    totalMinutes = Number(data.totalMinutes) || 0;
    totalSessions = Number(data.totalSessions) || 0;
    totalStudyCoins = Number(data.totalStudyCoins) || 0;

    selectedCharacter =
        data.selectedCharacter === "Cynthia" ? "Cynthia" : "Steven";

    selectedSubject = subjects.includes(data.selectedSubject)
        ? data.selectedSubject
        : "Mathematics";

    activeSubject = subjects.includes(data.activeSubject)
        ? data.activeSubject
        : selectedSubject;

    playerX = Number.isFinite(data.playerX) ? data.playerX : 43;
    playerY = Number.isFinite(data.playerY) ? data.playerY : 55;

    isSitting = Boolean(data.isSitting);

    remainingTime = Number.isFinite(data.remainingTime)
        ? Math.max(0, Math.min(SESSION_LENGTH, data.remainingTime))
        : SESSION_LENGTH;

    timerRunning = Boolean(data.timerRunning);

    timerEndTime = Number.isFinite(data.timerEndTime)
        ? data.timerEndTime
        : null;

    furniturePositions = data.furniturePositions || {};

    placedItems = Array.isArray(data.placedItems)
        ? data.placedItems
        : [];

    storedItems = Array.isArray(data.storedItems)
        ? data.storedItems
        : [];

    itemCounter = Number(data.itemCounter) || 0;

    whiteboardNotes = data.whiteboardNotes || "";
    softboardNotes = data.softboardNotes || "";

    // Migrate furniture from the previous version.
    if (
        Array.isArray(data.purchasedItems) &&
        placedItems.length === 0 &&
        storedItems.length === 0
    ) {
        data.purchasedItems.forEach(item => {
            itemCounter++;

            placedItems.push({
                ...item,
                instanceId: "item_" + itemCounter
            });
        });
    }

    // Ensure every item has its own unique ID.
    [...placedItems, ...storedItems].forEach(item => {
        if (!item.instanceId) {
            itemCounter++;
            item.instanceId = "item_" + itemCounter;
        }
    });

    const savedStats = data.subjectStats || {};

    subjects.forEach(subject => {
        const saved = savedStats[subject] || {};

        subjectStats[subject] = {
            minutes: Number(saved.minutes) || 0,
            sessions: Number(saved.sessions) || 0,
            coins: Number(saved.coins) || 0
        };
    });

    if (timerRunning) {
        if (!timerEndTime) {
            timerRunning = false;
            isSitting = false;
        } else {
            remainingTime = Math.max(0, timerEndTime - Date.now());

            if (remainingTime <= 0) {
                completeSession();
            }
        }
    }
}

/* =====================================
   DISPLAY
===================================== */

function updateDisplays() {
    $("coinCount").textContent = coins;
    $("shopCoinCount").textContent = coins;

    $("totalMinutes").textContent = totalMinutes + " min";
    $("totalSessions").textContent = totalSessions;
    $("totalStudyCoins").textContent = totalStudyCoins;

    player.style.left = playerX + "%";
    player.style.top = playerY + "%";

    playerImage.src = `images/${selectedCharacter}.png`;

    player.classList.toggle(
        "cynthia",
        selectedCharacter === "Cynthia"
    );

    $("subjectSelect").value = selectedSubject;

    document.querySelectorAll(".character-option").forEach(button => {
        button.classList.toggle(
            "selected",
            button.dataset.character === selectedCharacter
        );
    });

    renderSubjectStats();
    updateTimerDisplay();
}

function renderSubjectStats() {
    const container = $("subjectStats");
    container.innerHTML = "";

    subjects.forEach(subject => {
        const stats = subjectStats[subject];

        const div = document.createElement("div");
        div.className = "subject-stat";

        const heading = document.createElement("h4");
        heading.textContent = subject;

        const minutes = document.createElement("p");
        minutes.textContent = `Study time: ${stats.minutes} min`;

        const sessions = document.createElement("p");
        sessions.textContent = `Sessions: ${stats.sessions}`;

        const earned = document.createElement("p");
        earned.textContent = `Coins earned: ${stats.coins}`;

        div.append(heading, minutes, sessions, earned);
        container.appendChild(div);
    });
}

/* =====================================
   TIMER
===================================== */

function formatTime(milliseconds) {
    const totalSeconds = Math.ceil(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTimerDisplay() {
    $("timerDisplay").textContent = formatTime(remainingTime);

    if (timerRunning) {
        $("timerStatus").textContent = "You're studying. Keep going!";
        $("startButton").textContent = "Studying...";
        $("startButton").disabled = true;
    } else if (isSitting) {
        $("timerStatus").textContent = "You're seated. Ready to study!";
        $("startButton").textContent = "Resume";
        $("startButton").disabled = false;
    } else {
        $("timerStatus").textContent = "Sit on your study chair to begin.";
        $("startButton").textContent = "Start";
        $("startButton").disabled = false;
    }
}

function startStudySession() {
    if (!isSitting) {
        $("roomMessage").textContent = "Sit on your study chair first!";
        updateTimerDisplay();
        return;
    }

    if (timerRunning) return;

    if (remainingTime <= 0) {
        remainingTime = SESSION_LENGTH;
    }

    activeSubject = selectedSubject;

    timerRunning = true;
    timerEndTime = Date.now() + remainingTime;

    $("roomMessage").textContent = `Studying ${activeSubject}!`;

    saveGame();
    updateTimerDisplay();
    startTimerLoop();
}

function startTimerLoop() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (!timerRunning || !timerEndTime) {
            clearInterval(timerInterval);
            return;
        }

        remainingTime = Math.max(0, timerEndTime - Date.now());

        updateTimerDisplay();

        if (remainingTime <= 0) {
            completeSession();
        } else {
            saveGame();
        }
    }, 1000);
}

function pauseStudySession() {
    if (timerRunning && timerEndTime) {
        remainingTime = Math.max(0, timerEndTime - Date.now());
    }

    timerRunning = false;
    timerEndTime = null;

    clearInterval(timerInterval);
    timerInterval = null;

    saveGame();
    updateTimerDisplay();
}

function resetStudySession() {
    pauseStudySession();

    remainingTime = SESSION_LENGTH;

    saveGame();
    updateTimerDisplay();

    $("roomMessage").textContent = "Timer reset!";
}

function completeSession() {
    if (!timerRunning) return;

    clearInterval(timerInterval);
    timerInterval = null;

    timerRunning = false;
    timerEndTime = null;
    remainingTime = SESSION_LENGTH;

    coins += SESSION_REWARD;
    totalStudyCoins += SESSION_REWARD;
    totalSessions++;
    totalMinutes += 25;

    subjectStats[activeSubject].minutes += 25;
    subjectStats[activeSubject].sessions++;
    subjectStats[activeSubject].coins += SESSION_REWARD;

    saveGame();
    updateDisplays();

    $("roomMessage").textContent =
        "🎉 Study session complete! +15 coins!";

    $("timerStatus").textContent =
        "Session completed. Great work!";
}

$("startButton").addEventListener("click", startStudySession);
$("resetButton").addEventListener("click", resetStudySession);

/* =====================================
   SITTING AND STANDING
===================================== */

function getPlayerCenter() {
    return {
        x: player.offsetLeft + player.offsetWidth / 2,
        y: player.offsetTop + player.offsetHeight / 2
    };
}

function isNearChair() {
    const p = getPlayerCenter();
    const chair = $("studyChair");

    const cx = chair.offsetLeft + chair.offsetWidth / 2;
    const cy = chair.offsetTop + chair.offsetHeight / 2;

    return Math.hypot(p.x - cx, p.y - cy) < 115;
}

function toggleSitting() {
    if (isSitting) {
        isSitting = false;
        pauseStudySession();

        $("roomMessage").textContent = "You stood up. Timer paused.";
        saveGame();
        return;
    }

    if (!isNearChair()) {
        $("roomMessage").textContent =
            "Move closer to your study chair first!";
        return;
    }

    isSitting = true;

    $("roomMessage").textContent = "You sat down. Let's study!";

    saveGame();
    updateTimerDisplay();

    // Automatically start or resume when sitting down.
    startStudySession();
}

/* =====================================
   PLAYER MOVEMENT
===================================== */

const MOVE_STEP = 2.2;

let heldDirection = null;
let movementInterval = null;

function movePlayer(direction) {
    if (isSitting) return;

    const roomWidth = room.clientWidth;
    const roomHeight = room.clientHeight;

    const playerWidth = player.offsetWidth;
    const playerHeight = player.offsetHeight;

    let nextX = player.offsetLeft;
    let nextY = player.offsetTop;

    if (direction === "up") nextY -= MOVE_STEP;
    if (direction === "down") nextY += MOVE_STEP;
    if (direction === "left") nextX -= MOVE_STEP;
    if (direction === "right") nextX += MOVE_STEP;

    nextX = Math.max(0, Math.min(roomWidth - playerWidth, nextX));
    nextY = Math.max(0, Math.min(roomHeight - playerHeight, nextY));

    player.style.left = nextX + "px";
    player.style.top = nextY + "px";

    playerX = (nextX / roomWidth) * 100;
    playerY = (nextY / roomHeight) * 100;

    saveGame();
}

function beginMovement(direction) {
    endMovement();

    if (isSitting) return;

    heldDirection = direction;
    movePlayer(direction);

    movementInterval = setInterval(() => {
        if (heldDirection && !isSitting) {
            movePlayer(heldDirection);
        }
    }, 75);
}

function endMovement() {
    heldDirection = null;
    clearInterval(movementInterval);
    movementInterval = null;
}

document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
            .includes(key)
    ) {
        event.preventDefault();
    }

    if (key === "arrowup") beginMovement("up");
    if (key === "arrowdown") beginMovement("down");
    if (key === "arrowleft") beginMovement("left");
    if (key === "arrowright") beginMovement("right");

    if (event.repeat) return;

    if (key === "e") toggleSitting();
    if (key === "a") openModal("shopModal");
    if (key === "z") openModal("characterModal");
});

document.addEventListener("keyup", event => {
    if (event.key.toLowerCase().startsWith("arrow")) {
        endMovement();
    }
});

window.addEventListener("blur", endMovement);

/* =====================================
   MOBILE CONTROLS
===================================== */

document.querySelectorAll("[data-direction]").forEach(button => {
    const direction = button.dataset.direction;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        beginMovement(direction);
    });

    button.addEventListener("pointerup", endMovement);
    button.addEventListener("pointercancel", endMovement);
    button.addEventListener("lostpointercapture", endMovement);
});

$("mobileA").addEventListener("click", toggleSitting);
$("mobileB").addEventListener("click", toggleSitting);

// X: three taps to open the shop.
let xTapCount = 0;
let xTapTimeout = null;

$("mobileX").addEventListener("click", () => {
    xTapCount++;
    clearTimeout(xTapTimeout);

    if (xTapCount >= 3) {
        xTapCount = 0;
        openModal("shopModal");
        return;
    }

    xTapTimeout = setTimeout(() => {
        xTapCount = 0;
    }, 700);
});

// Y: four taps to open character customisation.
let yTapCount = 0;
let yTapTimeout = null;

$("mobileY").addEventListener("click", () => {
    yTapCount++;
    clearTimeout(yTapTimeout);

    if (yTapCount >= 4) {
        yTapCount = 0;
        openModal("characterModal");
        return;
    }

    yTapTimeout = setTimeout(() => {
        yTapCount = 0;
    }, 700);
});

/* =====================================
   MODALS
===================================== */

function openModal(id) {
    $(id).classList.remove("hidden");
}

function closeModal(id) {
    $(id).classList.add("hidden");
}

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeModal(button.dataset.close);
    });
});

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            modal.classList.add("hidden");
        }
    });
});

$("shopButton").addEventListener("click", () => {
    renderShop();
    openModal("shopModal");
});

$("storageButton").addEventListener("click", () => {
    renderStorage();
    openModal("storageModal");
});

$("customiseButton").addEventListener("click", () => {
    openModal("characterModal");
});

$("whiteboardButton").addEventListener("click", () => {
    openModal("whiteboardModal");
});

$("softboardButton").addEventListener("click", () => {
    openModal("softboardModal");
});

/* =====================================
   CHARACTER CUSTOMISATION
===================================== */

document.querySelectorAll(".character-option").forEach(button => {
    button.addEventListener("click", () => {
        selectedCharacter = button.dataset.character;

        playerImage.src = `images/${selectedCharacter}.png`;

        player.classList.toggle(
            "cynthia",
            selectedCharacter === "Cynthia"
        );

        saveGame();
        updateDisplays();

        $("roomMessage").textContent =
            `${selectedCharacter} joined your Study Base!`;

        closeModal("characterModal");
    });
});

/* =====================================
   SHOP
===================================== */

function renderShop() {
    const grid = $("shopGrid");
    grid.innerHTML = "";

    shopItems.forEach(item => {
        const card = document.createElement("div");
        card.className = "shop-item";

        const preview = document.createElement("div");
        preview.className = "shop-preview";
        preview.textContent = item.emoji;

        const title = document.createElement("h3");
        title.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = `${item.price} coins`;

        const button = document.createElement("button");
        button.className = "main-button";
        button.textContent = "Buy";

        button.addEventListener("click", () => {
            buyItem(item);
        });

        card.append(preview, title, price, button);
        grid.appendChild(card);
    });

    $("shopCoinCount").textContent = coins;
}

function buyItem(item) {
    if (coins < item.price) {
        $("roomMessage").textContent = "Not enough coins yet!";
        return;
    }

    // Wall Art needs an image before the purchase is completed.
    if (item.id === "wallart") {
        pendingWallArtItem = item;
        $("wallArtUpload").value = "";
        $("wallArtUpload").click();
        return;
    }

    completePurchase(item);
}

function completePurchase(item, imageData = null) {
    if (coins < item.price) {
        $("roomMessage").textContent = "Not enough coins yet!";
        return;
    }

    coins -= item.price;
    itemCounter++;

    const newItem = {
        ...item,
        instanceId: "item_" + itemCounter,
        imageData: imageData
    };

    // New purchases go into storage first.
    storedItems.push(newItem);

    saveGame();
    updateDisplays();
    renderShop();
    renderStorage();

    $("roomMessage").textContent =
        `${item.name} purchased and added to storage!`;

    openModal("storageModal");
}

// Upload the picture chosen for Wall Art.
$("wallArtUpload").addEventListener("change", event => {
    const file = event.target.files[0];
    const item = pendingWallArtItem;

    pendingWallArtItem = null;

    if (!file || !item) return;

    if (!file.type.startsWith("image/")) {
        $("roomMessage").textContent = "Please choose an image file.";
        return;
    }

    // Limit the image size to help prevent local storage errors.
    if (file.size > 1.5 * 1024 * 1024) {
        $("roomMessage").textContent =
            "That picture is too large. Please choose an image under 1.5 MB.";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        completePurchase(item, reader.result);
    };

    reader.onerror = () => {
        $("roomMessage").textContent =
            "The picture could not be uploaded. Please try again.";
    };

    reader.readAsDataURL(file);
});

/* =====================================
   STORAGE
===================================== */

function renderStorage() {
    const grid = $("storageGrid");
    grid.innerHTML = "";

    if (storedItems.length === 0) {
        const empty = document.createElement("div");
        empty.className = "storage-empty";
        empty.textContent =
            "Your storage is empty. Buy some furniture from the shop!";
        grid.appendChild(empty);
        return;
    }

    storedItems.forEach(item => {
        const card = document.createElement("div");
        card.className = "storage-item";

        if (item.id === "wallart" && item.imageData) {
            const image = document.createElement("img");
            image.src = item.imageData;
            image.alt = "Your uploaded Wall Art";
            image.style.width = "100%";
            image.style.height = "100px";
            image.style.objectFit = "contain";
            card.appendChild(image);
        } else {
            const preview = document.createElement("div");
            preview.className = "shop-preview";
            preview.textContent = item.emoji;
            card.appendChild(preview);
        }

        const title = document.createElement("h3");
        title.textContent = item.name;

        const button = document.createElement("button");
        button.className = "main-button";
        button.textContent = "Place in Room";

        button.addEventListener("click", () => {
            placeStoredItem(item.instanceId);
        });

        card.append(title, button);
        grid.appendChild(card);
    });
}

function placeStoredItem(instanceId) {
    const index = storedItems.findIndex(
        item => item.instanceId === instanceId
    );

    if (index === -1) return;

    const item = storedItems.splice(index, 1)[0];

    placedItems.push(item);

    addPurchasedFurniture(item);

    saveGame();
    renderStorage();

    $("roomMessage").textContent =
        `${item.name} placed in your room!`;
}

function storeFurniture(instanceId) {
    const index = placedItems.findIndex(
        item => item.instanceId === instanceId
    );

    if (index === -1) return;

    const item = placedItems.splice(index, 1)[0];

    storedItems.push(item);

    const element = room.querySelector(
        `[data-instance="${instanceId}"]`
    );

    if (element) {
        element.remove();
    }

    delete furniturePositions[instanceId];

    saveGame();
    renderStorage();

    $("roomMessage").textContent =
        `${item.name} placed in storage!`;
}

/* =====================================
   ADD PURCHASED FURNITURE TO ROOM
===================================== */

function addPurchasedFurniture(item) {
    if (
        room.querySelector(
            `[data-instance="${item.instanceId}"]`
        )
    ) {
        return;
    }

    const element = document.createElement("div");

    element.className = "furniture purchased-furniture";
    element.dataset.instance = item.instanceId;

    element.style.width = item.width + "px";
    element.style.height = item.height + "px";

    element.style.left = "45%";
    element.style.top = "35%";

    element.style.display = "flex";
    element.style.alignItems = "center";
    element.style.justifyContent = "center";

    if (item.id === "wallart" && item.imageData) {
        const image = document.createElement("img");

        image.src = item.imageData;
        image.alt = "Uploaded Wall Art";

        element.appendChild(image);
    } else {
        const emoji = document.createElement("span");

        emoji.textContent = item.emoji;
        emoji.style.fontSize = "38px";
        emoji.style.pointerEvents = "none";

        element.appendChild(emoji);
    }

    const storeButton = document.createElement("button");

    storeButton.className = "store-item-button";
    storeButton.textContent = "×";
    storeButton.title = "Put this item in storage";
    storeButton.setAttribute("aria-label", "Put this item in storage");

    storeButton.addEventListener("pointerdown", event => {
        event.stopPropagation();
    });

    storeButton.addEventListener("click", event => {
        event.stopPropagation();
        storeFurniture(item.instanceId);
    });

    element.appendChild(storeButton);

    room.appendChild(element);

    makeFurnitureDraggable(element);
    applyFurniturePosition(element);
}

/* =====================================
   FURNITURE DRAGGING
===================================== */

function applyFurniturePosition(element) {
    const key = element.dataset.instance || element.dataset.item;
    const saved = furniturePositions[key];

    if (saved) {
        element.style.left = saved.left;
        element.style.top = saved.top;
        element.style.right = "auto";
    }
}

function makeFurnitureDraggable(element) {
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let dragging = false;

    element.addEventListener("pointerdown", event => {
        if (event.target.closest("button")) return;

        dragging = true;
        element.setPointerCapture(event.pointerId);

        const roomRect = room.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();

        startX = event.clientX;
        startY = event.clientY;

        initialLeft = elementRect.left - roomRect.left;
        initialTop = elementRect.top - roomRect.top;

        element.style.left = initialLeft + "px";
        element.style.top = initialTop + "px";
        element.style.right = "auto";

        event.preventDefault();
    });

    element.addEventListener("pointermove", event => {
        if (!dragging) return;

        const maxLeft = room.clientWidth - element.offsetWidth;
        const maxTop = room.clientHeight - element.offsetHeight;

        const nextLeft = Math.max(
            0,
            Math.min(
                maxLeft,
                initialLeft + event.clientX - startX
            )
        );

        const nextTop = Math.max(
            0,
            Math.min(
                maxTop,
                initialTop + event.clientY - startY
            )
        );

        element.style.left = nextLeft + "px";
        element.style.top = nextTop + "px";
    });

    function stopDragging() {
        if (!dragging) return;

        dragging = false;

        const key = element.dataset.instance || element.dataset.item;

        furniturePositions[key] = {
            left: element.style.left,
            top: element.style.top
        };

        saveGame();
    }

    element.addEventListener("pointerup", stopDragging);
    element.addEventListener("pointercancel", stopDragging);
}

function setupFurniture() {
    document.querySelectorAll(
        ".furniture:not(.purchased-furniture)"
    ).forEach(element => {
        makeFurnitureDraggable(element);
        applyFurniturePosition(element);
    });

    placedItems.forEach(addPurchasedFurniture);

    renderStorage();
}

/* =====================================
   WHITEBOARD AND SOFT BOARD
===================================== */

function setupBoards() {
    $("whiteboardText").value = whiteboardNotes;
    $("softboardText").value = softboardNotes;
}

$("saveWhiteboard").addEventListener("click", () => {
    whiteboardNotes = $("whiteboardText").value;

    saveGame();
    closeModal("whiteboardModal");

    $("roomMessage").textContent = "Whiteboard notes saved!";
});

$("saveSoftboard").addEventListener("click", () => {
    softboardNotes = $("softboardText").value;

    saveGame();
    closeModal("softboardModal");

    $("roomMessage").textContent = "Soft board notes saved!";
});

/* =====================================
   BASE NAME
===================================== */

function loadBaseName() {
    const name =
        localStorage.getItem(BASE_NAME_KEY) || "Study Base";

    $("displayBaseName").textContent = name;
    $("baseNameInput").value = name;
    $("renameInput").value = name;
}

function saveBaseName() {
    const name = $("baseNameInput").value.trim();

    if (!name) return;

    localStorage.setItem(BASE_NAME_KEY, name);
    loadBaseName();

    $("roomMessage").textContent = "Your base has a new name!";
}

$("saveBaseName").addEventListener("click", saveBaseName);

$("renameButton").addEventListener("click", () => {
    $("renameInput").value =
        $("displayBaseName").textContent;

    openModal("renameModal");
});

$("confirmRename").addEventListener("click", () => {
    const name = $("renameInput").value.trim();

    if (!name) return;

    localStorage.setItem(BASE_NAME_KEY, name);

    loadBaseName();
    closeModal("renameModal");

    $("roomMessage").textContent = "Base renamed!";
});

/* =====================================
   SUBJECT SELECTOR
===================================== */

$("subjectSelect").addEventListener("change", event => {
    selectedSubject = event.target.value;
    saveGame();
});

/* =====================================
   SUBJECT STATISTICS TOGGLE
===================================== */

$("toggleSubjectStats").addEventListener("click", () => {
    const container = $("subjectStatsContainer");

    container.classList.toggle("hidden");

    $("toggleSubjectStats").textContent =
        container.classList.contains("hidden")
            ? "See per subject"
            : "Hide per subject";
});

/* =====================================
   INITIALISE
===================================== */

function initialiseGame() {
    loadGame();
    loadBaseName();

    player.classList.toggle(
        "cynthia",
        selectedCharacter === "Cynthia"
    );

    const roomWidth = room.clientWidth;
    const roomHeight = room.clientHeight;

    player.style.left =
        (playerX / 100 * roomWidth) + "px";

    player.style.top =
        (playerY / 100 * roomHeight) + "px";

    setupFurniture();
    setupBoards();
    renderShop();
    updateDisplays();

    if (timerRunning && timerEndTime) {
        if (remainingTime > 0) {
            startTimerLoop();
        } else {
            completeSession();
        }
    } else {
        timerRunning = false;
        isSitting = false;
        updateTimerDisplay();
    }

    saveGame();
}

window.addEventListener("load", initialiseGame);

window.addEventListener("beforeunload", () => {
    if (timerRunning && timerEndTime) {
        remainingTime = Math.max(
            0,
            timerEndTime - Date.now()
        );
    }

    saveGame();
});

window.addEventListener("resize", () => {
    if (isSitting) return;

    const maxX = Math.max(
        0,
        room.clientWidth - player.offsetWidth
    );

    const maxY = Math.max(
        0,
        room.clientHeight - player.offsetHeight
    );

    const x = Math.min(player.offsetLeft, maxX);
    const y = Math.min(player.offsetTop, maxY);

    player.style.left = x + "px";
    player.style.top = y + "px";

    playerX = room.clientWidth
        ? x / room.clientWidth * 100
        : 43;

    playerY = room.clientHeight
        ? y / room.clientHeight * 100
        : 55;

    saveGame();
});