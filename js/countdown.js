
// 获取距离2027年1月1日的时间
function updateCountdown() {
    const target = new Date("2027-01-01T00:00:00+08:00");
    const now = new Date();

    const difference = target - now;

    // 如果已经到达新年
    if (difference <= 0) {
        document.getElementById("message").textContent =
            "新年快乐！欢迎来到2027！";

        ["days", "hours", "minutes", "seconds"].forEach(id => {
            document.getElementById(id).textContent = "00";
        });

        return;
    }

    // 计算天、小时、分钟、秒
    const days = Math.floor(difference / (1000 * 60 * 60 * 24));

    const hours = Math.floor(
        difference / (1000 * 60 * 60) % 24
    );

    const minutes = Math.floor(
        difference / (1000 * 60) % 60
    );

    const seconds = Math.floor(
        difference / 1000 % 60
    );

    // 显示到网页上
    document.getElementById("days").textContent = days;
    document.getElementById("hours").textContent =
        String(hours).padStart(2, "0");
    document.getElementById("minutes").textContent =
        String(minutes).padStart(2, "0");
    document.getElementById("seconds").textContent =
        String(seconds).padStart(2, "0");
}

// 每秒更新一次
updateCountdown();
setInterval(updateCountdown, 1000);
