// 새로고침
history.scrollRestoration = "manual";

window.addEventListener("load", function () {
  resetSearch();
  history.replaceState(null, "", "#main");
  window.scrollTo(0, pageTop(currentPage));
});

// 검색
const searchInput = document.getElementById("search-input");
const searchResults = document.getElementById("search-result");
const resultScroll = document.querySelector(".result-scroll");

let searchRequestId = 0;

searchInput.autocomplete = "off";

function resetSearch() {
  searchRequestId++;
  searchInput.value = "";
  searchResults.replaceChildren();
  resultScroll.scrollTop = 0;
}

function searchMusic(keyword, requestId) {
  return new Promise(function (resolve, reject) {
    const callback = "reChordSearch" + requestId;
    const script = document.createElement("script");
    const params = new URLSearchParams({
      term: keyword,
      entity: "song",
      limit: "20",
      callback: callback,
    });

    const timer = setTimeout(function () {
      window[callback] = function () {};
      reject();
    }, 12000);

    function cleanup() {
      clearTimeout(timer);
      delete window[callback];
      script.remove();
    }

    window[callback] = function (data) {
      script.onload = cleanup;
      if (Array.isArray(data?.results)) {
        resolve(data);
      } else {
        reject();
      }
    };

    script.onload = function () {
      cleanup();
      reject();
    };

    script.onerror = function () {
      cleanup();
      reject();
    };

    script.src = `https://itunes.apple.com/search?${params}`;
    document.head.appendChild(script);
  });
}

document
  .querySelector(".search-form")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const keyword = searchInput.value.trim();

    if (!keyword) {
      resetSearch();
      return;
    }

    const requestId = ++searchRequestId;
    let data;

    try {
      // 음악 API 데이터 가져오기
      data = await searchMusic(keyword, requestId);
    } catch {
      if (requestId === searchRequestId) {
        alert("검색 실패");
      }
      return;
    }

    if (requestId !== searchRequestId) {
      return;
    }

    searchResults.replaceChildren();
    resultScroll.scrollTop = 0;

    // 검색 결과 출력
    data.results.forEach(function (track, index) {
      const row = searchResults.insertRow();

      row.insertCell().textContent = index + 1;
      row.insertCell().textContent = track.trackName;
      row.insertCell().textContent = track.artistName;
      row.insertCell().textContent = track.collectionName;
    });
  });

const playerAudio = document.getElementById("player-audio");
const playerVolume = document.getElementById("player-volume");
const playerVolumeIcon = document.getElementById("player-volume-icon");
const playerPlay = document.getElementById("player-play");
const playerProgress = document.getElementById("player-progress");
const playerLp = document.getElementById("player-lp");
const playerTitle = document.getElementById("player-title");
const playerArtist = document.getElementById("player-artist");
const playerPrev = document.getElementById("player-prev");
const playerNext = document.getElementById("player-next");
const playlistItems = document.querySelectorAll(".playlist-item");

let currentTrack = 0;

// 볼륨 조절
playerAudio.volume = Number(playerVolume.value);

playerVolume.addEventListener("input", function () {
  playerAudio.volume = Number(playerVolume.value);

  if (playerAudio.volume === 0) {
    playerVolumeIcon.src = "assets/volume-down.png";
  } else {
    playerVolumeIcon.src = "assets/volume-up.png";
  }
});

// 음원 연결
playerAudio.src = playlistItems[currentTrack].dataset.src;

// 재생 및 일시정지
playerPlay.addEventListener("click", async function () {
  if (playerAudio.paused) {
    try {
      await playerAudio.play();
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("재생 불가.");
      }
    }
  } else {
    playerAudio.pause();
  }
});

// 재생 진행바
playerAudio.addEventListener("timeupdate", function () {
  if (playerAudio.duration) {
    playerProgress.value =
      (playerAudio.currentTime / playerAudio.duration) * 100;
  }
});

playerProgress.addEventListener("input", function () {
  if (playerAudio.duration) {
    playerAudio.currentTime =
      (playerProgress.value / 100) * playerAudio.duration;
  }
});

// 음악 재생 종료
playerAudio.addEventListener("ended", function () {
  playerProgress.value = 0;
  playerAudio.currentTime = 0;
  updatePlayer(false);
});

// 플레이어 LP 회전
function updatePlayer(playing) {
  playerLp.style.animationPlayState = playing ? "running" : "paused";
  playerPlay.textContent = playing ? "⏸" : "▶";
  playerPlay.setAttribute("aria-label", playing ? "일시정지" : "재생");
}

playerAudio.addEventListener("playing", function () {
  updatePlayer(true);
});

playerAudio.addEventListener("pause", function () {
  updatePlayer(false);
});

