// 상단 바 도움말. 문구는 data/help.js, 처리방침 본문은 data/privacy.js만 고친다.
// 로그인 화면과 관리자 화면에는 이 스크립트를 넣지 않는다.

let 도움말탭 = "steps";
let 도움말검색어 = "";
let 도움말펼침 = {};

document.addEventListener("DOMContentLoaded", function () {
  if (document.getElementById("admin-page") || !document.querySelector(".topbar-user")) {
    return;
  }
  도움말버튼넣기();
});

function 도움말버튼넣기() {
  const 묶음 = document.querySelector(".topbar-user");
  if (!묶음 || 묶음.querySelector(".help-icon")) {
    return;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "help-icon";
  버튼.setAttribute("aria-label", "도움말");
  버튼.append(도움말아이콘(), 도움말팁());
  버튼.addEventListener("click", 도움말열기);

  const 장바구니 = 묶음.querySelector(".cart-icon");
  const 이름 = document.getElementById("topbar-name");
  묶음.insertBefore(버튼, 장바구니 || 이름 || 묶음.firstChild);
}

function 도움말아이콘() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  const 원 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  원.setAttribute("cx", "12");
  원.setAttribute("cy", "12");
  원.setAttribute("r", "8.25");
  원.setAttribute("fill", "none");
  원.setAttribute("stroke", "currentColor");
  원.setAttribute("stroke-width", "1.8");
  const 물음 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  물음.setAttribute("d", "M9.6 9.4a2.4 2.4 0 1 1 3.5 2.1c-.6.3-1.1.9-1.1 1.6V14");
  물음.setAttribute("fill", "none");
  물음.setAttribute("stroke", "currentColor");
  물음.setAttribute("stroke-width", "1.8");
  물음.setAttribute("stroke-linecap", "round");
  const 점 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  점.setAttribute("cx", "12");
  점.setAttribute("cy", "17.1");
  점.setAttribute("r", "0.9");
  점.setAttribute("fill", "currentColor");
  그림.append(원, 물음, 점);
  return 그림;
}

function 도움말팁() {
  const 팁 = document.createElement("span");
  팁.className = "help-tip";
  팁.textContent = "도움말";
  return 팁;
}

function 도움말열기() {
  도움말탭 = "steps";
  도움말검색어 = "";
  도움말펼침 = {};
  const 창 = 도움말창준비();
  도움말화면그리기();
  창.hidden = false;
  const 제목 = document.getElementById("help-title");
  if (제목) {
    제목.tabIndex = -1;
    제목.focus();
  }
}

function 도움말닫기() {
  const 창 = document.getElementById("help-modal");
  if (창) {
    창.hidden = true;
  }
  처리방침읽기닫기();
}

function 도움말창준비() {
  let 창 = document.getElementById("help-modal");
  if (창) {
    return 창;
  }
  창 = document.createElement("div");
  창.id = "help-modal";
  창.className = "help-modal";
  창.hidden = true;
  창.setAttribute("role", "dialog");
  창.setAttribute("aria-modal", "true");
  창.setAttribute("aria-labelledby", "help-title");
  창.addEventListener("click", function (이벤트) {
    if (이벤트.target === 창) {
      도움말닫기();
    }
  });

  const 카드 = document.createElement("section");
  카드.className = "help-card";
  카드.addEventListener("click", function (이벤트) {
    이벤트.stopPropagation();
  });

  const 머리 = document.createElement("div");
  머리.className = "help-head";
  const 제목 = document.createElement("h2");
  제목.id = "help-title";
  제목.textContent = "도움말";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "help-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 도움말닫기);
  머리.append(제목, 닫기);

  const 탭 = document.createElement("div");
  탭.className = "help-tabs";
  탭.setAttribute("role", "tablist");
  탭.setAttribute("aria-label", "도움말 종류");
  탭.append(도움말탭버튼("steps", "이용 방법"), 도움말탭버튼("faq", "자주 묻는 질문"));

  const 본문 = document.createElement("div");
  본문.id = "help-body";
  본문.className = "help-body";

  const 발 = document.createElement("div");
  발.className = "help-foot";
  발.appendChild(의견버튼());

  카드.append(머리, 탭, 본문, 발);
  창.appendChild(카드);
  document.body.appendChild(창);

  if (!창.dataset.esc) {
    창.dataset.esc = "1";
    document.addEventListener("keydown", function (이벤트) {
      if (이벤트.key !== "Escape") {
        return;
      }
      const 방침 = document.getElementById("help-privacy");
      if (방침 && !방침.hidden) {
        이벤트.preventDefault();
        처리방침읽기닫기();
        return;
      }
      const 열린창 = document.getElementById("help-modal");
      if (열린창 && !열린창.hidden) {
        이벤트.preventDefault();
        도움말닫기();
      }
    });
  }
  return 창;
}

