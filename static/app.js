const videoUrl = document.getElementById("videoUrl");
const fetchBtn = document.getElementById("fetchBtn");
const downloadBtn = document.getElementById("downloadBtn");
const anotherBtn = document.getElementById("anotherBtn");
const statusBox = document.getElementById("status");
const resultBox = document.getElementById("result");
const thumbnail = document.getElementById("thumbnail");
const videoTitle = document.getElementById("videoTitle");
const qualitySelect = document.getElementById("quality");

let currentUrl = "";

function showStatus(message, type = "") {
    statusBox.textContent = message;
    statusBox.className = "status " + type;
}

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("navigation").classList.toggle("active");
});

document.querySelectorAll("#navigation a").forEach(link => {
    link.addEventListener("click", () => {
        document.getElementById("navigation").classList.remove("active");
    });
});

fetchBtn.addEventListener("click", async () => {
    const url = videoUrl.value.trim();

    if (!url) {
        showStatus("Please paste a Facebook video link.", "error");
        return;
    }

    currentUrl = url;
    resultBox.classList.add("hidden");
    fetchBtn.disabled = true;
    fetchBtn.textContent = "Processing...";
    showStatus("Getting video information. Please wait...");

    try {
        const response = await fetch("/api/info", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({url})
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to process video.");
        }

        videoTitle.textContent = data.title || "Facebook Video";

        if (data.thumbnail) {
            thumbnail.src = data.thumbnail;
            thumbnail.style.display = "block";
        } else {
            thumbnail.style.display = "none";
        }

        qualitySelect.innerHTML = "";

        const qualities = [
            {value: "360", label: "SD - 360p"},
            {value: "720", label: "HD - 720p"},
            {value: "1080", label: "Full HD - 1080p"}
        ];

        qualities.forEach(item => {
            const option = document.createElement("option");
            option.value = item.value;
            option.textContent = item.label;
            qualitySelect.appendChild(option);
        });

        qualitySelect.value = "720";

        resultBox.classList.remove("hidden");
        anotherBtn.classList.remove("hidden");

        ["inputSection", "privacyNote"]
            .forEach(id => document.getElementById(id)?.classList.add("hidden"));


        showStatus("Video information loaded successfully!", "success");

    } catch (error) {
        showStatus(error.message, "error");
    } finally {
        fetchBtn.disabled = false;
        fetchBtn.textContent = "Get Video";
    }
});

downloadBtn.addEventListener("click", async () => {
    if (!currentUrl) {
        showStatus("Please enter a video link first.", "error");
        return;
    }

    downloadBtn.disabled = true;
    downloadBtn.textContent = "Downloading...";
    showStatus("Preparing your video download...");

    try {
        const response = await fetch("/api/download", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                url: currentUrl,
                quality: qualitySelect.value
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "Download failed.");
        }

        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = "facebook_video.mp4";
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);

        anotherBtn.classList.remove("hidden");
        showStatus("Your video download has started!", "success");

    } catch (error) {
        showStatus(error.message, "error");
    } finally {
        downloadBtn.disabled = false;
        downloadBtn.textContent = "Download Video";
    }
});

videoUrl.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        fetchBtn.click();
    }
});


anotherBtn.addEventListener("click", () => {
    currentUrl = "";
    videoUrl.value = "";
    qualitySelect.innerHTML = "";
    thumbnail.src = "";
    videoTitle.textContent = "";

    resultBox.classList.add("hidden");
    anotherBtn.classList.add("hidden");

    ["introTag", "introTitle", "introDescription", "inputSection", "privacyNote"]
        .forEach(id => document.getElementById(id)?.classList.remove("hidden"));
    downloadBtn.classList.remove("hidden");
    downloadBtn.disabled = false;
    downloadBtn.textContent = "Download Video";

    showStatus("");

    videoUrl.focus();
    window.scrollTo({
        top: document.getElementById("home").offsetTop,
        behavior: "smooth"
    });
});
