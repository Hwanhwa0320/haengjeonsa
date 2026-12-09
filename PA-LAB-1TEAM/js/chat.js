// 시연용 채팅 화면.
// true면 내가 보낸 뒤 상대가 잠깐 입력하다가 답장한다. 끄려면 false로 바꾼다.
const AUTO_REPLY = true;

const 자동답장문장 = [
  "좋아요! 저도 관심 있었어요",
  "언제 회의하면 좋을까요?",
  "네, 같이 해볼게요",
  "역할 나눠 보면 좋겠어요",
  "자료는 제가 한번 찾아볼게요",
  "이번 주 중으로 일정 맞춰 봐요",
  "좋네요. 방향만 정하면 바로 시작할 수 있어요",
  "저도 그 공모전 보고 있었어요"
];

let 열린대화아이디 = "";
let 답장타이머 = [];

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("chat-preview")) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }

  대화불러오기();
  대화창준비();
  학생고르기준비();
  채팅목록그리기();

  document.getElementById("new-chat").addEventListener("click", 학생고르기열기);
  document.getElementById("reset-chat").addEventListener("click", 시연되돌리기);
  주소로대화열기(학생);

  // 다른 창에서 대화가 저장되면 이 창의 목록과 열린 대화도 다시 그린다.
  window.addEventListener("storage", function (이벤트) {
    if (이벤트.key !== 대화저장키 && 이벤트.key !== "행정사_정지") {
      return;
    }
    if (열린대화아이디) {
      상대메시지읽음(열린대화아이디, 학생.학번);
      대화내용그리기();
    }
    채팅목록그리기();
  });
});

function 채팅목록그리기() {
  const 칸 = document.getElementById("chat-preview");
  if (!칸) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }
  칸.textContent = "";
  const 목록 = 내대화목록(학생.학번).filter(function (대화) {
    const 상대 = 학생찾기(상대학번(대화, 학생.학번));
    return 상대 && (typeof 정지중인가 !== "function" || !정지중인가(상대.공개아이디));
  }).slice(0, 5);
  if (목록.length === 0) {
    const 없음 = document.createElement("p");
    없음.className = "chat-empty";
    없음.textContent = "아직 대화가 없어요";
    칸.appendChild(없음);
    return;
  }
  const 지금 = new Date();
  목록.forEach(function (대화) {
    칸.appendChild(채팅줄(대화, 학생.학번, 지금));
  });
}

function 채팅줄(대화, 내학번, 지금) {
  const 상대 = 학생찾기(상대학번(대화, 내학번));
  const 마지막 = 마지막메시지(대화);
  const 안읽음 = 안읽은수(대화, 내학번);

  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "chat-row";

  const 아이콘 = document.createElement("span");
  아이콘.className = "chat-avatar";
  아이콘.textContent = 닉첫글자(상대);

  const 본문 = document.createElement("span");
  본문.className = "chat-row-body";

  const 위 = document.createElement("span");
  위.className = "chat-row-top";
  const 이름 = document.createElement("span");
  이름.className = "chat-row-name";
  이름.textContent = 상대 ? 상대.닉네임 : "학생";
  const 시간 = document.createElement("span");
  시간.className = "chat-row-time";
  시간.textContent = 마지막 ? 상대시간(new Date(마지막.시간), 지금) : "";
  위.append(이름, 시간);

  const 아래 = document.createElement("span");
  아래.className = "chat-row-bottom";
  const 내용 = document.createElement("span");
  내용.className = "chat-row-text";
  내용.textContent = 마지막 ? 마지막.내용.replace(/\s+/g, " ") : "아직 메시지가 없어요";
  아래.appendChild(내용);
  if (안읽음 > 0) {
    const 뱃지 = document.createElement("span");
    뱃지.className = "chat-unread";
    뱃지.textContent = String(안읽음);
    아래.appendChild(뱃지);
  }

  본문.append(위, 아래);
  버튼.append(아이콘, 본문);
  버튼.addEventListener("click", function () {
    대화창열기(대화.id);
  });
  return 버튼;
}

