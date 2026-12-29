const LITURGIES_DATA = {
  basilian: {
    title: "القداس الباسيلي",
    subtitle: "القداس المعتاد في معظم أيام السنة والآحاد والأصوام",
    audioCandidates: [
      "basilian.mp3",
      "audio/basilian.mp3",
      "القداس الباسيلي ...القس بقطر نسيم.mp3",
      "audio/القداس الباسيلي ...القس بقطر نسيم.mp3"
    ],
    videoUrl: "https://www.youtube.com/watch?v=mIXcpP-HEgE&t=1s"
  },
  gregorian: {
    title: "القداس الغريغوري",
    subtitle: "يُصلّى غالباً في المناسبات والأعياد السيدية الكبرى",
    audioCandidates: [
      "gregorian.mp3",
      "audio/gregorian.mp3",
      "القداس الغريغوري ... القس بقطر نسيم.mp3",
      "audio/القداس الغريغوري ... القس بقطر نسيم.mp3"
    ],
    videoUrl: "https://www.youtube.com/watch?v=ZLDW0BCqRZI"
  },
  cyril: {
    title: "القداس الكيرلسي",
    subtitle: "القداس القديم للقديس كيرلس عمود الدين",
    audioCandidates: [
      "cyril.mp3",
      "audio/cyril.mp3",
      "القداس الكيرلسى - ابونا ديسقورس فايق.mp3",
      "audio/القداس الكيرلسى - ابونا ديسقورس فايق.mp3"
    ],
    videoUrl: "https://www.youtube.com/watch?v=ucZJtcivbOo&t=2s"
  }
};

let currentLiturgyKey = "basilian";
let currentMediaMode = "both";
let audioFallbackToken = 0;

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

function toSafeUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return encodeURI(String(path).replace(/^\/+/, ""));
}

function resetAudioPlayers() {
  if (audioEl) {
    audioEl.onerror = null;
    audioEl.oncanplay = null;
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

function loadAudioWithFallback(liturgy) {
  if (!audioEl || !audioStatusEl) return;

  resetAudioPlayers();
  const token = ++audioFallbackToken;

  const candidates = Array.isArray(liturgy.audioCandidates)
    ? liturgy.audioCandidates.filter(Boolean)
    : [];

  const youtubeCandidate =
    candidates.find((item) => /youtube\.com|youtu\.be/i.test(item)) ||
    liturgy.videoUrl ||
    "";
  const localCandidates = candidates.filter((item) => !/youtube\.com|youtu\.be/i.test(item));

  let index = 0;

  function tryNextLocalSource() {
    if (token !== audioFallbackToken) return;

    if (index >= localCandidates.length) {
      audioEl.pause();
      audioEl.removeAttribute("src");
      audioEl.style.display = "none";

      const embedUrl = getYoutubeEmbedUrl(youtubeCandidate);
      if (embedUrl && ytAudioWrapperEl && ytAudioFrameEl) {
        ytAudioWrapperEl.style.display = "block";
        ytAudioFrameEl.src = `${embedUrl}?rel=0&modestbranding=1`;
        audioStatusEl.textContent = `تشغيل صوت ${liturgy.title} (من يوتيوب)`;
        return;
      }

      audioStatusEl.textContent = `تعذر العثور على ملف الصوت الخاص بـ ${liturgy.title} على السيرفر.`;
      return;
    }

    const candidate = localCandidates[index++];
    const safeSrc = toSafeUrl(candidate);

    audioEl.style.display = "block";
    audioEl.preload = "metadata";
    audioStatusEl.textContent = `جاري تجهيز صوت ${liturgy.title}...`;

    audioEl.oncanplay = () => {
      if (token !== audioFallbackToken) return;
      audioStatusEl.textContent = `تشغيل صوت ${liturgy.title} (ملف صوتي)`;
    };

    audioEl.onerror = () => {
      if (token !== audioFallbackToken) return;
      console.warn("Audio candidate failed:", candidate);
      tryNextLocalSource();
    };

    audioEl.src = safeSrc;
    audioEl.load();
  }

  tryNextLocalSource();
}

function renderMedia() {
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

  if (showAudio) {
    loadAudioWithFallback(liturgy);
  } else {
    audioFallbackToken += 1;
    resetAudioPlayers();
  }

  if (showVideo && videoWrapperEl && videoStatusEl) {
    if (ytEmbed) {
      videoWrapperEl.innerHTML = `<iframe src="${ytEmbed}?rel=0" title="فيديو ${liturgy.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
      videoStatusEl.textContent = `فيديو ${liturgy.title}`;
    } else if (liturgy.videoUrl) {
      videoWrapperEl.innerHTML = `<video controls preload="none" src="${toSafeUrl(liturgy.videoUrl)}"></video>`;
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