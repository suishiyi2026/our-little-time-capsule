
// =======================================
// MY 2026 年度生活档案
// 功能：添加、编辑、删除、分类筛选、自动统计、本地保存
// =======================================

// 1. 定义所有记录分类及填写项目
const memoryCategories = {
    books: {
        name: "读过的书",
        fields: [
            { key: "title", label: "书名", required: true },
            { key: "author", label: "作者" },
            { key: "rating", label: "评分（1-10）" },
            { key: "feeling", label: "一句话感受" }
        ]
    },
    movies: {
        name: "看过的电影",
        fields: [
            { key: "title", label: "片名", required: true },
            { key: "director", label: "导演" },
            { key: "rating", label: "评分（1-10）" },
            { key: "feeling", label: "最打动你的地方" }
        ]
    },
    shows: {
        name: "追过的剧或综艺",
        fields: [
            { key: "title", label: "剧名或综艺名", required: true },
            { key: "date", label: "看完时间" },
            { key: "rating", label: "推荐指数（1-10）" },
            { key: "feeling", label: "观后感" }
        ]
    },
    music: {
        name: "听过的音乐",
        fields: [
            { key: "title", label: "歌曲或专辑名称", required: true },
            { key: "artist", label: "歌手" },
            { key: "feeling", label: "为什么喜欢它" }
        ]
    },
    games: {
        name: "玩过的游戏",
        fields: [
            { key: "title", label: "游戏名称", required: true },
            { key: "status", label: "通关情况或进度" },
            { key: "duration", label: "游玩时长" },
            { key: "feeling", label: "游玩评价" }
        ]
    },
    events: {
        name: "演出与展览",
        fields: [
            { key: "title", label: "演出或展览名称", required: true },
            { key: "date", label: "参加时间" },
            { key: "place", label: "地点" },
            { key: "feeling", label: "印象最深的部分" }
        ]
    },
    places: {
        name: "去过的地方",
        fields: [
            { key: "title", label: "城市或景点名称", required: true },
            { key: "date", label: "旅行时间" },
            { key: "feeling", label: "旅行记忆" }
        ]
    },
    food: {
        name: "吃过的美食",
        fields: [
            { key: "title", label: "餐厅、小吃或菜品", required: true },
            { key: "place", label: "地点" },
            { key: "feeling", label: "味道和感受" }
        ]
    },
    photos: {
        name: "拍过的照片",
        fields: [
            { key: "title", label: "照片名称", required: true },
            { key: "date", label: "拍摄时间" },
            { key: "feeling", label: "照片背后的故事" }
        ]
    },
    habits: {
        name: "坚持过的小事",
        fields: [
            { key: "title", label: "坚持的事情", required: true },
            { key: "duration", label: "坚持了多久" },
            { key: "feeling", label: "它带来的变化" }
        ]
    },
    skills: {
        name: "学会的技能",
        fields: [
            { key: "title", label: "技能名称", required: true },
            { key: "date", label: "学会时间" },
            { key: "feeling", label: "学习过程或感受" }
        ]
    },
    people: {
        name: "认识的人",
        fields: [
            { key: "title", label: "人物称呼或代号", required: true },
            { key: "date", label: "认识时间" },
            { key: "feeling", label: "珍贵的相处或对话" }
        ]
    },
    moments: {
        name: "难忘的瞬间",
        fields: [
            { key: "title", label: "给这件事起个标题", required: true },
            { key: "date", label: "发生时间" },
            { key: "feeling", label: "记录这段回忆" }
        ]
    },
    review: {
        name: "年度评价",
        fields: [
            { key: "title", label: "年度关键词", required: true },
            { key: "rating", label: "给这一年打分（1-10）" },
            { key: "regret", label: "今年的遗憾" },
            { key: "gain", label: "今年的收获" },
            { key: "goal", label: "下一年的小目标" }
        ]
    },
    other: {
        name: "其他记录",
        fields: [
            { key: "title", label: "记录标题", required: true },
            { key: "date", label: "时间" },
            { key: "feeling", label: "详细内容" }
        ]
    }
};

// 2. 获取 HTML 页面元素
const categorySelect = document.getElementById("memoryCategory");
const fieldsContainer = document.getElementById("memoryFields");
const memoryList = document.getElementById("memoryList");
const memoryFilters = document.getElementById("memoryFilters");
const memoryMessage = document.getElementById("memoryMessage");
const editingMemoryId = document.getElementById("editingMemoryId");

// 3. 从浏览器读取以前保存的记录
let memories = [];

try {
    memories = JSON.parse(
        localStorage.getItem("my2026Memories") || "[]"
    );

    if (!Array.isArray(memories)) {
        memories = [];
    }
} catch (error) {
    memories = [];
    console.error("读取记录失败：", error);
}

let currentFilter = "all";

