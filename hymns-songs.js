const dropBtn = document.querySelector(".dropbtn");
const dropdownContent = document.querySelector(".dropdown-content");

dropBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    dropdownContent.classList.toggle("show");
});

window.addEventListener("click", function () {
    if (dropdownContent.classList.contains("show")) {
        dropdownContent.classList.remove("show");
    }
});

const darkModeBtn = document.getElementById("dark-mode");
const lightModeBtn = document.getElementById("light-mode");

function enableLightMode() {
    document.body.classList.add("light-mode");
    localStorage.setItem("theme", "light");
}

function enableDarkMode() {
    document.body.classList.remove("light-mode");
    localStorage.setItem("theme", "dark");
}

if (localStorage.getItem("theme") === "light") {
    enableLightMode();
}

lightModeBtn.addEventListener("click", function (e) {
    e.preventDefault();
    enableLightMode();
    dropdownContent.classList.remove("show");
});

darkModeBtn.addEventListener("click", function (e) {
    e.preventDefault();
    enableDarkMode();
    dropdownContent.classList.remove("show");
});

const songsData = [
    {
        id: "peace-song",
        category: "تأمل وسلام",
        title: "سلامك يا رب يملأ قلبي",
        audio: "",
        lyrics: "<p>سلامك يا رب يملأ قلبي، وفي حضرتك أجد راحتي وأماني.</p>"
    },
    {
        id: "trust-song",
        category: "إيمان ورجاء",
        title: "أنت راعيّ وأنت معيني",
        audio: "",
        lyrics: "<p>مهما طال الليل واشتدت الريح، يدي في يدك ولا أخاف أبداً.</p>"
    }
];

const songsGrid = document.getElementById("songs-grid");
const songCategory = document.getElementById("song-category");
const songTitle = document.getElementById("song-title");
const songAudio = document.getElementById("song-audio");
const songLyrics = document.getElementById("song-lyrics");

let selectedSongId = songsData[0].id;

function loadSong(song) {
    selectedSongId = song.id;
    songCategory.textContent = song.category;
    songTitle.textContent = song.title;
    songLyrics.innerHTML = song.lyrics;

    if (song.audio) {
        songAudio.src = song.audio;
    } else {
        songAudio.removeAttribute("src");
        songAudio.load();
    }
    renderSongsGrid();
}

function renderSongsGrid() {
    songsGrid.innerHTML = "";
    songsData.forEach(function (song) {
        const card = document.createElement("div");
        card.className = "song-card" + (song.id === selectedSongId ? " active" : "");
        card.innerHTML = `<small>${song.category}</small><h3>${song.title}</h3>`;
        card.addEventListener("click", function () {
            loadSong(song);
        });
        songsGrid.appendChild(card);
    });
}

loadSong(songsData[0]);