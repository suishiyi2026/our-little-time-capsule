(() => {
    "use strict";

    const WISH_KEY = "timeCapsule2027Wishes";
    const LETTER_KEY = "timeCapsule2027FutureLetter";
    const BACKUP_VERSION = 1;

    const $ = (id) => document.getElementById(id);
    const wishForm = $("wishForm");
    if (!wishForm) return;

    let wishes = readJSON(WISH_KEY, []);
    let letter = readJSON(LETTER_KEY, null);
    let currentFilter = "all";

    function readJSON(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value ?? fallback;
        } catch (error) {
            console.warn("本地数据读取失败：", key, error);
            return fallback;
        }
    }

    function saveJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("本地保存失败：", error);
            return false;
        }
    }

    function makeId() {
        return (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : "wish-" + Date.now() + "-" + Math.random().toString(16).slice(2);
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, (char) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#39;"
        })[char]);
    }

    function showWishMessage(message, isError = false) {
        const node = $("wishMessage");
        node.textContent = message;
        node.classList.toggle("is-error", isError);
    }

    function resetWishForm() {
        wishForm.reset();
        $("editingWishId").value = "";
        $("wishFormTitle").textContent = "写下一件想实现的事";
        $("saveWishButton").textContent = "＋ 收藏这份愿望";
        $("cancelWishEdit").hidden = true;
    }

    function renderWishes() {
        const list = $("wishList");
        const filtered = wishes.filter((wish) => {
            if (currentFilter === "active") return !wish.done;
            if (currentFilter === "done") return wish.done;
            return true;
        });

        $("wishCount").textContent = `${wishes.length} 份愿望 · 已完成 ${wishes.filter(w => w.done).length} 份`;

        document.querySelectorAll("[data-wish-filter]").forEach((button) => {
            button.classList.toggle("active", button.dataset.wishFilter === currentFilter);
        });

        if (!filtered.length) {
            list.innerHTML = '<p class="wish-empty">这个分类下还没有愿望。</p>';
            return;
        }

        list.innerHTML = filtered.map((wish) => `
            <article class="wish-card ${wish.done ? "is-done" : ""}" data-id="${escapeHTML(wish.id)}">
                <div class="wish-card-main">
                    <label class="wish-done-label">
                        <input type="checkbox" data-action="toggle" ${wish.done ? "checked" : ""}>
                        <span class="wish-checkmark" aria-hidden="true"></span>
                        <span class="wish-card-text">${escapeHTML(wish.text)}</span>
                    </label>
                    ${wish.targetDate ? `<p class="wish-target-date">希望完成：${escapeHTML(wish.targetDate)}</p>` : ""}
                </div>
                <div class="wish-card-actions">
                    <button type="button" data-action="edit">修改</button>
                    <button type="button" data-action="delete" class="wish-delete">删除</button>
                </div>
            </article>
        `).join("");
    }

    wishForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const text = $("wishText").value.trim();
        const targetDate = $("wishDate").value;
        if (!text) {
            showWishMessage("先写下一件愿望吧。", true);
            return;
        }

        const editingId = $("editingWishId").value;
        if (editingId) {
            wishes = wishes.map((wish) => wish.id === editingId
                ? { ...wish, text, targetDate, updatedAt: new Date().toISOString() }
                : wish);
            showWishMessage("愿望已更新。");
        } else {
            wishes.unshift({
                id: makeId(),
                text,
                targetDate,
                done: false,
                createdAt: new Date().toISOString()
            });
            showWishMessage("愿望已收藏，刷新页面也会保留。");
        }

        if (!saveJSON(WISH_KEY, wishes)) {
            showWishMessage("浏览器存储空间不足或不可用，请先导出备份并检查浏览器设置。", true);
        }
        resetWishForm();
        renderWishes();
    });

    $("cancelWishEdit").addEventListener("click", resetWishForm);

    $("wishList").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const card = button.closest(".wish-card");
        const id = card?.dataset.id;
        const wish = wishes.find((item) => item.id === id);
        if (!wish) return;

        if (button.dataset.action === "edit") {
            $("wishText").value = wish.text;
            $("wishDate").value = wish.targetDate || "";
            $("editingWishId").value = wish.id;
            $("wishFormTitle").textContent = "修改这份愿望";
            $("saveWishButton").textContent = "保存修改";
            $("cancelWishEdit").hidden = false;
            $("wishText").focus();
            $("wishWall").scrollIntoView({ behavior: "smooth", block: "start" });
        }

        if (button.dataset.action === "delete") {
            if (!window.confirm("确定删除这条愿望吗？此操作无法撤销。")) return;
            wishes = wishes.filter((item) => item.id !== id);
            saveJSON(WISH_KEY, wishes);
            renderWishes();
            showWishMessage("愿望已删除。");
        }
    });

    $("wishList").addEventListener("change", (event) => {
        if (!event.target.matches('input[data-action="toggle"]')) return;
        const card = event.target.closest(".wish-card");
        const wish = wishes.find((item) => item.id === card?.dataset.id);
        if (!wish) return;
        wish.done = event.target.checked;
        wish.updatedAt = new Date().toISOString();
        saveJSON(WISH_KEY, wishes);
        renderWishes();
    });

    document.querySelectorAll("[data-wish-filter]").forEach((button) => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.wishFilter;
            renderWishes();
        });
    });

    function renderLetter() {
        const status = $("futureLetterStatus");
        const unlocked = $("unlockedLetter");
        unlocked.hidden = true;
        unlocked.textContent = "";

        if (!letter) {
            status.textContent = "还没有封存信件。";
            return;
        }

        const today = new Date();
        const localToday = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");
        const canOpen = localToday >= letter.unlockDate;

        status.textContent = canOpen
            ? `这封信已于 ${letter.unlockDate} 解锁。`
            : `信件已封存，将在 ${letter.unlockDate} 解锁。`;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "删除这封信";
        deleteButton.className = "delete-future-letter";
        deleteButton.addEventListener("click", () => {
            if (!window.confirm("确定删除这封未来的信吗？删除后无法恢复。")) return;
            letter = null;
            localStorage.removeItem(LETTER_KEY);
            $("futureLetterForm").reset();
            $("letterMessage").textContent = "这封信已删除。";
            renderLetter();
        });
        status.appendChild(deleteButton);

        if (canOpen) {
            unlocked.hidden = false;
            const heading = document.createElement("h4");
            heading.textContent = "写给未来的自己";
            const body = document.createElement("p");
            body.textContent = letter.text;
            const date = document.createElement("small");
            date.textContent = `封存日期：${letter.savedAt.slice(0, 10)} · 解锁日期：${letter.unlockDate}`;
            unlocked.replaceChildren(heading, body, date);
        }
    }

    $("futureLetterForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const text = $("letterText").value.trim();
        const unlockDate = $("letterUnlockDate").value;
        if (!text || !unlockDate) {
            $("letterMessage").textContent = "请填写信件内容和解锁日期。";
            return;
        }
        letter = { text, unlockDate, savedAt: new Date().toISOString() };
        if (saveJSON(LETTER_KEY, letter)) {
            $("letterMessage").textContent = "信件已封存。到设定日期后，这台设备上的页面就能打开它。";
            renderLetter();
        } else {
            $("letterMessage").textContent = "保存失败，请检查浏览器存储空间。";
        }
    });

    $("exportWishData").addEventListener("click", () => {
        const backup = {
            app: "Our Little Time Capsule",
            version: BACKUP_VERSION,
            exportedAt: new Date().toISOString(),
            wishes,
            letter
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "新年愿望与未来信备份.json";
        link.click();
        URL.revokeObjectURL(url);
    });

    $("importWishData").addEventListener("change", async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const data = JSON.parse(await file.text());
            if (!data || !Array.isArray(data.wishes)) {
                throw new Error("备份文件格式不正确。");
            }
            const validWishes = data.wishes.filter((item) =>
                item && typeof item.text === "string" && typeof item.id === "string"
            );
            if (!window.confirm(`备份中有 ${validWishes.length} 条愿望。导入会与当前愿望合并，不会覆盖同 ID 的记录。继续吗？`)) {
                event.target.value = "";
                return;
            }
            const byId = new Map(wishes.map((item) => [item.id, item]));
            validWishes.forEach((item) => byId.set(item.id, item));
            wishes = Array.from(byId.values());
            saveJSON(WISH_KEY, wishes);

            if (data.letter && typeof data.letter.text === "string" && typeof data.letter.unlockDate === "string") {
                if (!letter || window.confirm("备份中还包含一封信件。是否用备份中的信件替换当前信件？")) {
                    letter = data.letter;
                    saveJSON(LETTER_KEY, letter);
                }
            }
            renderWishes();
            renderLetter();
            showWishMessage(`导入完成，已合并 ${validWishes.length} 条愿望。`);
        } catch (error) {
            $("wishMessage").textContent = "导入失败：" + error.message;
        } finally {
            event.target.value = "";
        }
    });

    renderWishes();
    renderLetter();
})();
