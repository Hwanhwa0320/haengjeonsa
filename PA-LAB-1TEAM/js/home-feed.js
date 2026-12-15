(function () {
  "use strict";

  const 피드 = document.getElementById("home-feed");
  if (!피드) return;

  const 페이지크기 = 6;
  const 새로고침간격 = 15000;
  const 카드들 = new Map();
  let 표시개수 = 기록된개수();
  let 불러오는중 = false;
  let 목록표시됨 = false;
  let 중단 = false;
  let 타이머 = null;

  function 기록된개수() {
    const 개수 = history.state?.homeFeedCount;
    return Number.isSafeInteger(개수) && 개수 >= 페이지크기 ? 개수 : 페이지크기;
  }

  function 요소(태그, 클래스, 텍스트) {
    const 노드 = document.createElement(태그);
    if (클래스) 노드.className = 클래스;
    if (텍스트) 노드.textContent = 텍스트;
    return 노드;
  }

  const 상태 = 요소("p", "home-feed-status", "게시물을 불러오는 중이에요.");
  상태.setAttribute("role", "status");
  const 목록 = 요소("div", "home-feed-list");
  const 더불러오기 = 요소("button", "ghost-button home-feed-more", "게시물 더 불러오기");
  const 다시읽기 = 요소("button", "ghost-button home-feed-retry", "다시 불러오기");
  더불러오기.hidden = true;
  다시읽기.hidden = true;
  더불러오기.type = "button";
  다시읽기.type = "button";
  피드.append(상태, 목록, 더불러오기, 다시읽기);

  function 카드만들기(게시물) {
    const 카드 = 요소("article", "home-post");
    const 작성자 = 요소("p", "home-post-publisher", "학생회 · 공식 소식");
    const 제목 = 요소("h3", "home-post-title");
    const 등록시각 = 요소("time", "home-post-time");
    const 사진자리 = 요소("div", "home-post-media");
    사진자리.hidden = true;
    const 본문 = 요소("p", "home-post-body");
    본문.id = "home-post-body-" + 게시물.id;
    const 펼치기 = 요소("button", "home-post-expand");
    펼치기.type = "button";
    펼치기.setAttribute("aria-controls", 본문.id);
    const 상태 = { 카드, 제목, 등록시각, 사진자리, 본문, 펼치기, 펼쳐짐: false };
    펼치기.addEventListener("click", () => {
      상태.펼쳐짐 = !상태.펼쳐짐;
      본문표시(상태);
    });
    카드.append(작성자, 제목, 등록시각, 사진자리, 본문, 펼치기);
    return 상태;
  }

  function 본문표시(항목) {
    const 내용 = 항목.내용;
    const 글자 = Array.from(내용);
    const 줄 = 내용.split("\n");
    const 긴본문 = 글자.length > 180 || 줄.length > 3;
    const 미리보기 = Array.from(줄.slice(0, 3).join("\n")).slice(0, 180).join("").trimEnd();
    항목.본문.textContent = 긴본문 && !항목.펼쳐짐 ? 미리보기 + "…" : 내용;
    항목.펼치기.hidden = !긴본문;
    항목.펼치기.setAttribute("aria-expanded", String(항목.펼쳐짐));
    항목.펼치기.textContent = 항목.펼쳐짐 ? "접기" : "더보기";
    항목.펼치기.setAttribute("aria-label", 항목.제목.textContent + " " + 항목.펼치기.textContent);
  }

  function 카드내용(항목, 게시물) {
    if (항목.제목.textContent !== 게시물.title || 항목.내용 !== 게시물.body) {
      항목.제목.textContent = 게시물.title;
      항목.내용 = 게시물.body;
      본문표시(항목);
      const 첨부사진 = 항목.사진자리.firstElementChild;
      if (첨부사진) 첨부사진.alt = 게시물.title + " 첨부 사진";
    }
    if (항목.등록시각.dateTime !== 게시물.published_at) {
      항목.등록시각.dateTime = 게시물.published_at;
      항목.등록시각.textContent = PostStore.formatTime(게시물.published_at);
    }
    // 갱신 시 같은 사진은 다시 요청하지 않는다.
    if (항목.사진버전 === 게시물.image_version) return;
    항목.사진버전 = 게시물.image_version;
    항목.사진자리.hidden = true;
    항목.사진자리.replaceChildren();
    if (!게시물.image_version) return;
    사진불러오기(항목, 게시물);
  }

  async function 사진불러오기(항목, 게시물) {
    try {
      const 사진값 = await PostStore.getPublishedImage(게시물.id, 게시물.image_version);
      if (항목.사진버전 !== 게시물.image_version) return;
      if (typeof 사진값 !== "string" || !사진값.startsWith("data:image/jpeg;base64,")) {
        항목.사진버전 = undefined;
        return;
      }
      const 이미지 = 요소("img", "home-post-image");
      이미지.alt = 항목.제목.textContent + " 첨부 사진";
      이미지.decoding = "async";
      이미지.addEventListener("error", () => {
        if (항목.사진버전 === 게시물.image_version) 항목.사진자리.hidden = true;
      }, { once: true });
      이미지.src = 사진값;
      항목.사진자리.replaceChildren(이미지);
      항목.사진자리.hidden = false;
    } catch {
      if (항목.사진버전 === 게시물.image_version) 항목.사진버전 = undefined;
    }
  }

  function 목록갱신(게시물들) {
    const 표시할ID = new Set(게시물들.map((게시물) => 게시물.id));
    for (const [id, 항목] of 카드들) {
      if (표시할ID.has(id)) continue;
      항목.카드.remove();
      카드들.delete(id);
    }
    const 포커스 = 목록.contains(document.activeElement) ? document.activeElement : null;
    let 기준 = 목록.firstElementChild;
    for (const 게시물 of 게시물들) {
      const 항목 = 카드들.get(게시물.id) ?? 카드만들기(게시물);
      카드들.set(게시물.id, 항목);
      카드내용(항목, 게시물);
      if (항목.카드 !== 기준) 목록.insertBefore(항목.카드, 기준);
      기준 = 항목.카드.nextElementSibling;
    }
    if (포커스?.isConnected && document.activeElement !== 포커스) 포커스.focus({ preventScroll: true });
  }

  async function 읽기(목표개수 = 표시개수, 기록 = false) {
    if (중단 || 불러오는중) return;
    const 탐색항목 = history.state?.socialEntry;
    불러오는중 = true;
    더불러오기.disabled = true;
    다시읽기.disabled = true;
    try {
      const 게시물들 = [];
      let 시작 = 0;
      while (시작 <= 목표개수) {
        const 개수 = Math.min(30, 목표개수 + 1 - 시작);
        const 페이지 = await PostStore.listPublished({ limit: 개수, offset: 시작 });
        게시물들.push(...페이지);
        if (페이지.length < 개수) break;
        시작 += 페이지.length;
      }
      if (중단 || history.state?.socialEntry !== 탐색항목) return;
      표시개수 = 목표개수;
      if (기록) history.replaceState({ ...history.state, homeFeedCount: 표시개수 }, "");
      const 항목 = [...new Map(게시물들.map((게시물) => [게시물.id, 게시물])).values()];
      목록갱신(항목.slice(0, 표시개수));
      목록표시됨 = true;
      더불러오기.hidden = 항목.length <= 표시개수;
      다시읽기.hidden = true;
      상태.hidden = 항목.length > 0;
      상태.textContent = 상태.hidden ? "" : "아직 등록된 홍보 게시물이 없어요.";
    } catch {
      if (중단 || history.state?.socialEntry !== 탐색항목) return;
      상태.textContent = 목록표시됨
        ? "새 게시물을 확인하지 못했어요."
        : "게시물을 불러오지 못했어요.";
      상태.hidden = false;
      다시읽기.hidden = false;
    } finally {
      불러오는중 = false;
      더불러오기.disabled = false;
      다시읽기.disabled = false;
      if (!중단 && history.state?.socialEntry !== 탐색항목) window.queueMicrotask(보일때갱신);
    }
  }

  function 보일때갱신() {
    if (!document.hidden && (!window.socialCurrentView || window.socialCurrentView() === "home")) 읽기(기록된개수());
  }

  function 자동갱신시작() {
    중단 = false;
    보일때갱신();
    if (타이머 === null) 타이머 = window.setInterval(보일때갱신, 새로고침간격);
    window.addEventListener("focus", 보일때갱신);
    window.addEventListener("social:viewchange", 보일때갱신);
    document.addEventListener("visibilitychange", 보일때갱신);
  }

  function 자동갱신중지() {
    중단 = true;
    window.clearInterval(타이머);
    타이머 = null;
    window.removeEventListener("focus", 보일때갱신);
    window.removeEventListener("social:viewchange", 보일때갱신);
    document.removeEventListener("visibilitychange", 보일때갱신);
  }

  다시읽기.addEventListener("click", () => 읽기());
  더불러오기.addEventListener("click", () => 읽기(표시개수 + 페이지크기, true));
  window.addEventListener("pagehide", 자동갱신중지);
  window.addEventListener("pageshow", 자동갱신시작);
  자동갱신시작();
})();