// 플레이리스트
playlistItems[currentTrack].classList.add("active");

// 곡 변경
function changeTrack(index) {
  playlistItems[currentTrack].classList.remove("active");
  currentTrack = index;

  const item = playlistItems[index];
  const spans = item.querySelectorAll("span");

  item.classList.add("active");
  playerTitle.textContent = spans[1].textContent;
  playerArtist.textContent = spans[2].textContent;

  playerAudio.pause();
  playerAudio.src = item.dataset.src;

  // LP 회전 초기화
  playerLp.style.animation = "none";
  void playerLp.offsetWidth;
  playerLp.style.animation = "";
  updatePlayer(false);
  playerProgress.value = 0;
}

// 플레이리스트 클릭
playlistItems.forEach(function (item, index) {
  item.addEventListener("click", function () {
    changeTrack(index);
  });
});

// 곡 재생
playerPrev.addEventListener("click", function () {
  if (currentTrack > 0) {
    changeTrack(currentTrack - 1);
  }
});

playerNext.addEventListener("click", function () {
  if (currentTrack < playlistItems.length - 1) {
    changeTrack(currentTrack + 1);
  }
});

// 페이지
const pages = Array.from(document.querySelectorAll("main > section"));
const pageScrollbar = document.querySelector(".page-scrollbar");
const header = document.querySelector("header");
const footer = document.querySelector("footer");

let currentPage = 0;
let isScrolling = false;

pages.forEach(function (page, index) {
  if (index !== currentPage) {
    page.classList.add("page-out");
    page.inert = true;
  }
});

footer.inert = true;

function pageTop(index) {
  return index === 0 ? 0 : pages[index].offsetTop;
}

// 페이지 전환
function movePage(nextPage) {
  if (
    isScrolling ||
    nextPage === currentPage ||
    nextPage < 0 ||
    nextPage >= pages.length
  ) {
    return;
  }

  isScrolling = true;

  if (pages[currentPage].id === "discover") {
    resetSearch();
  }

  // 스크롤바
  const start = window.scrollY;
  const end = pageTop(nextPage);
  const duration = 550;
  const startTime = performance.now();

  pages[currentPage].classList.add("page-out");
  pages[currentPage].inert = true;
  pages[nextPage].classList.remove("page-out");
  header.inert = true;
  footer.inert = true;

  function animate(now) {
    const progress = Math.min(Math.max(now - startTime, 0) / duration, 1);
    const ease =
      progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;

    window.scrollTo(0, start + (end - start) * ease);

    if (progress < 1) {
      requestAnimationFrame(animate);
      return;
    }

    currentPage = nextPage;
    history.replaceState(null, "", "#" + pages[currentPage].id);
    pages[currentPage].inert = false;
    header.inert = currentPage !== 0;
    footer.inert = currentPage !== pages.length - 1;
    pageScrollbar.style.setProperty("--page", currentPage);
    window.scrollTo(0, pageTop(currentPage));
    isScrolling = false;
  }

  requestAnimationFrame(animate);
}

// 스크롤바 클릭
pageScrollbar.addEventListener("click", function (event) {
  const ratio = event.clientY / window.innerHeight;
  movePage(Math.floor(ratio * pages.length));
});

// 상단 메뉴 클릭
header.querySelectorAll('a[href^="#"]').forEach(function (link) {
  const pageIndex = pages.findIndex(function (page) {
    return `#${page.id}` === link.hash;
  });

  if (pageIndex === -1) {
    return;
  }

  link.addEventListener("click", function (event) {
    event.preventDefault();
    movePage(pageIndex);
  });
});

// TOP 버튼
footer.querySelector("a").addEventListener("click", function (event) {
  event.preventDefault();
  movePage(0);
});

window.addEventListener("resize", function () {
  if (!isScrolling) {
    window.scrollTo(0, pageTop(currentPage));
  }
});

window.addEventListener("keydown", function (event) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.target.closest("input, textarea, select, [contenteditable]")
  ) {
    return;
  }

  if (event.key === "ArrowDown" || event.key === "PageDown") {
    event.preventDefault();
    movePage(currentPage + 1);
  } else if (event.key === "ArrowUp" || event.key === "PageUp") {
    event.preventDefault();
    movePage(currentPage - 1);
  }
});

// 마우스 휠
window.addEventListener(
  "wheel",
  function (event) {
    if (
      event.ctrlKey ||
      (resultScroll.contains(event.target) &&
        resultScroll.scrollHeight > resultScroll.clientHeight)
    ) {
      return;
    }

    event.preventDefault();

    if (event.deltaY > 0) {
      movePage(currentPage + 1);
    } else if (event.deltaY < 0) {
      movePage(currentPage - 1);
    }
  },
  { passive: false },
);