// 4. 根据分类动态生成填写项目
function renderFields() {
    const category = categorySelect.value;
    const config = memoryCategories[category];

    fieldsContainer.innerHTML = "";

    if (!config) return;

    config.fields.forEach(field => {
        const wrapper = document.createElement("div");
        wrapper.className = "memory-field";

        const label = document.createElement("label");
        label.textContent = field.label;

        const input = document.createElement("textarea");
        input.name = field.key;
        input.rows = 2;
        input.placeholder = "在这里写下你的记录……";
        input.required = Boolean(field.required);

        wrapper.appendChild(label);
        wrapper.appendChild(input);
        fieldsContainer.appendChild(wrapper);
    });
}

// 5. 保存数据到浏览器
function saveMemoriesToStorage() {
    try {
        localStorage.setItem(
            "my2026Memories",
            JSON.stringify(memories)
        );
    } catch (error) {
        showMessage("保存失败，请检查浏览器存储空间。");
        console.error("保存失败：", error);
    }
}

// 6. 显示操作提示
function showMessage(message) {
    memoryMessage.textContent = message;
}

// 7. 更新年度统计数字
function updateStats() {
    document.getElementById("totalRecords").textContent =
        memories.length;

    document.getElementById("totalBooks").textContent =
        memories.filter(item => item.category === "books").length;

    document.getElementById("totalMovies").textContent =
        memories.filter(item => item.category === "movies").length;

    document.getElementById("totalPlaces").textContent =
        memories.filter(item => item.category === "places").length;
}

// 8. 生成分类筛选按钮
function renderFilters() {
    memoryFilters.innerHTML = "";

    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.textContent = "全部";
    allButton.addEventListener("click", () => {
        filterMemories("all");
    });

    memoryFilters.appendChild(allButton);

    Object.entries(memoryCategories).forEach(([key, value]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = value.name;

        button.addEventListener("click", () => {
            filterMemories(key);
        });

        memoryFilters.appendChild(button);
    });
}

// 9. 筛选记录
function filterMemories(category) {
    currentFilter = category;
    renderMemories();
}

