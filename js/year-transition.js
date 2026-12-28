/* 2027 跨年主题切换：以北京时间为准 */
(function () {
    "use strict";

    const NEW_YEAR_BEIJING = Date.UTC(2027, 0, 1, 0, 0, 0) - 8 * 60 * 60 * 1000;
    const params = new URLSearchParams(window.location.search);
    const preview2027 = params.get("preview2027") === "1";

    function applyYearTheme() {
        const isNewYear = preview2027 || Date.now() >= NEW_YEAR_BEIJING;

        document.body.classList.toggle("new-year-2027", isNewYear);
        if (isNewYear) startBlessingFireworks();

        if (isNewYear) {
            const heading = document.querySelector(".container > h1");
            const description = document.querySelector(".container > .description");
            const message = document.getElementById("message");

            if (heading) heading.textContent = "HELLO, 2027!";
            if (description) {
                description.textContent = "新的一页，正在展开。把过去收藏起来，把未来慢慢写下来。";
            }
            if (message) {
                message.textContent = "2026 已经成为珍藏的回忆，欢迎来到 2027。";
            }
        }
    }

    applyYearTheme();

    // 跨年后在右侧持续绽放中英双语祝福烟花。
    function startBlessingFireworks() {
        const stage = document.getElementById("blessingFireworks");
        if (!stage || stage.dataset.started === "1") return;
        stage.dataset.started = "1";

        const wishes = [
            ["新岁安康", "A YEAR OF GOOD HEALTH"],
            ["愿你所愿皆有回响", "MAY YOUR DREAMS BLOOM"],
            ["万事顺遂", "MAY ALL GO WELL"],
            ["保持热爱，奔赴山海", "FOLLOW WHAT YOU LOVE"],
            ["平安喜乐", "PEACE & JOY"],
            ["每一步都有新的风景", "NEW PATHS, NEW STORIES"],
            ["心有暖阳，日日向前", "LET YOUR LIGHT SHINE"],
            ["新年快乐", "HAPPY NEW YEAR"],
            ["慢慢来，也会有好事发生", "GOOD THINGS TAKE TIME"],
            ["自由生长，尽兴生活", "GROW FREELY, LIVE FULLY"]
        ];
        const colors = ["#d96f4d", "#e7b95f", "#73866b", "#c98575"];
        let index = 0;

        function launchBurst() {
            if (!document.body.classList.contains("new-year-2027")) return;
            const wish = wishes[index % wishes.length];
            index++;
            const burst = document.createElement("div");
            burst.className = "firework-burst";
            burst.style.left = `${18 + Math.random() * 64}%`;
            burst.style.top = `${18 + Math.random() * 62}%`;

            const message = document.createElement("div");
            message.className = "firework-message";
            message.innerHTML = `${wish[0]}<small>${wish[1]}</small>`;
            burst.appendChild(message);

            for (let i = 0; i < 18; i++) {
                const particle = document.createElement("i");
                particle.className = "firework-particle";
                const angle = (Math.PI * 2 * i) / 18;
                const distance = 45 + Math.random() * 45;
                particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
                particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
                particle.style.setProperty("--particle-color", colors[Math.floor(Math.random() * colors.length)]);
                particle.style.animationDelay = `${Math.random() * 0.12}s`;
                burst.appendChild(particle);
            }
            stage.appendChild(burst);
            window.setTimeout(() => burst.remove(), 3700);
        }

        launchBurst();
        window.setInterval(launchBurst, 2100);
    }

    if (preview2027 || Date.now() >= NEW_YEAR_BEIJING) {
        startBlessingFireworks();
    }

    // 页面跨越零点时自动切换；每秒检查一次，不依赖用户刷新。
    window.setInterval(applyYearTheme, 1000);
})();
