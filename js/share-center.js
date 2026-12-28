(() => {
    "use strict";

    const KEYS = {
        memories: "my2026Memories",
        wishes: "timeCapsule2027Wishes",
        letter: "timeCapsule2027FutureLetter",
        answers: "timeCapsule2026MemoryAnswers",
        friendWishes: "timeCapsuleFriendWishes"
    };

    const $ = (id) => document.getElementById(id);
    const exportButton = $("exportCapsuleBackup");
    const importInput = $("importCapsuleBackup");
    const urlInput = $("capsuleShareUrl");
    const copyButton = $("copyCapsuleLink");
    const message = $("shareCenterMessage");
    if (!exportButton || !importInput || !urlInput || !copyButton || !message) return;

    urlInput.value = window.location.href;

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (error) {
            throw new Error("读取本地数据失败（" + key + "）。请先检查浏览器数据。");
        }
    }

    function downloadJSON(data, filename) {
        const blob = new Blob(
            [JSON.stringify(data, null, 2)],
            { type: "application/json;charset=utf-8" }
        );
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.classList.toggle("is-error", isError);
    }

    exportButton.addEventListener("click", () => {
        try {
            const backup = {
                app: "Our Little Time Capsule",
                backupVersion: 1,
                exportedAt: new Date().toISOString(),
                note: "照片墙原始图片不包含在此 JSON 文件中。",
                data: {
                    memories: readJSON(KEYS.memories, []),
                    wishes: readJSON(KEYS.wishes, []),
                    letter: readJSON(KEYS.letter, null),
                    answers: readJSON(KEYS.answers, []),
                    friendWishes: readJSON(KEYS.friendWishes, [])
                }
            };
            downloadJSON(backup, "Our-Little-Time-Capsule-完整数据备份.json");
            showMessage("备份文件已生成。请妥善保存它！");
        } catch (error) {
            showMessage(error.message, true);
        }
    });

    function mergeById(current, incoming) {
        const map = new Map();
        current.forEach(item => {
            if (item && item.id !== undefined) map.set(String(item.id), item);
        });
        incoming.forEach(item => {
            if (item && item.id !== undefined && !map.has(String(item.id))) {
                map.set(String(item.id), item);
            }
        });
        return Array.from(map.values());
    }

    importInput.addEventListener("change", async () => {
        const file = importInput.files && importInput.files[0];
        if (!file) return;

        try {
            const backup = JSON.parse(await file.text());
            if (!backup || backup.app !== "Our Little Time Capsule" ||
                !backup.data || typeof backup.data !== "object") {
                throw new Error("这不是有效的时间胶囊备份文件。");
            }

            const incoming = backup.data;
            const arrayKeys = ["memories", "wishes", "answers", "friendWishes"];
            for (const key of arrayKeys) {
                if (incoming[key] !== undefined && !Array.isArray(incoming[key])) {
                    throw new Error("备份中的 " + key + " 数据格式不正确，未导入。");
                }
            }
            if (incoming.letter !== undefined && incoming.letter !== null &&
                (typeof incoming.letter.text !== "string" ||
                 typeof incoming.letter.unlockDate !== "string")) {
                throw new Error("未来的信数据格式不正确，未导入。");
            }

            const summary = [
                `年度记录：${(incoming.memories || []).length} 条`,
                `新年愿望：${(incoming.wishes || []).length} 条`,
                `记忆问答：${(incoming.answers || []).length} 条`,
                `好友祝福：${(incoming.friendWishes || []).length} 条`,
                `未来的信：${incoming.letter ? "1 封" : "无"}`
            ].join("\\n");

            if (!window.confirm("即将导入以下数据：\\n\\n" + summary +
                "\\n\\n导入会合并列表并跳过重复 ID，不会清空当前数据。是否继续？")) {
                return;
            }

            const current = {
                memories: readJSON(KEYS.memories, []),
                wishes: readJSON(KEYS.wishes, []),
                letter: readJSON(KEYS.letter, null),
                answers: readJSON(KEYS.answers, []),
                friendWishes: readJSON(KEYS.friendWishes, [])
            };

            const merged = {
                memories: mergeById(current.memories, incoming.memories || []),
                wishes: mergeById(current.wishes, incoming.wishes || []),
                answers: mergeById(
                    current.answers.map(item => ({ ...item, id: String(item.questionIndex) })),
                    (incoming.answers || []).map(item => ({ ...item, id: String(item.questionIndex) }))
                ).map(({ id, ...item }) => item),
                friendWishes: mergeById(current.friendWishes, incoming.friendWishes || []),
                letter: current.letter
            };

            if (incoming.letter) {
                if (!current.letter ||
                    window.confirm("备份中包含未来的信。是否用备份中的信替换当前信件？")) {
                    merged.letter = incoming.letter;
                }
            }

            // 先备份当前值；若某项写入失败，尽量恢复所有原值。
            const oldValues = {};
            Object.values(KEYS).forEach(key => oldValues[key] = localStorage.getItem(key));
            try {
                localStorage.setItem(KEYS.memories, JSON.stringify(merged.memories));
                localStorage.setItem(KEYS.wishes, JSON.stringify(merged.wishes));
                localStorage.setItem(KEYS.answers, JSON.stringify(merged.answers));
                localStorage.setItem(KEYS.friendWishes, JSON.stringify(merged.friendWishes));
                if (merged.letter) localStorage.setItem(KEYS.letter, JSON.stringify(merged.letter));
            } catch (writeError) {
                Object.entries(oldValues).forEach(([key, value]) => {
                    if (value === null) localStorage.removeItem(key);
                    else localStorage.setItem(key, value);
                });
                throw new Error("浏览器存储空间不足，导入未能完成；已尝试恢复导入前的数据。");
            }

            showMessage("导入完成！请刷新页面，让各个模块重新读取数据。");
        } catch (error) {
            showMessage("导入失败：" + error.message, true);
        } finally {
            importInput.value = "";
        }
    });

    copyButton.addEventListener("click", async () => {
        const value = window.location.href;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(value);
            } else {
                urlInput.focus();
                urlInput.select();
                const copied = document.execCommand("copy");
                if (!copied) throw new Error("复制功能不可用");
            }
            showMessage("网页链接已复制，可以发给朋友了。");
        } catch (error) {
            urlInput.focus();
            urlInput.select();
            showMessage("自动复制暂不可用，链接已选中，请按 Ctrl+C 复制。", true);
        }
    });
})();
