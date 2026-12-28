(() => {
    "use strict";

    // 文件名与你的 music 文件夹截图一致
    const tracks = {
        farewell: [
            {
                title: "Farewell · 温柔告别 01",
                note: "把这一年的小小瞬间，轻轻收藏起来。",
                src: "music/farewell-1.mp3"
            },
            {
                title: "Farewell · 温柔告别 02",
                note: "谢谢 2026，所有经历都值得被记住。",
                src: "music/farewell-2.mp3"
            }
        ],
        welcome: [
            {
                title: "Hello, 2027 · 外国新年氛围",
                note: "用明亮的旋律，迎接新的开始。",
                src: "music/welcome-foreign.mp3"
            },
            {
                title: "新春快乐 · 中国春节氛围",
                note: "让熟悉的年味，为新一年添一份热闹。",
                src: "music/welcome-chinese.mp3"
            }
        ]
    };

    const newYearTime = new Date("2027-01-01T00:00:00+08:00").getTime();

    // 测试入口：访问网址后添加 ?previewMusic=2027，可提前试听迎新歌单。
    // 不带该参数时，仍严格按照北京时间跨年点切换。
    const previewWelcomeMusic =
        new URLSearchParams(window.location.search).get("previewMusic") === "2027";

    const audio = document.getElementById("timeCapsuleAudio");
    const playButton = document.getElementById("musicPlay");
    const prevButton = document.getElementById("musicPrev");
    const nextButton = document.getElementById("musicNext");
    const volumeInput = document.getElementById("musicVolume");
    const volumeValue = document.getElementById("musicVolumeValue");
    const heading = document.getElementById("musicHeading");
    const title = document.getElementById("musicTrackTitle");
    const note = document.getElementById("musicTrackNote");
    const status = document.getElementById("musicStatus");

    if (!audio || !playButton) return;

    let phase = (previewWelcomeMusic || Date.now() >= newYearTime)
        ? "welcome"
        : "farewell";
    let trackIndex = 0;
    let fadeTimer = null;
    let isFading = false;
    let userStartedPlayback = false;
    const fadeDuration = 2200;
    const fadeSteps = 22;

    function currentTracks() {
        return tracks[phase];
    }

    function setStatus(message) {
        status.textContent = message;
    }

    function updateLabels() {
        const track = currentTracks()[trackIndex];
        heading.textContent = phase === "farewell"
            ? "2026 · 温柔告别"
            : "2027 · 新年快乐";
        title.textContent = track.title;
        note.textContent = track.note;
        playButton.textContent = audio.paused ? "▶ 播放" : "Ⅱ 暂停";
    }

    function loadTrack(index, shouldPlay = false) {
        const list = currentTracks();
        trackIndex = (index + list.length) % list.length;
        audio.src = list[trackIndex].src;
        audio.load();
        updateLabels();

        if (shouldPlay) {
            playAudio(true);
        } else {
            setStatus("已准备好，点击播放即可聆听。");
        }
    }

    async function playAudio(fromUser = false) {
        if (fromUser) userStartedPlayback = true;
        try {
            await audio.play();
            playButton.textContent = "Ⅱ 暂停";
            setStatus("正在播放 · " + currentTracks()[trackIndex].title);
        } catch (error) {
            playButton.textContent = "▶ 播放";
            setStatus("浏览器暂时没有开始播放，请再点击一次播放按钮。");
        }
    }

    function pauseAudio() {
        audio.pause();
        playButton.textContent = "▶ 播放";
        setStatus("已暂停。");
    }

    function fadeTo(targetVolume, callback) {
        clearInterval(fadeTimer);
        isFading = true;
        const startVolume = audio.volume;
        const steps = fadeSteps;
        let step = 0;
        fadeTimer = setInterval(() => {
            step += 1;
            const ratio = step / steps;
            audio.volume = Math.max(0, Math.min(1,
                startVolume + (targetVolume - startVolume) * ratio
            ));
            if (step >= steps) {
                clearInterval(fadeTimer);
                isFading = false;
                if (callback) callback();
            }
        }, fadeDuration / steps);
    }

    function switchPhase() {
        if (phase === "welcome") return;
        phase = "welcome";
        trackIndex = 0;
        clearInterval(fadeTimer);
        isFading = false;

        // 只有用户此前主动开启过音乐，才在跨年时自动切换；
        // 否则遵守浏览器自动播放限制，等待用户点击播放。
        if (userStartedPlayback && !audio.paused) {
            fadeTo(0, () => {
                audio.pause();
                loadTrack(0, false);
                audio.volume = 0;
                audio.play().then(() => {
                    fadeTo(Number(volumeInput.value), () => {
                        setStatus("新年快乐！正在播放 2027 迎新音乐。");
                    });
                }).catch(() => {
                    audio.volume = Number(volumeInput.value);
                    setStatus("新年快乐！点击播放，继续迎新音乐。");
                });
            });
        } else {
            audio.pause();
            audio.volume = Number(volumeInput.value);
            loadTrack(0, false);
            setStatus("新年快乐！点击播放，开启 2027 的音乐。");
        }
        updateLabels();
    }

    playButton.addEventListener("click", () => {
        if (audio.paused) {
            if (!audio.src) loadTrack(trackIndex, false);
            playAudio(true);
        } else {
            pauseAudio();
        }
    });

    prevButton.addEventListener("click", () => {
        loadTrack(trackIndex - 1, !audio.paused);
    });

    nextButton.addEventListener("click", () => {
        loadTrack(trackIndex + 1, !audio.paused);
    });

    volumeInput.addEventListener("input", () => {
        const value = Number(volumeInput.value);
        volumeValue.textContent = Math.round(value * 100) + "%";
        if (!isFading) audio.volume = value;
    });

    audio.addEventListener("ended", () => {
        const list = currentTracks();
        if (trackIndex < list.length - 1) {
            loadTrack(trackIndex + 1, true);
        } else {
            // 每个阶段的最后一首结束后，从该阶段第一首继续循环
            loadTrack(0, true);
        }
    });

    audio.addEventListener("error", () => {
        setStatus("音乐文件暂时无法读取，请检查 music 文件夹中的文件名和位置。");
    });

    audio.volume = Number(volumeInput.value);
    volumeValue.textContent = Math.round(audio.volume * 100) + "%";
    loadTrack(0, false);

    // 页面打开时若已过北京时间跨年点，直接进入迎新歌单。
    if (Date.now() >= newYearTime) {
        phase = "welcome";
        loadTrack(0, false);
    }

    // 页面一直开着时，在北京时间 2027-01-01 00:00 自动切换歌单。
    setInterval(() => {
        // 预览模式固定显示迎新歌单，不参与正式跨年计时切换。
        if (!previewWelcomeMusic && phase === "farewell" && Date.now() >= newYearTime) {
            switchPhase();
        }
    }, 500);
})();
