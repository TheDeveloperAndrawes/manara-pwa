const LITURGIES_DATA = {
  basilian: {
    title: "القداس الباسيلي",
    subtitle: "القداس المعتاد في معظم أيام السنة والآحاد والأصوام",
    audioUrl: "القداس الباسيلي ...القس بقطر نسيم.mp3",
    videoUrl: "https://www.youtube.com/watch?v=mIXcpP-HEgE&t=1s"
  },
  gregorian: {
    title: "القداس الغريغوري",
    subtitle: "يُصلّى غالباً في المناسبات والأعياد السيدية الكبرى",
    audioUrl: "القداس الغريغوري ... القس بقطر نسيم.mp3",
    videoUrl: "https://www.youtube.com/watch?v=ZLDW0BCqRZI"
  },
  cyril: {
    title: "القداس الكيرلسي",
    subtitle: "القداس القديم للقديس كيرلس عمود الدين",
    audioUrl: "القداس الكيرلسى - ابونا ديسقورس فايق",
    videoUrl: "https://www.youtube.com/watch?v=ucZJtcivbOo&t=2s"
  }
};

let currentLiturgyKey = "basilian";
let currentMediaMode = "both";

const tabsEl = document.getElementById("liturgy-tabs");
const modesEl = document.getElementById("media-modes");
const mediaStageEl = document.getElementById("media-stage");
const audioBoxEl = document.getElementById("audio-box");
const videoBoxEl = document.getElementById("video-box");
const audioEl = document.getElementById("liturgy-audio");
const ytAudioWrapperEl = document.getElementById("yt-audio-wrapper");
const ytAudioFrameEl = document.getElementById("yt-audio-frame");
const videoWrapperEl = document.getElementById("video-wrapper");
const audioStatusEl = document.getElementById("audio-status");
const videoStatusEl = document.getElementById("video-status");

function getYoutubeVideoId(url) {
  if (!url) return "";
  const match = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : "";
}

function getYoutubeEmbedUrl(url) {
  const id = getYoutubeVideoId(url);
  return id ? `https://www.youtube.com/embed/${id}` : "";
}

async function isLocalAudioAvailable(url) {
  if (!url || /youtube\.com|youtu\.be/i.test(url)) return false;
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok && (res.headers.get("content-type") || "").toLowerCase().includes("audio");
  } catch {
    return false;
  }
}

function resetAudioPlayers() {
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute("src");
    audioEl.load();
    audioEl.style.display = "none";
  }
  if (ytAudioWrapperEl) {
    ytAudioWrapperEl.style.display = "none";
  }
  if (ytAudioFrameEl) {
    ytAudioFrameEl.src = "";
  }
}

async function renderMedia() {
  const liturgy = LITURGIES_DATA[currentLiturgyKey];
  if (!liturgy) return;

  const ytEmbed = getYoutubeEmbedUrl(liturgy.videoUrl);
  const showAudio = currentMediaMode === "both" || currentMediaMode === "audio";
  const showVideo = currentMediaMode === "both" || currentMediaMode === "video";

  if (audioBoxEl) audioBoxEl.style.display = showAudio ? "block" : "none";
  if (videoBoxEl) videoBoxEl.style.display = showVideo ? "block" : "none";
  if (mediaStageEl) {
    mediaStageEl.style.display = (showAudio || showVideo) ? "grid" : "none";
    mediaStageEl.classList.toggle("single-column", (showAudio && !showVideo) || (!showAudio && showVideo));
  }

  // 1. إدارة الصوت (ملف صوتي فقط بدون تكرار فيديو يوتيوب)
  resetAudioPlayers();
  if (showAudio && audioStatusEl) {
    const hasLocalAudio = await isLocalAudioAvailable(liturgy.audioUrl);
    if (hasLocalAudio && audioEl) {
      audioEl.style.display = "block";
      audioEl.src = liturgy.audioUrl;
      audioStatusEl.textContent = `تشغيل صوت ${liturgy.title} (ملف صوتي)`;
    } else if (/youtube\.com|youtu\.be/i.test(liturgy.audioUrl) && getYoutubeEmbedUrl(liturgy.audioUrl)) {
      const audioEmbed = getYoutubeEmbedUrl(liturgy.audioUrl);
      if (ytAudioWrapperEl && ytAudioFrameEl) {
        ytAudioWrapperEl.style.display = "block";
        ytAudioFrameEl.src = `${audioEmbed}?rel=0&modestbranding=1`;
      }
      audioStatusEl.textContent = `تشغيل صوت ${liturgy.title}`;
    } else {
      audioStatusEl.textContent = "أضف ملف الصوت (.mp3) في audioUrl داخل LITURGIES_DATA لتشغيل الصوت مباشرة.";
    }
  }

  // 2. إدارة الفيديو
  if (showVideo && videoWrapperEl && videoStatusEl) {
    if (ytEmbed) {
      videoWrapperEl.innerHTML = `<iframe src="${ytEmbed}?rel=0" title="فيديو ${liturgy.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
      videoStatusEl.textContent = `فيديو ${liturgy.title}`;
    } else if (liturgy.videoUrl) {
      videoWrapperEl.innerHTML = `<video controls preload="none" src="${liturgy.videoUrl}"></video>`;
      videoStatusEl.textContent = `فيديو ${liturgy.title}`;
    } else {
      videoWrapperEl.innerHTML = `<div class="empty-media">أضف رابط الفيديو في LITURGIES_DATA لعرضه هنا</div>`;
      videoStatusEl.textContent = "";
    }
  } else if (videoWrapperEl) {
    videoWrapperEl.innerHTML = "";
    if (videoStatusEl) videoStatusEl.textContent = "";
  }
}

if (tabsEl) {
  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".liturgy-tab");
    if (!btn) return;
    tabsEl.querySelectorAll(".liturgy-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentLiturgyKey = btn.dataset.liturgy;
    renderMedia();
  });
}

if (modesEl) {
  modesEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".mode-btn");
    if (!btn) return;
    modesEl.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentMediaMode = btn.dataset.mode;
    renderMedia();
  });
}

renderMedia();