function 도움말탭버튼(이름, 글자) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "help-tab";
  버튼.setAttribute("role", "tab");
  버튼.dataset.helpTab = 이름;
  버튼.textContent = 글자;
  버튼.addEventListener("click", function () {
    도움말탭 = 이름;
    도움말화면그리기();
  });
  return 버튼;
}

function 의견버튼() {
  const 주소 = 도움말주소(도움말링크("feedbackForm"));
  if (!주소) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "help-feedback is-off";
    버튼.disabled = true;
    버튼.textContent = "의견 보내기 (준비 중)";
    return 버튼;
  }
  const 링크 = document.createElement("a");
  링크.className = "help-feedback";
  링크.href = 주소;
  링크.target = "_blank";
  링크.rel = "noopener";
  링크.textContent = "의견 보내기";
  return 링크;
}

function 도움말화면그리기() {
  const 본문 = document.getElementById("help-body");
  if (!본문) {
    return;
  }
  document.querySelectorAll(".help-tab").forEach(function (버튼) {
    const 켜짐 = 버튼.dataset.helpTab === 도움말탭;
    버튼.classList.toggle("is-on", 켜짐);
    버튼.setAttribute("aria-selected", 켜짐 ? "true" : "false");
  });
  본문.textContent = "";
  if (도움말탭 === "faq") {
    본문.appendChild(질문칸());
  } else {
    본문.appendChild(이용방법칸());
  }
}

function 이용방법칸() {
  const 목록 = document.createElement("ol");
  목록.className = "help-steps";
  const 단계 = typeof HELP_STEPS === "undefined" ? [] : HELP_STEPS;
  단계.forEach(function (단계항목, 순번) {
    const 줄 = document.createElement("li");
    const 번호 = document.createElement("span");
    번호.className = "help-step-no";
    번호.textContent = 단계번호(순번 + 1);
    const 글 = document.createElement("div");
    const 제목 = document.createElement("p");
    제목.className = "help-step-title";
    제목.textContent = 단계항목.title || "";
    const 설명 = document.createElement("p");
    설명.className = "help-step-text";
    설명.textContent = 단계항목.text || "";
    글.append(제목, 설명);
    줄.append(번호, 글);
    목록.appendChild(줄);
  });
  return 목록;
}

function 단계번호(순번) {
  if (순번 >= 1 && 순번 <= 20) {
    return String.fromCharCode(9311 + 순번);
  }
  return String(순번);
}

function 질문칸() {
  const 묶음 = document.createElement("div");
  const 검색 = document.createElement("input");
  검색.type = "search";
  검색.className = "help-search";
  검색.placeholder = "궁금한 내용을 검색해 보세요";
  검색.setAttribute("aria-label", "자주 묻는 질문 검색");
  검색.value = 도움말검색어;
  검색.addEventListener("input", function () {
    도움말검색어 = 검색.value;
    질문목록그리기();
  });
  const 목록 = document.createElement("div");
  목록.id = "help-faq";
  묶음.append(검색, 목록);
  질문목록그리기(목록);
  return 묶음;
}

function 질문목록그리기(자리) {
  const 목록 = 자리 || document.getElementById("help-faq");
  if (!목록) {
    return;
  }
  목록.textContent = "";
  const 찾는말 = 도움말검색어.trim().toLowerCase();
  const 주제들 = typeof HELP_FAQ === "undefined" ? [] : HELP_FAQ;
  let 있음 = false;
  주제들.forEach(function (주제) {
    const 항목들 = (주제.items || []).filter(function (항목) {
      if (!찾는말) {
        return true;
      }
      const 글 = (String(항목.q || "") + " " + String(항목.a || "")).toLowerCase();
      return 글.indexOf(찾는말) !== -1;
    });
    if (!항목들.length) {
      return;
    }
    있음 = true;
    const 소제목 = document.createElement("h3");
    소제목.className = "help-group";
    소제목.textContent = 주제.group || "";
    목록.appendChild(소제목);
    항목들.forEach(function (항목) {
      목록.appendChild(질문항목(항목));
    });
  });
  if (!있음) {
    const 없음 = document.createElement("p");
    없음.className = "help-empty";
    없음.textContent = "해당하는 질문이 없어요.";
    목록.appendChild(없음);
  }
}

