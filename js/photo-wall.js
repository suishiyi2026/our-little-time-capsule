// =======================================
// MY 2026 照片墙
// 功能：上传、展示、编辑、删除、本地保存
// 使用 IndexedDB 保存照片
// =======================================

const PHOTO_DB_NAME = "My2026PhotoWall";
const PHOTO_STORE_NAME = "photos";

let photoDB = null;
let previewURL = null;

// 获取页面元素
const photoForm = document.getElementById("photoForm");
const photoFile = document.getElementById("photoFile");
const photoTitle = document.getElementById("photoTitle");
const photoDate = document.getElementById("photoDate");
const photoStory = document.getElementById("photoStory");
const photoPreview = document.getElementById("photoPreview");
const photoGallery = document.getElementById("photoGallery");
const photoMessage = document.getElementById("photoMessage");
const editingPhotoId = document.getElementById("editingPhotoId");
const savePhotoButton = document.getElementById("savePhotoButton");
const cancelPhotoEdit = document.getElementById("cancelPhotoEdit");
const photoEditorTitle = document.getElementById("photoEditorTitle");

// 打开浏览器数据库
function openPhotoDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(PHOTO_DB_NAME, 1);

        request.onupgradeneeded = function(event) {
            const db = event.target.result;

            if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
                db.createObjectStore(PHOTO_STORE_NAME, {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = function(event) {
            resolve(event.target.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

// 向数据库写入或更新照片
function putPhoto(photo) {
    return new Promise((resolve, reject) => {
        const transaction = photoDB.transaction(
            PHOTO_STORE_NAME,
            "readwrite"
        );

        const request = transaction
            .objectStore(PHOTO_STORE_NAME)
            .put(photo);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// 读取全部照片
function getAllPhotos() {
    return new Promise((resolve, reject) => {
        const transaction = photoDB.transaction(
            PHOTO_STORE_NAME,
            "readonly"
        );

        const request = transaction
            .objectStore(PHOTO_STORE_NAME)
            .getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// 删除照片
function removePhoto(id) {
    return new Promise((resolve, reject) => {
        const transaction = photoDB.transaction(
            PHOTO_STORE_NAME,
            "readwrite"
        );

        const request = transaction
            .objectStore(PHOTO_STORE_NAME)
            .delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// 显示提示
function showPhotoMessage(message) {
    photoMessage.textContent = message;
}

// 显示照片预览
photoFile.addEventListener("change", function() {
    const file = photoFile.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showPhotoMessage("请选择图片文件。");
        photoFile.value = "";
        return;
    }

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(file);
    photoPreview.src = previewURL;
    photoPreview.hidden = false;
});

// 渲染照片墙
async function renderPhotoGallery() {
    const photos = await getAllPhotos();

    // 释放上次展示时创建的临时图片地址
    photoGallery.querySelectorAll("img").forEach(img => {
        if (img.dataset.objectUrl) {
            URL.revokeObjectURL(img.dataset.objectUrl);
        }
    });

    photoGallery.innerHTML = "";

    if (photos.length === 0) {
        const empty = document.createElement("p");
        empty.className = "photo-empty";
        empty.textContent = "这里还没有照片，收藏你的第一个瞬间吧。";
        photoGallery.appendChild(empty);
        return;
    }

    // 新添加的照片显示在前面
    photos.sort((a, b) => b.createdAt - a.createdAt);

    photos.forEach(photo => {
        const card = document.createElement("article");
        card.className = "photo-card";

        const img = document.createElement("img");
        const objectURL = URL.createObjectURL(photo.image);
        img.src = objectURL;
        img.alt = photo.title;
        // 点击照片，打开大图预览
img.style.cursor = "zoom-in";
img.addEventListener("click", () => {
    openPhotoLightbox(photo);
});
        img.dataset.objectUrl = objectURL;

        const title = document.createElement("h3");
        title.textContent = photo.title;

        const date = document.createElement("p");
        date.className = "photo-date";
        date.textContent = photo.date || "没有填写日期";

        const story = document.createElement("p");
        story.textContent = photo.story || "";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "编辑";
        editButton.addEventListener("click", () => {
            editPhoto(photo.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "删除";
        deleteButton.addEventListener("click", () => {
            deletePhoto(photo.id);
        });

        card.appendChild(img);
        card.appendChild(title);
        card.appendChild(date);
        card.appendChild(story);
        card.appendChild(editButton);
        card.appendChild(deleteButton);

        photoGallery.appendChild(card);
    });
}

// 添加或保存修改
photoForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = photoTitle.value.trim();
    const date = photoDate.value;
    const story = photoStory.value.trim();
    const file = photoFile.files[0];
    const editingId = editingPhotoId.value;

    if (!title) {
        showPhotoMessage("请填写照片标题。");
        return;
    }

    if (!editingId && !file) {
        showPhotoMessage("请先选择一张照片。");
        return;
    }

    if (file && !file.type.startsWith("image/")) {
        showPhotoMessage("请选择有效的图片文件。");
        return;
    }

    try {
        let oldPhoto = null;

        if (editingId) {
            const photos = await getAllPhotos();
            oldPhoto = photos.find(item => item.id === editingId);
        }

        if (editingId && !oldPhoto) {
            showPhotoMessage("找不到这张照片，请刷新页面后重试。");
            return;
        }

        const photo = {
            id: editingId || Date.now().toString(),
            title: title,
            date: date,
            story: story,
            image: file || oldPhoto.image,
            createdAt: oldPhoto ? oldPhoto.createdAt : Date.now()
        };

        await putPhoto(photo);

        resetPhotoForm();
        await renderPhotoGallery();

        showPhotoMessage(
            editingId ? "照片信息修改成功！" : "照片收藏成功！"
        );
    } catch (error) {
        console.error("保存照片失败：", error);
        showPhotoMessage("保存失败，可能是浏览器存储空间不足。");
    }
});

// 编辑照片
async function editPhoto(id) {
    const photos = await getAllPhotos();
    const photo = photos.find(item => item.id === id);

    if (!photo) return;

    editingPhotoId.value = photo.id;
    photoTitle.value = photo.title;
    photoDate.value = photo.date;
    photoStory.value = photo.story;

    photoFile.required = false;

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
    }

    previewURL = URL.createObjectURL(photo.image);
    photoPreview.src = previewURL;
    photoPreview.hidden = false;

    photoEditorTitle.textContent = "修改照片记录";
    savePhotoButton.textContent = "保存修改";
    cancelPhotoEdit.hidden = false;

    showPhotoMessage("正在修改这张照片。");

    document.getElementById("photoWall").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// 删除照片
async function deletePhoto(id) {
    const confirmed = confirm("确定要删除这张照片吗？");

    if (!confirmed) return;

    try {
        await removePhoto(id);
        await renderPhotoGallery();
        showPhotoMessage("照片已删除。");
    } catch (error) {
        console.error("删除照片失败：", error);
        showPhotoMessage("删除失败，请稍后再试。");
    }
}

// 重置表单
function resetPhotoForm() {
    photoForm.reset();
    editingPhotoId.value = "";
    photoFile.required = true;

    photoEditorTitle.textContent = "收藏一张照片";
    savePhotoButton.textContent = "+ 收藏这张照片";
    cancelPhotoEdit.hidden = true;

    photoPreview.hidden = true;
    photoPreview.removeAttribute("src");

    if (previewURL) {
        URL.revokeObjectURL(previewURL);
        previewURL = null;
    }
}

// 取消修改
cancelPhotoEdit.addEventListener("click", function() {
    resetPhotoForm();
    showPhotoMessage("已取消修改。");
});

// 页面启动
async function initPhotoWall() {
    try {
        photoDB = await openPhotoDatabase();
        await renderPhotoGallery();
        console.log("照片墙加载成功！");
    } catch (error) {
        console.error("照片墙加载失败：", error);
        showPhotoMessage("照片墙初始化失败，请检查浏览器是否支持 IndexedDB。");
    }
}

initPhotoWall();
// =======================================
// 照片放大预览功能
// =======================================

const photoLightbox = document.getElementById("photoLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxTitle = document.getElementById("lightboxTitle");
const lightboxDate = document.getElementById("lightboxDate");
const lightboxStory = document.getElementById("lightboxStory");
const closePhotoLightbox = document.getElementById("closePhotoLightbox");

// 打开照片
function openPhotoLightbox(photo) {
    const objectURL = URL.createObjectURL(photo.image);

    // 释放上一次预览的图片地址
    if (lightboxImage.dataset.objectUrl) {
        URL.revokeObjectURL(lightboxImage.dataset.objectUrl);
    }

    lightboxImage.src = objectURL;
    lightboxImage.dataset.objectUrl = objectURL;

    lightboxImage.alt = photo.title;
    lightboxTitle.textContent = photo.title;
    lightboxDate.textContent = photo.date || "没有填写日期";
    lightboxStory.textContent = photo.story || "这段回忆还没有留下文字。";

    photoLightbox.hidden = false;
    document.body.style.overflow = "hidden";
}

// 关闭照片
function closeLightbox() {
    photoLightbox.hidden = true;
    document.body.style.overflow = "";

    lightboxImage.removeAttribute("src");

    if (lightboxImage.dataset.objectUrl) {
        URL.revokeObjectURL(lightboxImage.dataset.objectUrl);
        delete lightboxImage.dataset.objectUrl;
    }
}

// 点击关闭按钮
closePhotoLightbox.addEventListener("click", closeLightbox);

// 点击背景关闭
photoLightbox.addEventListener("click", function(event) {
    if (event.target === photoLightbox) {
        closeLightbox();
    }
});

// 按 Esc 键关闭
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape" && !photoLightbox.hidden) {
        closeLightbox();
    }
});

// =======================================
// 照片墙备份与恢复功能
// =======================================

// 创建备份区域
const photoBackupArea = document.createElement("div");

photoBackupArea.style.cssText = `
    margin: 25px auto;
    padding: 20px;
    max-width: 600px;
    border: 1px solid rgba(212,175,55,0.5);
    border-radius: 12px;
    text-align: center;
`;

const photoBackupTitle = document.createElement("h3");
photoBackupTitle.textContent = "照片墙备份与恢复";

const exportPhotosButton = document.createElement("button");
exportPhotosButton.type = "button";
exportPhotosButton.textContent = "导出全部照片";

const importPhotosButton = document.createElement("button");
importPhotosButton.type = "button";
importPhotosButton.textContent = "导入照片备份";

const photoBackupInput = document.createElement("input");
photoBackupInput.type = "file";
photoBackupInput.accept = ".json,application/json";
photoBackupInput.hidden = true;

const photoBackupTip = document.createElement("p");
photoBackupTip.textContent =
    "备份包含照片、标题、日期和故事。请妥善保存备份文件。";

photoBackupArea.append(
    photoBackupTitle,
    exportPhotosButton,
    importPhotosButton,
    photoBackupInput,
    photoBackupTip
);

// 将备份区域放在照片编辑区之后
const photoEditor = document.querySelector(".photo-editor");

if (photoEditor) {
    photoEditor.after(photoBackupArea);
}

// Blob 转 Base64
function photoBlobToBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            resolve(reader.result);
        };

        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

// 导出照片
exportPhotosButton.addEventListener("click", async () => {
    try {
        const photos = await getAllPhotos();

        const backupPhotos = [];

        for (const photo of photos) {
            backupPhotos.push({
                id: photo.id,
                title: photo.title,
                date: photo.date,
                story: photo.story,
                createdAt: photo.createdAt,
                image: await photoBlobToBase64(photo.image)
            });
        }

        const backupData = {
            version: 1,
            exportedAt: new Date().toISOString(),
            photos: backupPhotos
        };

        const blob = new Blob(
            [JSON.stringify(backupData)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "2026照片墙备份.json";
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        showPhotoMessage(
            `成功导出 ${photos.length} 张照片！`
        );

    } catch (error) {
        console.error("照片导出失败：", error);
        showPhotoMessage("照片导出失败，请检查浏览器存储空间。");
    }
});

// 选择照片备份文件
importPhotosButton.addEventListener("click", () => {
    photoBackupInput.click();
});

// 导入照片
photoBackupInput.addEventListener("change", async () => {
    const file = photoBackupInput.files[0];

    if (!file) return;

    try {
        const backupData = JSON.parse(await file.text());

        if (
            backupData.version !== 1 ||
            !Array.isArray(backupData.photos)
        ) {
            throw new Error("备份文件格式不正确。");
        }

        const confirmed = confirm(
            `备份中有 ${backupData.photos.length} 张照片。\n` +
            "导入会合并照片，不会主动删除现有照片。是否继续？"
        );

        if (!confirmed) return;

        const existingPhotos = await getAllPhotos();
        const existingIds = new Set(
            existingPhotos.map(photo => String(photo.id))
        );

        let importedCount = 0;

        for (const item of backupData.photos) {
            if (
                !item ||
                item.id === undefined ||
                typeof item.title !== "string" ||
                typeof item.image !== "string" ||
                !item.image.startsWith("data:image/")
            ) {
                throw new Error("备份中存在格式不正确的照片。");
            }

            if (existingIds.has(String(item.id))) {
                continue;
            }

            const response = await fetch(item.image);
            const imageBlob = await response.blob();

            await putPhoto({
                id: item.id,
                title: item.title,
                date: item.date || "",
                story: item.story || "",
                image: imageBlob,
                createdAt: item.createdAt || Date.now()
            });

            existingIds.add(String(item.id));
            importedCount++;
        }

        await renderPhotoGallery();

        showPhotoMessage(
            `照片导入成功！新增 ${importedCount} 张照片。`
        );

    } catch (error) {
        console.error("照片导入失败：", error);
        alert("照片导入失败：" + error.message);
    } finally {
        photoBackupInput.value = "";
    }
});
