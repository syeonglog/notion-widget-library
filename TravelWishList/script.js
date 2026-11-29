
/* ========================================
   01. 기본 설정 및 데이터 불러오기
   ======================================== */

const STORAGE_KEY = "littlePostcards_travel_v1";

const $ = (id) => document.getElementById(id);

let currentType = "domestic";
let editingId = null;
let travels = loadTravels();

function loadTravels() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];

        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("데이터 불러오기 실패:", error);
        return [];
    }
}

function saveTravels() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(travels)
        );
    } catch (error) {
        console.error("데이터 저장 실패:", error);
    }
}

function createId() {
    if (window.crypto?.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString() +
        Math.random().toString(36).slice(2);
}


/* ========================================
   02. 국내 / 해외 탭 전환
   ======================================== */

const tabs = document.querySelectorAll(".tab");

tabs.forEach((tab) => {
    tab.addEventListener("click", () => {

        currentType = tab.dataset.type;

        updateTabs();
        render();

        document.querySelector(".travel-content").scrollTop = 0;
    });
});

function updateTabs() {
    tabs.forEach((tab) => {
        tab.classList.toggle(
            "active",
            tab.dataset.type === currentType
        );
    });
}


/* ========================================
   03. 여행지 목록 렌더링
   ======================================== */

function render() {

    const scrollArea =
        document.querySelector(".travel-content");

    const previousScroll = scrollArea.scrollTop;

    const filtered = travels.filter(
        (travel) => travel.type === currentType
    );

    const wishTravels = filtered.filter(
        (travel) => !travel.visited
    );

    const visitedTravels = filtered.filter(
        (travel) => travel.visited
    );

    $("wishCount").textContent =
        `${wishTravels.length} places`;

    $("visitedCount").textContent =
        `${visitedTravels.length} places`;

    renderList(
        $("wishList"),
        wishTravels,
        "가고 싶은 곳을 채워보세요 ♡"
    );

    renderList(
        $("visitedList"),
        visitedTravels,
        "아직 다녀온 곳이 없어요."
    );

    scrollArea.scrollTop = previousScroll;
}

function renderList(container, list, emptyText) {

    container.replaceChildren();

    if (list.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-message";
        empty.textContent = emptyText;

        container.appendChild(empty);

        return;
    }

    list.forEach((travel) => {
        container.appendChild(createCard(travel));
    });
}


/* ========================================
   04. 여행지 카드 생성
   ======================================== */

function createCard(travel) {

    const card = document.createElement("article");

    card.className = "travel-card";

    if (travel.visited) {
        card.classList.add("visited");
    }

    // 상단 영역
    const top = document.createElement("div");
    top.className = "card-top";

    // 이모지
    const emoji = document.createElement("span");

    emoji.className = "card-emoji";
    emoji.textContent = travel.emoji || "📍";

    // 방문 체크박스
    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.checked = travel.visited;

    checkbox.setAttribute(
        "aria-label",
        `${travel.name} 방문 여부`
    );

    checkbox.addEventListener("click", (event) => {
        event.stopPropagation();
    });

    checkbox.addEventListener("change", () => {

        travel.visited = checkbox.checked;

        saveTravels();
        render();
    });

    top.append(emoji, checkbox);

    // 여행지 이름
    const name = document.createElement("div");

    name.className = "card-name";
    name.textContent = travel.name;

    card.append(top, name);

    // 메모
    if (travel.memo) {

        const memo = document.createElement("div");

        memo.className = "card-memo";
        memo.textContent = travel.memo;

        card.appendChild(memo);
    }

    // 방문 날짜
    if (travel.visited && travel.date) {

        const date = document.createElement("div");

        date.className = "card-date";
        date.textContent = travel.date.replace(/-/g, ".");

        card.appendChild(date);
    }

    // 카드 클릭 시 수정
    card.addEventListener("click", () => {
        openEditModal(travel.id);
    });

    // 키보드 접근
    card.tabIndex = 0;

    card.addEventListener("keydown", (event) => {

        if (event.target !== card) return;

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openEditModal(travel.id);
        }
    });

    return card;
}


/* ========================================
   05. 모달 제어
   ======================================== */

const modal = $("travelModal");
const form = $("travelForm");

$("addBtn").addEventListener("click", openAddModal);

$("closeBtn").addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {

    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape" && !modal.hidden) {
        closeModal();
    }
});

function openAddModal() {

    editingId = null;

    form.reset();

    $("modalTitle").textContent = "Add a place";
    $("travelType").value = currentType;

    $("travelEmoji").value = "📍";

    $("deleteBtn").hidden = true;

    updateDateField();

    modal.hidden = false;

    $("travelName").focus();
}

function openEditModal(id) {

    const travel = travels.find(
        (item) => item.id === id
    );

    if (!travel) return;

    editingId = id;

    $("modalTitle").textContent = "Edit a place";

    $("travelType").value = travel.type;
    $("travelName").value = travel.name;
    $("travelEmoji").value = travel.emoji || "📍";
    $("travelMemo").value = travel.memo || "";

    $("travelVisited").checked = travel.visited;
    $("travelDate").value = travel.date || "";

    $("deleteBtn").hidden = false;

    updateDateField();

    modal.hidden = false;
}

function closeModal() {

    modal.hidden = true;

    editingId = null;

    form.reset();
}


/* ========================================
   06. 방문 날짜 입력
   ======================================== */

$("travelVisited").addEventListener(
    "change",
    updateDateField
);

function updateDateField() {

    $("dateField").hidden =
        !$("travelVisited").checked;
}


/* ========================================
   07. 여행지 추가 및 수정
   ======================================== */

form.addEventListener("submit", (event) => {

    event.preventDefault();

    const name = $("travelName").value.trim();

    if (!name) {
        $("travelName").focus();
        return;
    }

    const travelData = {

        type: $("travelType").value,

        name: name,

        emoji:
            $("travelEmoji").value.trim() || "📍",

        memo:
            $("travelMemo").value.trim(),

        visited:
            $("travelVisited").checked,

        date:
            $("travelDate").value
    };

    if (editingId !== null) {

        const index = travels.findIndex(
            (travel) => travel.id === editingId
        );

        if (index !== -1) {

            travels[index] = {
                ...travels[index],
                ...travelData
            };
        }

    } else {

        travels.push({
            id: createId(),
            ...travelData
        });
    }

    currentType = travelData.type;

    saveTravels();

    closeModal();

    updateTabs();
    render();
});


/* ========================================
   08. 여행지 삭제
   ======================================== */

$("deleteBtn").addEventListener("click", () => {

    if (editingId === null) return;

    travels = travels.filter(
        (travel) => travel.id !== editingId
    );

    saveTravels();

    closeModal();

    render();
});


/* ========================================
   09. 초기 실행
   ======================================== */

updateTabs();
render();
