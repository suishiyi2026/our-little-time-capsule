
// =======================================
// 2026 年度成绩单
// 只读取 memories.js 中的年度记录
// 不修改、不删除原始数据
// =======================================

const reportStatistics = document.getElementById("reportStatistics");
const reportHighlights = document.getElementById("reportHighlights");
const reportReview = document.getElementById("reportReview");
const printAnnualReport = document.getElementById("printAnnualReport");

// 创建一个安全的文字元素
function createReportElement(tag, className, content) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = content;
    return element;
}

// 生成年度统计
function renderReportStatistics() {
    const categories = [
        { key: "books", label: "读过的书", icon: "📚" },
        { key: "movies", label: "看过的电影", icon: "🎬" },
        { key: "music", label: "听过的音乐", icon: "🎵" },
        { key: "places", label: "去过的地方", icon: "✈️" }
    ];

    reportStatistics.innerHTML = "";

    const total = memories.filter(
        item => item.category !== "review"
    ).length;

    const totalCard = createReportElement(
        "div", "report-stat-card", ""
    );

    totalCard.append(
        createReportElement("span", "report-stat-number", total),
        createReportElement("small", "", "生活记录")
    );

    reportStatistics.appendChild(totalCard);

    categories.forEach(category => {
        const count = memories.filter(
            item => item.category === category.key
        ).length;

        const card = createReportElement(
            "div", "report-stat-card", ""
        );

        card.append(
            createReportElement(
                "span", "report-stat-icon", category.icon
            ),
            createReportElement(
                "span", "report-stat-number", count
            ),
            createReportElement(
                "small", "", category.label
            )
        );

        reportStatistics.appendChild(card);
    });
}

// 展示值得回忆的记录
function renderReportHighlights() {
    reportHighlights.innerHTML = "";

    const groups = [
        { key: "books", title: "📚 今年读过的书" },
        { key: "movies", title: "🎬 今年看过的电影" },
        { key: "music", title: "🎵 今年听过的音乐" },
        { key: "moments", title: "✨ 难忘的瞬间" }
    ];

    groups.forEach(group => {
        const items = memories.filter(
            item => item.category === group.key
        );

        const section = document.createElement("div");
        section.className = "report-highlight-group";

        section.appendChild(
            createReportElement("h3", "", group.title)
        );

        if (items.length === 0) {
            section.appendChild(
                createReportElement(
                    "p", "report-empty",
                    "这一类暂时还没有记录。"
                )
            );
        } else {
            const list = document.createElement("div");
            list.className = "report-item-list";

            items.slice(0, 3).forEach(item => {
                const card = document.createElement("div");
                card.className = "report-item";

                card.appendChild(
                    createReportElement(
                        "strong", "", item.data.title || "未命名"
                    )
                );

                if (item.data.feeling) {
                    card.appendChild(
                        createReportElement(
                            "p", "", item.data.feeling
                        )
                    );
                }

                list.appendChild(card);
            });

            if (items.length > 3) {
                section.appendChild(
                    createReportElement(
                        "p", "report-more",
                        `还有 ${items.length - 3} 条收藏在你的年度档案里。`
                    )
                );
            }

            section.appendChild(list);
        }

        reportHighlights.appendChild(section);
    });
}

// 展示年度评价
function renderReportReview() {
    reportReview.innerHTML = "";

    const review = memories.find(
        item => item.category === "review"
    );

    reportReview.appendChild(
        createReportElement("h3", "", "📝 写给这一年的总结")
    );

    if (!review) {
        reportReview.appendChild(
            createReportElement(
                "p", "report-empty",
                "还没有填写年度评价。去年度档案里写下你的年度关键词吧。"
            )
        );
        return;
    }

    const fields = [
        { key: "title", label: "年度关键词" },
        { key: "rating", label: "年度评分" },
        { key: "gain", label: "今年的收获" },
        { key: "regret", label: "今年的遗憾" },
        { key: "goal", label: "下一年的小目标" }
    ];

    fields.forEach(field => {
        const value = review.data[field.key];

        if (!value) return;

        const row = document.createElement("div");
        row.className = "report-review-item";

        row.append(
            createReportElement("strong", "", field.label),
            createReportElement("p", "", value)
        );

        reportReview.appendChild(row);
    });
}

// 更新整张成绩单
function renderAnnualReport() {
    renderReportStatistics();
    renderReportHighlights();
    renderReportReview();
}

// 打印或保存为 PDF
printAnnualReport.addEventListener("click", () => {
    renderAnnualReport();
    window.print();
});

// 页面加载时生成成绩单
renderAnnualReport();

console.log("2026 年度成绩单加载成功！");