function 대화창준비() {
  const 창 = document.createElement("section");
  창.id = "chat-window";
  창.className = "chat-window";
  창.hidden = true;

  const 머리 = document.createElement("div");
  머리.className = "chat-window-head";
  const 글 = document.createElement("div");
  const 이름 = document.createElement("button");
  이름.type = "button";
  이름.id = "chat-peer-name";
  이름.className = "chat-peer-name";
  이름.addEventListener("click", function () {
    const 공개아이디 = 이름.dataset.publicId;
    if (공개아이디) {
      window.location.href = "profile.html?id=" + encodeURIComponent(공개아이디);
    }
  });
  const 소속 = document.createElement("p");
  소속.id = "chat-peer-meta";
  소속.className = "chat-peer-meta";
  const 입력중 = document.createElement("p");
  입력중.id = "chat-typing";
  입력중.className = "chat-typing";
  입력중.hidden = true;
  입력중.textContent = "입력 중…";
  글.append(이름, 소속, 입력중);

  const 도구 = document.createElement("div");
  도구.className = "chat-window-tools";
  const 더보기 = document.createElement("button");
  더보기.type = "button";
  더보기.className = "chat-more";
  더보기.setAttribute("aria-label", "대화 메뉴");
  더보기.setAttribute("aria-expanded", "false");
  더보기.textContent = "⋯";
  const 메뉴 = document.createElement("div");
  메뉴.id = "chat-more-menu";
  메뉴.className = "chat-more-menu";
  메뉴.hidden = true;
  const 신고 = document.createElement("button");
  신고.type = "button";
  신고.className = "report-text";
  신고.textContent = "신고하기";
  신고.addEventListener("click", function () {
    메뉴.hidden = true;
    더보기.setAttribute("aria-expanded", "false");
    const 공개아이디 = 창.dataset.publicId || "";
    if (공개아이디 && typeof 신고창열기 === "function") {
      신고창열기(공개아이디);
    }
  });
  메뉴.appendChild(신고);
  더보기.addEventListener("click", function (이벤트) {
    이벤트.stopPropagation();
    const 열림 = 메뉴.hidden;
    메뉴.hidden = !열림;
    더보기.setAttribute("aria-expanded", 열림 ? "true" : "false");
  });
  document.addEventListener("click", function () {
    메뉴.hidden = true;
    더보기.setAttribute("aria-expanded", "false");
  });
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "chat-close";
  닫기.setAttribute("aria-label", "대화 닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 대화창닫기);
  도구.append(더보기, 메뉴, 닫기);
  머리.append(글, 도구);

  const 안내 = document.createElement("p");
  안내.className = "chat-notice";
  안내.textContent = "연락처는 팀원이 확정된 뒤 공유하는 걸 권장해요";

  const 기록 = document.createElement("div");
  기록.id = "chat-log";
  기록.className = "chat-log";

  const 입력줄 = document.createElement("form");
  입력줄.className = "chat-form";
  const 칸 = document.createElement("textarea");
  칸.id = "chat-input";
  칸.rows = 1;
  칸.placeholder = "메시지를 입력하세요";
  칸.addEventListener("keydown", function (이벤트) {
    if (이벤트.key === "Enter" && !이벤트.shiftKey) {
      이벤트.preventDefault();
      보내기시도();
    }
  });
  const 보내기 = document.createElement("button");
  보내기.type = "submit";
  보내기.className = "chat-send";
  보내기.textContent = "보내기";
  입력줄.append(칸, 보내기);
  입력줄.addEventListener("submit", function (이벤트) {
    이벤트.preventDefault();
    보내기시도();
  });

  창.append(머리, 안내, 기록, 입력줄);
  document.body.appendChild(창);
}

// home.html?chat=u03 처럼 공개아이디가 있으면 그 학생과의 대화창을 연다.
function 주소로대화열기(학생) {
  const 공개아이디 = new URLSearchParams(window.location.search).get("chat");
  if (!공개아이디 || typeof 공개아이디로찾기 !== "function") {
    return;
  }
  const 상대 = 공개아이디로찾기(공개아이디);
  if (!상대 || 상대.학번 === 학생.학번) {
    return;
  }
  const 대화 = 대화열거나만들기(학생.학번, 상대.학번);
  대화창열기(대화.id);
}

function 대화창열기(대화아이디) {
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }
  if (typeof 패널닫기 === "function") {
    패널닫기();
  }
  학생고르기닫기();
  열린대화아이디 = 대화아이디;
  상대메시지읽음(대화아이디, 학생.학번);
  입력중표시(false);
  const 창 = document.getElementById("chat-window");
  창.hidden = false;
  대화내용그리기();
  채팅목록그리기();
  const 입력 = document.getElementById("chat-input");
  if (입력 && !입력.disabled) {
    입력.focus();
  }
}

function 대화창닫기() {
  열린대화아이디 = "";
  답장멈추기();
  입력중표시(false);
  const 창 = document.getElementById("chat-window");
  if (창) {
    창.hidden = true;
  }
  학생고르기닫기();
}

