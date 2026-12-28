(() => {
    'use strict';

    // Supabase 公共连接配置：Publishable key 可用于网页前端；不要放 Secret key。
    const SUPABASE_URL = 'https://rfeoideeunljqhlqwxfl.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_qqxRApd4X009FOhGrd4x6g_D9TvV9aC';
    const STORAGE_KEY = 'timeCapsuleFriendWishes';
    const MIGRATION_KEY = 'timeCapsuleFriendWishesMigratedToSupabase_v1';
    const TABLE_NAME = 'friend_wishes';

    const form = document.getElementById('friendWishForm');
    if (!form) return;

    const nicknameInput = document.getElementById('friendNickname');
    const wishInput = document.getElementById('friendWish');
    const count = document.getElementById('friendWishCount');
    const list = document.getElementById('friendWishList');
    const total = document.getElementById('friendWishTotal');
    const message = document.getElementById('friendWallMessage');

    let wishes = [];
    let supabase = null;
    let cloudReady = false;

    function loadLocalWishes() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return Array.isArray(saved)
                ? saved.filter(item => item && typeof item.nickname === 'string' && typeof item.wish === 'string')
                : [];
        } catch (error) {
            return [];
        }
    }

    function saveLocalWishes(items) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
            return true;
        } catch (error) {
            return false;
        }
    }

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.classList.toggle('is-error', isError);
    }

    function formatDate(value) {
        if (!value) return '';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric', month: '2-digit', day: '2-digit'
        });
    }

    function render() {
        list.replaceChildren();
        total.textContent = `${wishes.length} 条祝福`;

        if (!wishes.length) {
            const empty = document.createElement('p');
            empty.className = 'friend-wish-empty';
            empty.textContent = '这里还没有小纸条。写下第一句祝福吧！';
            list.appendChild(empty);
            return;
        }

        [...wishes].forEach(item => {
            const card = document.createElement('article');
            card.className = 'friend-wish-card';

            const top = document.createElement('div');
            top.className = 'friend-wish-card-top';
            const name = document.createElement('strong');
            name.textContent = item.nickname;
            const date = document.createElement('time');
            date.textContent = formatDate(item.created_at || item.date);
            top.append(name, date);

            const content = document.createElement('p');
            content.textContent = item.wish;
            card.append(top, content);
            list.appendChild(card);
        });
    }

    function loadSupabaseLibrary() {
        return new Promise((resolve, reject) => {
            if (window.supabase?.createClient) {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
            script.onload = () => window.supabase?.createClient
                ? resolve()
                : reject(new Error('Supabase 客户端库加载失败。'));
            script.onerror = () => reject(new Error('无法加载 Supabase 客户端库，请检查网络连接。'));
            document.head.appendChild(script);
        });
    }

    async function migrateLocalWishesOnce() {
        if (localStorage.getItem(MIGRATION_KEY) === 'done') return;
        const localItems = loadLocalWishes();
        if (!localItems.length) {
            localStorage.setItem(MIGRATION_KEY, 'done');
            return;
        }

        const rows = localItems.map(item => ({
            nickname: item.nickname.trim().slice(0, 30),
            wish: item.wish.trim().slice(0, 500),
            ...(item.date ? { created_at: new Date(item.date).toISOString() } : {})
        })).filter(item => item.nickname && item.wish);

        if (!rows.length) {
            localStorage.setItem(MIGRATION_KEY, 'done');
            return;
        }

        const { error } = await supabase.from(TABLE_NAME).insert(rows);
        if (error) throw error;
        localStorage.setItem(MIGRATION_KEY, 'done');
        showMessage(`已将本浏览器原有的 ${rows.length} 条祝福迁移到云端。`);
    }

    async function loadCloudWishes() {
        const { data, error } = await supabase
            .from(TABLE_NAME)
            .select('id, nickname, wish, created_at')
            .order('created_at', { ascending: true });
        if (error) throw error;
        wishes = Array.isArray(data) ? data : [];
        render();
    }

    async function startCloudWall() {
        await loadSupabaseLibrary();
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
        await migrateLocalWishesOnce();
        await loadCloudWishes();
        cloudReady = true;
        showMessage('已连接云端留言墙，大家提交的祝福都会在这里显示。');
    }

    wishInput.addEventListener('input', () => {
        count.textContent = String(wishInput.value.length);
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const nickname = nicknameInput.value.trim();
        const wish = wishInput.value.trim();

        if (!nickname || !wish) {
            showMessage('请先填写昵称和祝福内容。', true);
            return;
        }
        if (nickname.length > 30 || wish.length > 500) {
            showMessage('昵称最多 30 个字，祝福最多 500 个字。', true);
            return;
        }
        if (!cloudReady || !supabase) {
            showMessage('云端尚未连接成功，请稍后刷新页面重试。', true);
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        if (submitButton) submitButton.disabled = true;
        showMessage('正在提交祝福……');

        try {
            const { error } = await supabase.from(TABLE_NAME).insert({ nickname, wish });
            if (error) throw error;
            form.reset();
            count.textContent = '0';
            await loadCloudWishes();
            showMessage('祝福已经贴上云端留言墙啦！');
        } catch (error) {
            console.error('提交云端祝福失败：', error);
            showMessage(`提交失败：${error.message || '请稍后重试。'}`, true);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // 先显示本地旧数据，云端连接成功后再以云端数据为准。
    wishes = loadLocalWishes().map(item => ({
        ...item,
        created_at: item.created_at || item.date
    }));
    render();
    showMessage('正在连接云端留言墙……');

    startCloudWall().catch(error => {
        console.error('云端留言墙初始化失败：', error);
        showMessage(`云端连接失败：${error.message || '请检查网络和 Supabase 设置。'} 原有本地记录没有删除。`, true);
    });
})();
