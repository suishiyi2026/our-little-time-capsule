/* 第四阶段：新年互动小游戏
   祝福抽签 + 2026记忆问答
   独立存储，不修改年度档案、照片墙和愿望墙的数据。
*/
(() => {
    "use strict";

    const STORAGE_KEY = "timeCapsule2026MemoryAnswers";

    const blessings = [
        "愿你慢慢成长，也允许自己偶尔停下脚步。",
        "愿你始终保有好奇心，对世界充满热爱。",
        "愿你有重新开始的勇气，也有坚持到底的耐心。",
        "愿你想做的事，都有勇气迈出第一步。",
        "愿你敢于试错，敢于探索，敢于走一条自己的路。",
        "愿你去更远的地方，看更大的世界。",
        "愿你在陌生的城市里，也能遇见温暖的善意。",
        "愿每一次相遇都有意义，每一份善意都被珍惜。",
        "愿你有时间读书、看电影，也有时间认真生活。",
        "愿忙碌的时候有所收获，休息的时候心安理得。",
        "愿你在普通的日子里，收藏许多小小的幸福。",
        "愿好天气、好消息和好心情常常与你相遇。",
        "愿你不被一时的得失定义，始终相信自己的可能。",
        "愿新的一年，旧愿皆有回响，新愿皆有希望。",
        "愿平安、健康、自由，万事皆可期。"
    ];

    const questions = [
        "今年，有哪个瞬间让你觉得“这一天真好”？",
        "今年最想感谢的人是谁？你想对TA说什么？",
        "今年读过、看过或听过的作品里，哪一个留给你的印象最深？",
        "今年去过的地方中，最想再次回到哪里？",
        "今年学会的一件小事是什么？",
        "有没有一件当时觉得困难、后来却完成了的事？",
        "今年认识了什么有趣的人？",
        "哪一张照片最能代表你的2026年？",
        "今年最常听的一首歌是什么？它让你想起什么？",
        "有没有一次意外的小惊喜，让你记到现在？",
        "今年有什么事情改变了你看待世界的方式？",
        "如果给2026年的自己写一句评语，你会写什么？",
        "今年有没有一个地方、一个味道或一种声音，让你特别怀念？",
        "有什么遗憾，你愿意带着它继续向前，而不是责怪自己？",
        "今年做过的哪一个决定，让你觉得自己勇敢了一点？",
        "如果能重新体验今年的一天，你会选择哪一天？",
        "今年你发现自己比想象中更擅长什么？",
        "有什么小小的愿望，是你想带到2027年继续完成的？",
        "今年哪一次普通的陪伴，让你觉得很温暖？",
        "用三个词形容你的2026年，你会选择哪三个？"
    ];

    const $ = (id) => document.getElementById(id);
    const requiredIds = [
        "gameBlessing", "drawBlessingButton", "copyBlessingButton",
        "blessingGameMessage", "memoryQuestionNumber", "memoryQuestion",
        "memoryAnswer", "saveMemoryAnswerButton", "nextMemoryQuestionButton",
        "memoryAnswerMessage", "savedAnswerCount", "savedMemoryAnswers",
        "exportMemoryAnswersButton"
    ];
    if (!requiredIds.every((id) => $(id))) return;

    let currentQuestionIndex = 0;
    let answers = loadAnswers();
    let currentBlessing = "";

    function loadAnswers() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(parsed) ? parsed.filter(item =>
                item && Number.isInteger(item.questionIndex) &&
                typeof item.answer === "string"
            ) : [];
        } catch (error) {
            console.warn("记忆问答数据读取失败：", error);
            return [];
        }
    }

    function showBlessing() {
        const index = Math.floor(Math.random() * blessings.length);
        currentBlessing = blessings[index];
        $("gameBlessing").textContent = currentBlessing;
        $("blessingGameMessage").textContent = "愿这句话陪你一会儿。";
    }

    async function copyBlessing() {
        if (!currentBlessing) {
            $("blessingGameMessage").textContent = "先抽取一份祝福吧。";
            return;
        }
        try {
            await navigator.clipboard.writeText(currentBlessing);
            $("blessingGameMessage").textContent = "祝福已复制。";
        } catch (error) {
            $("blessingGameMessage").textContent = "浏览器暂不允许自动复制，请手动选中文字复制。";
        }
    }

    function renderQuestion() {
        const saved = answers.find(item => item.questionIndex === currentQuestionIndex);
        $("memoryQuestionNumber").textContent =
            `QUESTION ${String(currentQuestionIndex + 1).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}`;
        $("memoryQuestion").textContent = questions[currentQuestionIndex];
        $("memoryAnswer").value = saved ? saved.answer : "";
        $("memoryAnswerMessage").textContent = saved ? "你之前写过回答，可以继续修改。" : "";
    }

    function saveAnswer() {
        const answer = $("memoryAnswer").value.trim();
        if (!answer) {
            $("memoryAnswerMessage").textContent = "先写下一点想法，再保存吧。";
            return;
        }
        const existing = answers.findIndex(item => item.questionIndex === currentQuestionIndex);
        const record = {
            questionIndex: currentQuestionIndex,
            question: questions[currentQuestionIndex],
            answer,
            updatedAt: new Date().toISOString()
        };
        if (existing >= 0) answers[existing] = record;
        else answers.push(record);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
            $("memoryAnswerMessage").textContent = "这段回忆已经保存在当前浏览器。";
            renderSavedAnswers();
        } catch (error) {
            $("memoryAnswerMessage").textContent = "保存失败，可能是浏览器存储空间不足。请先导出或备份已有内容。";
        }
    }

    function renderSavedAnswers() {
        $("savedAnswerCount").textContent = `${answers.length} 条`;
        const container = $("savedMemoryAnswers");
        container.replaceChildren();

        if (!answers.length) {
            const empty = document.createElement("p");
            empty.className = "game-empty";
            empty.textContent = "还没有保存回答。慢慢想，不着急。";
            container.appendChild(empty);
            return;
        }

        [...answers].sort((a, b) => a.questionIndex - b.questionIndex).forEach(item => {
            const article = document.createElement("article");
            article.className = "saved-answer-card";
            const heading = document.createElement("h5");
            heading.textContent = item.question;
            const body = document.createElement("p");
            body.textContent = item.answer;
            const actions = document.createElement("div");
            actions.className = "saved-answer-actions";
            const edit = document.createElement("button");
            edit.type = "button";
            edit.className = "secondary-game-button";
            edit.textContent = "继续编辑";
            edit.addEventListener("click", () => {
                currentQuestionIndex = item.questionIndex;
                renderQuestion();
                $("memoryAnswer").focus();
            });
            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "secondary-game-button";
            remove.textContent = "删除";
            remove.addEventListener("click", () => {
                if (!window.confirm("确定删除这条问答记录吗？")) return;
                answers = answers.filter(answer => answer.questionIndex !== item.questionIndex);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
                renderSavedAnswers();
                if (currentQuestionIndex === item.questionIndex) $("memoryAnswer").value = "";
            });
            actions.append(edit, remove);
            article.append(heading, body, actions);
            container.appendChild(article);
        });
    }

    function nextQuestion() {
        currentQuestionIndex = (currentQuestionIndex + 1) % questions.length;
        renderQuestion();
    }

    function exportAnswers() {
        const data = {
            title: "2026记忆问答备份",
            exportedAt: new Date().toISOString(),
            answers
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "2026记忆问答备份.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    $("drawBlessingButton").addEventListener("click", showBlessing);
    $("copyBlessingButton").addEventListener("click", copyBlessing);
    $("saveMemoryAnswerButton").addEventListener("click", saveAnswer);
    $("nextMemoryQuestionButton").addEventListener("click", nextQuestion);
    $("exportMemoryAnswersButton").addEventListener("click", exportAnswers);

    renderQuestion();
    renderSavedAnswers();
})();