function 대화내용그리기() {
  const 학생 = 로그인한학생가져오기();
  const 대화 = 대화하나(열린대화아이디);
  const 기록 = document.getElementById("chat-log");
  if (!학생 || !대화 || !기록) {
    return;
  }
  const 상대 = 학생찾기(상대학번(대화, 학생.학번));
  const 정지 = 상대 && typeof 정지중인가 === "function" && 정지중인가(상대.공개아이디);
  const 이름버튼 = document.getElementById("chat-peer-name");
  const 창 = document.getElementById("chat-window");
  if (창) {
    창.dataset.publicId = 상대 && 상대.공개아이디 ? 상대.공개아이디 : "";
  }
  이름버튼.textContent = 정지 ? "이용이 제한된 학생" : (상대 ? 상대.닉네임 : "학생");
  이름버튼.disabled = !!정지;
  이름버튼.dataset.publicId = 정지 ? "" : (상대 && 상대.공개아이디 ? 상대.공개아이디 : "");
  document.getElementById("chat-peer-meta").textContent = 정지 || !상대 ? "" : "행정학과 · " + 상대.학년 + "학년";
  메시지잠금(!!정지);

  기록.textContent = "";
  let 이전날 = "";
  (대화.메시지 || []).forEach(function (메시지) {
    const 시각 = new Date(메시지.시간);
    const 날 = 날짜키(시각);
    if (날 !== 이전날) {
      기록.appendChild(날짜줄(시각));
      이전날 = 날;
    }
    기록.appendChild(말풍선(메시지, 메시지.보낸학번 === 학생.학번, 시각));
  });
  기록.scrollTop = 기록.scrollHeight;
}

function 날짜줄(시각) {
  const 줄 = document.createElement("p");
  줄.className = "chat-date";
  const 요일 = "일월화수목금토"[시각.getDay()];
  줄.textContent = (시각.getMonth() + 1) + "월 " + 시각.getDate() + "일 (" + 요일 + ")";
  return 줄;
}

function 말풍선(메시지, 내것인가, 시각) {
  const 줄 = document.createElement("div");
  줄.className = "chat-bubble-row" + (내것인가 ? " is-mine" : "");
  const 풍선 = document.createElement("p");
  풍선.className = "chat-bubble";
  풍선.textContent = 메시지.내용;
  const 시간 = document.createElement("span");
  시간.className = "chat-bubble-time";
  시간.textContent = 두자리(시각.getHours()) + ":" + 두자리(시각.getMinutes());
  줄.append(풍선, 시간);
  return 줄;
}

function 보내기시도() {
  const 학생 = 로그인한학생가져오기();
  const 칸 = document.getElementById("chat-input");
  if (!학생 || !칸 || !열린대화아이디) {
    return;
  }
  const 내용 = 칸.value.trim();
  if (!내용 || 칸.disabled) {
    return;
  }
  const 대화 = 대화하나(열린대화아이디);
  const 상대 = 대화 ? 학생찾기(상대학번(대화, 학생.학번)) : null;
  if (상대 && typeof 정지중인가 === "function" && 정지중인가(상대.공개아이디)) {
    return;
  }
  칸.value = "";
  메시지추가(열린대화아이디, 학생.학번, 내용);
  대화내용그리기();
  채팅목록그리기();
  자동답장예약(열린대화아이디, 상대학번(대화하나(열린대화아이디), 학생.학번));
}

function 메시지잠금(잠금) {
  const 칸 = document.getElementById("chat-input");
  const 버튼 = document.querySelector(".chat-send");
  if (칸) {
    칸.disabled = 잠금;
    칸.placeholder = 잠금 ? "메시지를 보낼 수 없어요" : "메시지를 입력하세요";
  }
  if (버튼) {
    버튼.disabled = 잠금;
  }
}

function 자동답장예약(대화아이디, 상대학번값) {
  const 상대 = 학생찾기(상대학번값);
  if (!AUTO_REPLY || !상대학번값 || (상대 && typeof 정지중인가 === "function" && 정지중인가(상대.공개아이디))) {
    return;
  }
  const 기다림 = 1000 + Math.floor(Math.random() * 1000);
  const 첫번째 = setTimeout(function () {
    if (열린대화아이디 === 대화아이디) {
      입력중표시(true);
    }
    const 작성 = 2000 + Math.floor(Math.random() * 1000);
    const 두번째 = setTimeout(function () {
      const 문장 = 자동답장문장[Math.floor(Math.random() * 자동답장문장.length)];
      메시지추가(대화아이디, 상대학번값, 문장);
      if (열린대화아이디 === 대화아이디) {
        상대메시지읽음(대화아이디, 로그인한학생가져오기().학번);
        입력중표시(false);
        대화내용그리기();
      }
      채팅목록그리기();
    }, 작성);
    답장타이머.push(두번째);
  }, 기다림);
  답장타이머.push(첫번째);
}