// 10. 显示记录列表
function renderMemories() {
    memoryList.innerHTML = "";

    const visibleMemories = currentFilter === "all"
        ? memories
        : memories.filter(item => item.category === currentFilter);

    if (visibleMemories.length === 0) {
        memoryList.textContent =
            "这里还没有记录，添加第一段回忆吧。";
        updateStats();
        return;
    }

    visibleMemories.forEach(memory => {
        const card = document.createElement("div");
        card.className = "memory-card";

        const title = document.createElement("h3");
        title.textContent = memory.data.title || "未命名记录";

        const category = document.createElement("p");
        category.textContent =
            memoryCategories[memory.category]?.name || "其他记录";

        card.appendChild(title);
        card.appendChild(category);

        Object.entries(memory.data).forEach(([key, value]) => {
            if (key === "title" || !value) return;

            const line = document.createElement("p");
            line.textContent = value;
            card.appendChild(line);
        });

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "编辑";
        editButton.addEventListener("click", () => {
            editMemory(memory.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "删除";
        deleteButton.addEventListener("click", () => {
            deleteMemory(memory.id);
        });

        card.appendChild(editButton);
        card.appendChild(deleteButton);

        memoryList.appendChild(card);
    });

    updateStats();
}

// 11. 保存新记录或修改记录
function saveMemory() {
    const category = categorySelect.value;
    const config = memoryCategories[category];

    if (!config) {
        showMessage("请选择正确的记录分类。");
        return;
    }

    const data = {};

    config.fields.forEach(field => {
        const input = fieldsContainer.querySelector(
            `[name="${field.key}"]`
        );

        data[field.key] = input ? input.value.trim() : "";
    });

    if (!data.title) {
        showMessage("请先填写标题！");
        return;
    }

    const id = editingMemoryId.value;

    if (id) {
        const index = memories.findIndex(
            item => String(item.id) === id
        );

        if (index !== -1) {
            memories[index] = {
                id: id,
                category: category,
                data: data
            };
        }

        showMessage("修改成功！");
    } else {
        memories.push({
            id: Date.now().toString(),
            category: category,
            data: data
        });

        showMessage("这段回忆已经收藏成功！");
    }

    saveMemoriesToStorage();

    editingMemoryId.value = "";
    currentFilter = "all";

    resetMemoryForm();
    renderFilters();
    renderMemories();
}

// 12. 编辑记录
function editMemory(id) {
    const memory = memories.find(
        item => String(item.id) === String(id)
    );

    if (!memory) return;

    categorySelect.value = memory.category;
    renderFields();

    editingMemoryId.value = String(memory.id);

    Object.entries(memory.data).forEach(([key, value]) => {
        const input = fieldsContainer.querySelector(
            `[name="${key}"]`
        );

        if (input) {
            input.value = value;
        }
    });

    document.getElementById("saveMemoryButton").textContent =
        "保存修改";

    document.getElementById("cancelEditButton").hidden = false;

    showMessage("正在修改这条记录。");

    document.getElementById("memories").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// 13. 删除记录
function deleteMemory(id) {
    const confirmed = confirm("确定要删除这段回忆吗？");

    if (!confirmed) return;

    memories = memories.filter(
        item => String(item.id) !== String(id)
    );

    saveMemoriesToStorage();
    renderMemories();

    showMessage("记录已删除。");
}

// 14. 重置表单
function resetMemoryForm() {
    renderFields();

    document.getElementById("saveMemoryButton").textContent =
        "+ 收藏这段回忆";

    document.getElementById("cancelEditButton").hidden = true;
}

// 15. 取消修改
function cancelMemoryEdit() {
    editingMemoryId.value = "";
    resetMemoryForm();
    showMessage("已取消修改。");
}

// 16. 切换记录分类时，清空填写区域
categorySelect.addEventListener("change", function() {
    editingMemoryId.value = "";
    resetMemoryForm();
    showMessage("");
});

// 17. 页面启动时执行
renderFields();
renderFilters();
renderMemories();

console.log("年度生活档案加载成功！");

// =======================================
// 18. 年度记录导出与导入功能
// =======================================

// 创建备份操作区域
const memoryBackupArea = document.createElement("div");
memoryBackupArea.className = "memory-backup-area";
memoryBackupArea.style.cssText = `
    margin-top: 20px;
    padding: 18px;
    border: 1px solid rgba(212, 175, 55, 0.5);
    border-radius: 12px;
    text-align: center;
`;

const backupTitle = document.createElement("h3");
backupTitle.textContent = "年度记录备份与恢复";

const exportButton = document.createElement("button");
exportButton.type = "button";
exportButton.textContent = "导出年度记录";

const importButton = document.createElement("button");
importButton.type = "button";
importButton.textContent = "导入年度记录";

const importInput = document.createElement("input");
importInput.type = "file";
importInput.accept = ".json,application/json";
importInput.hidden = true;

const backupTip = document.createElement("p");
backupTip.textContent = "可以将记录备份到文件，也可以从备份文件恢复。";
backupTip.style.marginTop = "10px";

memoryBackupArea.append(
    backupTitle,
    exportButton,
    importButton,
    importInput,
    backupTip
);

// 放在年度档案编辑区域之后
const memoryEditor = document.querySelector(".memory-editor");
if (memoryEditor) {
    memoryEditor.after(memoryBackupArea);
}

// 导出记录
exportButton.addEventListener("click", () => {
    const backupData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        memories: memories
    };

    const blob = new Blob(
        [JSON.stringify(backupData, null, 2)],
        { type: "application/json;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "2026年度生活记录备份.json";
    link.click();

    URL.revokeObjectURL(url);
    showMessage("年度记录备份文件已导出！");
});

// 点击导入按钮，选择备份文件
importButton.addEventListener("click", () => {
    importInput.click();
});

// 导入记录
importInput.addEventListener("change", async () => {
    const file = importInput.files[0];
    if (!file) return;

    try {
        const text = await file.text();
        const backupData = JSON.parse(text);

        const importedMemories = Array.isArray(backupData)
            ? backupData
            : backupData.memories;

        if (!Array.isArray(importedMemories)) {
            throw new Error("备份文件格式不正确。");
        }

        const validCategories = Object.keys(memoryCategories);

        const validMemories = importedMemories.filter(item =>
            item &&
            item.id !== undefined &&
            validCategories.includes(item.category) &&
            item.data &&
            typeof item.data === "object" &&
            typeof item.data.title === "string"
        );

        if (validMemories.length !== importedMemories.length) {
            throw new Error("文件中存在格式不正确的记录，未导入。");
        }

        const confirmed = confirm(
            `备份文件中有 ${validMemories.length} 条记录。\n` +
            `当前浏览器有 ${memories.length} 条记录。\n\n` +
            "导入会合并记录，不会删除当前记录。是否继续？"
        );

        if (!confirmed) return;

        const existingIds = new Set(
            memories.map(item => String(item.id))
        );

        const newMemories = validMemories.filter(
            item => !existingIds.has(String(item.id))
        );

        memories = [...memories, ...newMemories];

        saveMemoriesToStorage();
        currentFilter = "all";
        editingMemoryId.value = "";

        resetMemoryForm();
        renderFilters();
        renderMemories();

        showMessage(
            `导入完成！新增 ${newMemories.length} 条记录，` +
            `跳过重复记录 ${validMemories.length - newMemories.length} 条。`
        );

    } catch (error) {
        alert("导入失败：" + error.message);
        console.error("年度记录导入失败：", error);
    } finally {
        importInput.value = "";
    }
});