function 질문항목(항목) {
  const 상자 = document.createElement("div");
  상자.className = "help-item";
  const 키 = String(항목.q || "");
  const 열림 = !!도움말펼침[키];
  const 질문 = document.createElement("button");
  질문.type = "button";
  질문.className = "help-q";
  질문.setAttribute("aria-expanded", 열림 ? "true" : "false");
  const 글 = document.createElement("span");
  글.className = "help-q-text";
  글.textContent = 키;
  const 화살표 = document.createElement("span");
  화살표.className = "help-chevron";
  화살표.setAttribute("aria-hidden", "true");
  화살표.textContent = "⌄";
  질문.append(글, 화살표);
  질문.addEventListener("click", function () {
    도움말펼침[키] = !도움말펼침[키];
    질문목록그리기();
  });
  상자.appendChild(질문);
  if (열림) {
    const 답 = document.createElement("div");
    답.className = "help-a";
    const 문장 = document.createElement("p");
    문장.textContent = 항목.a || "";
    답.appendChild(문장);
    const 동작 = 질문동작(항목.action);
    if (동작) {
      답.appendChild(동작);
    }
    상자.appendChild(답);
  }
  return 상자;
}

function 질문동작(종류) {
  if (종류 === "privacy") {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "help-action";
    버튼.textContent = "처리방침 다시 보기";
    버튼.addEventListener("click", 처리방침읽기열기);
    return 버튼;
  }
  if (종류 === "openChat") {
    const 주소 = 도움말주소(도움말링크("openChat"));
    if (!주소) {
      const 준비 = document.createElement("p");
      준비.className = "help-action is-off";
      준비.textContent = "준비 중";
      return 준비;
    }
    const 링크 = document.createElement("a");
    링크.className = "help-action";
    링크.href = 주소;
    링크.target = "_blank";
    링크.rel = "noopener";
    링크.textContent = "오픈채팅 열기";
    return 링크;
  }
  return null;
}

function 도움말링크(이름) {
  if (typeof HELP_LINKS === "undefined" || !HELP_LINKS) {
    return "";
  }
  return HELP_LINKS[이름] || "";
}

function 도움말주소(값) {
  const 주소 = String(값 || "").trim();
  if (!/^https?:\/\//i.test(주소)) {
    return "";
  }
  return 주소;
}

function 처리방침읽기열기() {
  let 창 = document.getElementById("help-privacy");
  if (!창) {
    창 = 처리방침읽기만들기();
    document.body.appendChild(창);
  }
  창.hidden = false;
  const 닫기 = 창.querySelector(".help-privacy-close");
  if (닫기) {
    닫기.focus();
  }
}

function 처리방침읽기닫기() {
  const 창 = document.getElementById("help-privacy");
  if (창) {
    창.hidden = true;
  }
}

function 처리방침읽기만들기() {
  const 배경 = document.createElement("div");
  배경.id = "help-privacy";
  배경.className = "help-privacy";
  배경.hidden = true;
  배경.setAttribute("role", "dialog");
  배경.setAttribute("aria-modal", "true");
  배경.setAttribute("aria-labelledby", "help-privacy-title");
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      처리방침읽기닫기();
    }
  });

  const 카드 = document.createElement("section");
  카드.className = "help-privacy-card";

  const 머리 = document.createElement("div");
  머리.className = "help-head";
  const 제목 = document.createElement("h2");
  제목.id = "help-privacy-title";
  제목.textContent = "[행정사] 개인정보 처리방침";
  const 닫기표시 = document.createElement("button");
  닫기표시.type = "button";
  닫기표시.className = "help-close";
  닫기표시.setAttribute("aria-label", "닫기");
  닫기표시.textContent = "×";
  닫기표시.addEventListener("click", 처리방침읽기닫기);
  머리.append(제목, 닫기표시);

  const 운영 = document.createElement("p");
  운영.className = "privacy-operator";
  운영.textContent = "운영자: 가천대학교 행정학과 학생회";

  const 본문 = document.createElement("div");
  본문.className = "privacy-body";
  const 조항 = typeof PRIVACY_POLICY === "undefined" ? [] : PRIVACY_POLICY;
  조항.forEach(function (조) {
    const 소제목 = document.createElement("h3");
    소제목.textContent = 조.title || "";
    본문.appendChild(소제목);
    (조.paragraphs || []).forEach(function (문단) {
      const 글 = document.createElement("p");
      글.textContent = 문단;
      본문.appendChild(글);
    });
  });

  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "ghost-button help-privacy-close";
  닫기.textContent = "닫기";
  닫기.addEventListener("click", 처리방침읽기닫기);

  카드.append(머리, 운영, 본문, 닫기);
  배경.appendChild(카드);
  return 배경;
}
