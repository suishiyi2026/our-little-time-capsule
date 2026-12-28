(() => {
  'use strict';
  const DB_NAME = 'OurLittleTimeCapsuleSoundMemory';
  const DB_VERSION = 1;
  const STORE = 'sounds';
  const MAX_FILE_BYTES = 50 * 1024 * 1024;
  const form = document.getElementById('soundMemoryForm');
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const titleInput = $('soundTitle');
  const dateInput = $('soundDate');
  const storyInput = $('soundStory');
  const fileInput = $('soundFile');
  const list = $('soundMemoryList');
  const message = $('soundMemoryMessage');
  const count = $('soundMemoryCount');
  const saveButton = $('saveSoundButton');
  const cancelButton = $('cancelSoundEdit');
  let db;
  let editingId = null;
  let activeObjectUrls = [];

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开本地声音存储'));
    });
  }
  function store(mode, action) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('声音数据读写失败'));
      tx.onabort = () => reject(tx.error || new Error('声音数据事务失败'));
    });
  }
  const getAll = () => store('readonly', s => s.getAll());
  const put = item => store('readwrite', s => s.put(item));
  const remove = id => store('readwrite', s => s.delete(id));
  const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const safeText = value => String(value ?? '');
  function clearObjectUrls() { activeObjectUrls.forEach(URL.revokeObjectURL); activeObjectUrls = []; }
  function formatDate(value) { return value || '没有填写日期'; }
  function showMessage(text, isError = false) { message.textContent = text; message.style.color = isError ? '#e89b87' : ''; }

  async function render() {
    clearObjectUrls();
    const items = (await getAll()).sort((a,b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    count.textContent = `${items.length} 段声音`;
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p'); empty.className = 'sound-empty';
      empty.textContent = '这里还没有声音。收藏第一段想留给未来的声音吧。'; list.append(empty); return;
    }
    for (const item of items) {
      const card = document.createElement('article'); card.className = 'sound-card';
      const heading = document.createElement('h4'); heading.textContent = item.title;
      const date = document.createElement('p'); date.className = 'sound-card-date'; date.textContent = formatDate(item.date);
      const audio = document.createElement('audio'); audio.controls = true; audio.preload = 'metadata';
      const url = URL.createObjectURL(item.audio); activeObjectUrls.push(url); audio.src = url;
      const story = document.createElement('p'); story.className = 'sound-card-story'; story.textContent = item.story || '没有留下文字故事。';
      const actions = document.createElement('div'); actions.className = 'sound-card-actions';
      const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = '编辑'; edit.addEventListener('click', () => beginEdit(item));
      const del = document.createElement('button'); del.type = 'button'; del.textContent = '删除'; del.addEventListener('click', async () => {
        if (!confirm(`确定删除「${item.title}」这段声音吗？`)) return;
        try { await remove(item.id); if (editingId === item.id) resetForm(); await render(); showMessage('这段声音已从本地收藏中删除。'); }
        catch (error) { showMessage(`删除失败：${error.message}`, true); }
      });
      actions.append(edit, del); card.append(heading, date, audio, story, actions); list.append(card);
    }
  }
  function beginEdit(item) {
    editingId = item.id; titleInput.value = item.title; dateInput.value = item.date || '';
    storyInput.value = item.story || ''; fileInput.required = false; fileInput.value = '';
    $('soundFormHeading').textContent = '修改这段声音'; saveButton.textContent = '保存修改'; cancelButton.hidden = false;
    showMessage('如需更换音频，请重新选择文件；不选择则保留原音频。');
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function resetForm() {
    form.reset(); editingId = null; fileInput.required = true;
    $('soundFormHeading').textContent = '收藏一段声音'; saveButton.textContent = '＋ 收藏这段声音'; cancelButton.hidden = true;
  }
  cancelButton.addEventListener('click', () => { resetForm(); showMessage('已取消修改。'); });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const file = fileInput.files[0];
    if (!title) return showMessage('请先给这段声音起个名字。', true);
    if (!editingId && !file) return showMessage('请选择一个音频文件。', true);
    if (file && !file.type.startsWith('audio/')) return showMessage('请选择音频文件，而不是其他类型的文件。', true);
    if (file && file.size > MAX_FILE_BYTES) return showMessage('单个音频文件请控制在 50 MB 以内。', true);
    saveButton.disabled = true;
    try {
      let old = editingId ? (await getAll()).find(x => x.id === editingId) : null;
      const item = {
        id: editingId || makeId(), title, date: dateInput.value, story: storyInput.value.trim(),
        audio: file || (old && old.audio), audioName: file ? file.name : (old && old.audioName) || 'audio',
        audioType: file ? file.type : (old && old.audioType) || 'audio/*',
        createdAt: old ? old.createdAt : new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      if (!item.audio) throw new Error('没有找到音频文件，请重新选择。');
      await put(item); resetForm(); await render(); showMessage('收藏成功，这段声音已经保存在当前浏览器。');
    } catch (error) { showMessage(`保存失败：${error.message}`, true); }
    finally { saveButton.disabled = false; }
  });

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('音频读取失败')); reader.readAsDataURL(blob);
    });
  }
  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(','); const match = parts[0].match(/data:([^;]+);base64/);
    if (!match) throw new Error('备份中的音频格式无效');
    const binary = atob(parts[1]); const bytes = new Uint8Array(binary.length);
    for (let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: match[1] });
  }
  $('exportSoundBackup').addEventListener('click', async () => {
    const button = $('exportSoundBackup'); button.disabled = true;
    try {
      const items = await getAll();
      const sounds = [];
      for (const item of items) sounds.push({ ...item, audio: await blobToDataUrl(item.audio) });
      const backup = { app: 'Our Little Time Capsule Sound Memory', version: 1, exportedAt: new Date().toISOString(), sounds };
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `声音记忆备份-${new Date().toISOString().slice(0,10)}.json`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
      showMessage(`备份已导出，共 ${sounds.length} 段声音。请妥善保存文件。`);
    } catch (error) { showMessage(`导出失败：${error.message}`, true); }
    finally { button.disabled = false; }
  });
  $('importSoundBackup').addEventListener('change', async event => {
    const file = event.target.files[0]; if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup.app !== 'Our Little Time Capsule Sound Memory' || backup.version !== 1 || !Array.isArray(backup.sounds)) throw new Error('这不是有效的声音记忆备份文件。');
      const existing = new Set((await getAll()).map(x => x.id)); let added = 0;
      for (const raw of backup.sounds) {
        if (!raw || !raw.id || existing.has(raw.id) || typeof raw.audio !== 'string') continue;
        const item = { ...raw, audio: dataUrlToBlob(raw.audio) };
        if (!item.audio.type.startsWith('audio/')) throw new Error('备份中包含无法识别的音频类型。');
        await put(item); existing.add(item.id); added++;
      }
      await render(); showMessage(`导入完成：新增 ${added} 段声音；重复记录已自动跳过。`);
    } catch (error) { showMessage(`导入失败：${error.message}`, true); }
    finally { event.target.value = ''; }
  });

  openDB().then(async database => { db = database; await render(); })
    .catch(error => { list.textContent = `声音存储暂时无法打开：${error.message}。请使用最新版 Chrome，并检查浏览器是否允许本地存储。`; showMessage('初始化失败。', true); });
  window.addEventListener('beforeunload', clearObjectUrls);
})();