function 답장멈추기() {
  답장타이머.forEach(function (번호) {
    clearTimeout(번호);
  });
  답장타이머 = [];
}

function 입력중표시(보임) {
  const 글 = document.getElementById("chat-typing");
  if (글) {
    글.hidden = !보임;
  }
}

function 학생고르기준비() {
  const 배경 = document.createElement("div");
  배경.id = "chat-picker";
  배경.className = "chat-picker";
  배경.hidden = true;
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      학생고르기닫기();
    }
  });

  const 상자 = document.createElement("div");
  상자.className = "chat-picker-card";
  const 머리 = document.createElement("div");
  머리.className = "chat-picker-head";
  const 제목 = document.createElement("h2");
  제목.textContent = "새 대화";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "chat-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 학생고르기닫기);
  머리.append(제목, 닫기);
  const 목록 = document.createElement("div");
  목록.id = "chat-picker-list";
  목록.className = "chat-picker-list";
  상자.append(머리, 목록);
  배경.appendChild(상자);
  document.body.appendChild(배경);
}

function 학생고르기열기() {
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }
  if (typeof 패널닫기 === "function") {
    패널닫기();
  }
  const 목록 = document.getElementById("chat-picker-list");
  목록.textContent = "";
  const 명단 = (typeof 학생명단 === "undefined" ? [] : 학생명단)
    .filter(function (사람) {
      return 사람.학번 !== 학생.학번 && (typeof 정지중인가 !== "function" || !정지중인가(사람.공개아이디));
    })
    .slice()
    .sort(function (가, 나) {
      return 가.학년 - 나.학년 || 가.닉네임.localeCompare(나.닉네임, "ko");
    });

  명단.forEach(function (사람) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "chat-picker-row";
    const 이름 = document.createElement("span");
    이름.className = "chat-row-name";
    이름.textContent = 사람.닉네임;
    const 소속 = document.createElement("span");
    소속.className = "chat-peer-meta";
    소속.textContent = "행정학과 · " + 사람.학년 + "학년";
    버튼.append(이름, 소속);
    버튼.addEventListener("click", function () {
      const 대화 = 대화열거나만들기(학생.학번, 사람.학번);
      학생고르기닫기();
      대화창열기(대화.id);
    });
    목록.appendChild(버튼);
  });
  document.getElementById("chat-picker").hidden = false;
}

function 학생고르기닫기() {
  const 창 = document.getElementById("chat-picker");
  if (창) {
    창.hidden = true;
  }
}

function 시연되돌리기() {
  const 확인 = window.confirm("시연 대화를 처음 상태로 되돌릴까요?");
  if (!확인) {
    return;
  }
  답장멈추기();
  시연대화초기화();
  대화창닫기();
  채팅목록그리기();
}

function 학생찾기(학번) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  return 명단.find(function (사람) {
    return 사람.학번 === 학번;
  }) || null;
}

function 닉첫글자(학생) {
  if (!학생 || !학생.닉네임) {
    return "?";
  }
  return 학생.닉네임.trim().charAt(0);
}

function 상대시간(시각, 지금) {
  const 차이 = 지금.getTime() - 시각.getTime();
  if (차이 < 60000) {
    return "방금";
  }
  if (차이 < 3600000) {
    return Math.floor(차이 / 60000) + "분 전";
  }
  const 오늘 = new Date(지금.getFullYear(), 지금.getMonth(), 지금.getDate());
  const 그날 = new Date(시각.getFullYear(), 시각.getMonth(), 시각.getDate());
  const 일수 = Math.round((오늘.getTime() - 그날.getTime()) / 86400000);
  if (일수 <= 0) {
    return Math.max(1, Math.floor(차이 / 3600000)) + "시간 전";
  }
  if (일수 === 1) {
    return "어제";
  }
  return 두자리(시각.getMonth() + 1) + "." + 두자리(시각.getDate());
}

function 날짜키(시각) {
  return 시각.getFullYear() + "-" + 시각.getMonth() + "-" + 시각.getDate();
}

function 두자리(수) {
  return String(수).padStart(2, "0");
}
