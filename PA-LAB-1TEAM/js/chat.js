// 채팅 화면. 대화는 Supabase에 저장하고, 학번은 서버로 보내지 않는다.
// 자동 답장은 쓰지 않는다. 상대가 직접 보낸 메시지만 보인다.
const 채팅연결문구 = "채팅 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";
const 보내기실패문구 = "메시지를 보내지 못했어요. 다시 시도해 주세요.";

let 열린방아이디 = "";
let 열린상대아이디 = "";
let 열린방종류 = "";
let 열린인원 = 0;
let 열린멤버 = [];
let 고른초대 = {};
let 보인메시지 = {};
let 마지막날 = "";
let 기록준비 = false;
let 대기메시지 = [];
let 보내는중 = false;
let 방구독끄기 = function () {};
let 목록구독끄기 = function () {};
let 목록번호 = 0;
let 대화목록 = [];
let 대화검색칸 = null;
let 대화열기번호 = 0;
let 고른매칭공모전 = "";
let 매칭요청들 = [];
let 매칭누름중 = false;
let 차단확인타이머 = 0;
let 차단확인중 = false;

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("chat-preview")) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }
  const 내아이디 = 내공개아이디(학생);
  if (!내아이디) {
    return;
  }

  대화창준비();
  대화검색준비();
  매칭창준비();
  학생고르기준비();
  초대창준비();
  참여자창준비();
  document.getElementById("new-chat").addEventListener("click", 학생고르기열기);
  목록구독끄기 = subscribeMyRooms(내아이디, function (페이로드) {
    채팅목록그리기();
    if (매칭안내인가(페이로드)) {
      if (typeof 진행공모전그리기 === "function") {
        진행공모전그리기();
      }
      팀변경알리기();
    }
  });
  if (typeof 진행공모전그리기 === "function") {
    진행공모전그리기();
  }
  프로필먼저받기().then(function () {
    채팅목록그리기();
  }).catch(function () {
    채팅목록그리기();
  });
  주소로대화열기(내아이디);
  window.addEventListener("pagehide", 구독모두끄기);
  window.addEventListener("social:viewchange", function (이벤트) {
    if (이벤트.detail && 이벤트.detail.view === "messages") {
      채팅목록그리기();
    } else if (document.getElementById("message-detail")) {
      대화창닫기();
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      대화읽음저장(열린방아이디, 내아이디);
      채팅목록그리기();
      열린방차단다시받기();
    }
  });
  window.addEventListener("social:blockchange", function (이벤트) {
    const 상세 = 이벤트.detail || {};
    if (상세.blocked && 열린방종류 === "dm" && 상세.targetId && 상세.targetId === 열린상대아이디) {
      이용불가방닫기("현재 이용할 수 없는 채팅방이에요.");
      return;
    }
    채팅목록그리기();
  });

});

function 내공개아이디(학생) {
  if (!학생) {
    return "";
  }
  if (typeof 공개아이디로찾기 === "function" && 학생.공개아이디) {
    return 학생.공개아이디;
  }
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 사람 = 명단.find(function (항목) {
    return 항목.학번 === 학생.학번;
  });
  return 사람 && 사람.공개아이디 ? 사람.공개아이디 : "";
}

function 프로필먼저받기() {
  const 아이디들 = (typeof 학생명단 === "undefined" ? [] : 학생명단).map(function (사람) {
    return 사람.공개아이디;
  });
  if (typeof getProfiles !== "function") {
    return Promise.reject(new Error(프로필연결문구));
  }
  return getProfiles(아이디들).catch(function (오류) {
    if (typeof 프로필오류보이기 === "function") {
      프로필오류보이기();
    }
    return Promise.reject(오류);
  });
}

function 상대학생(공개아이디) {
  if (!공개아이디 || typeof 공개아이디로찾기 !== "function") {
    return null;
  }
  return 공개아이디로찾기(공개아이디);
}

function 상대닉네임(공개아이디) {
  const 사람 = 상대학생(공개아이디);
  if (!사람) {
    return "학생";
  }
  const 원본 = typeof 프로필원본 === "function" ? 프로필원본(사람) : 사람;
  return 원본.닉네임 || 사람.닉네임 || "학생";
}

function 매칭안내인가(페이로드) {
  const 행 = 페이로드 && 페이로드.new;
  if (!행) {
    return false;
  }
  if (행.kind === "system") {
    return true;
  }
  const 본문 = String(행.body || "");
  if (typeof 안내문장인가 === "function" && 안내문장인가(본문)) {
    return true;
  }
  return 본문.indexOf("매칭") !== -1 || 본문.indexOf("팀이 확정") !== -1;
}

function 구독모두끄기() {
  방구독끄기();
  방구독끄기 = function () {};
  목록구독끄기();
  목록구독끄기 = function () {};
  차단확인타이머정리();
}

function 차단확인타이머정리() {
  if (차단확인타이머) {
    window.clearInterval(차단확인타이머);
    차단확인타이머 = 0;
  }
}

function 차단확인타이머시작() {
  차단확인타이머정리();
  if (열린방종류 !== "dm" || !열린상대아이디 || !열린방아이디) {
    return;
  }
  차단확인타이머 = window.setInterval(function () {
    if (document.visibilityState !== "visible") {
      return;
    }
    열린방차단다시받기();
  }, 15000);
}

function 팀변경알리기() {
  window.dispatchEvent(new CustomEvent("social:datachange", { detail: { source: "team" } }));
}

function 대화검색준비() {
  const 목록 = document.getElementById("chat-preview");
  if (!document.getElementById("messages-panel") || !목록) {
    return;
  }
  대화검색칸 = document.createElement("input");
  대화검색칸.type = "search";
  대화검색칸.className = "chat-search";
  대화검색칸.placeholder = "대화 검색";
  대화검색칸.setAttribute("aria-label", "이름 또는 메시지로 대화 검색");
  대화검색칸.disabled = true;
  대화검색칸.addEventListener("input", 대화목록표시);
  목록.before(대화검색칸);
}

function 대화목록표시() {
  const 칸 = document.getElementById("chat-preview");
  const 검색어 = 대화검색칸 ? 대화검색칸.value.trim().toLocaleLowerCase("ko-KR") : "";
  const 보일목록 = 대화목록.filter(function (방) {
    return [방.otherName, 방.lastMessage && 방.lastMessage.body].some(function (내용) {
      return String(내용 || "").toLocaleLowerCase("ko-KR").includes(검색어);
    });
  });
  칸.textContent = "";
  if (!보일목록.length) {
    const 없음 = document.createElement("p");
    없음.className = "chat-empty";
    없음.textContent = 검색어 ? "검색 결과가 없어요" : "아직 대화가 없어요";
    칸.appendChild(없음);
    return;
  }
  const 지금 = new Date();
  보일목록.forEach(function (방) {
    칸.appendChild(채팅줄(방, 지금));
  });
}

function 채팅목록그리기() {
  const 칸 = document.getElementById("chat-preview");
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  if (!칸 || !내아이디) {
    return;
  }
  const 번호 = ++목록번호;
  if (!window.sb || typeof listMyRooms !== "function") {
    연결실패표시(칸);
    return;
  }
  listMyRooms(내아이디).then(function (목록) {
    if (번호 !== 목록번호 || !칸) {
      return;
    }
    대화목록 = 목록 || [];
    const 안읽음 = 대화목록.reduce(function (합계, 방) {
      return 합계 + (방.unread || 0);
    }, 0);
    document.querySelectorAll("[data-message-count]").forEach(function (배지) {
      배지.hidden = 안읽음 === 0;
      배지.textContent = String(안읽음);
    });
    if (대화검색칸) {
      대화검색칸.disabled = false;
    }
    대화목록표시();
    캐시로열린방확인();
  }).catch(function (오류) {
    if (번호 !== 목록번호) {
      return;
    }
    if (오류 && 오류.code === "BLOCK_LOOKUP") {
      차단조회실패표시(칸);
      return;
    }
    연결실패표시(칸);
  });
}

function 차단조회실패표시(칸) {
  if (!칸) {
    return;
  }
  칸.textContent = "";
  const 글 = document.createElement("p");
  글.className = "chat-empty";
  글.textContent = typeof 차단조회문구 === "string"
    ? 차단조회문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  const 다시 = document.createElement("button");
  다시.type = "button";
  다시.className = "ghost-button block-retry";
  다시.textContent = "다시 시도";
  다시.addEventListener("click", function () {
    채팅목록그리기();
  });
  칸.append(글, 다시);
}

function 채팅목록안내(문구) {
  const 목록 = document.getElementById("chat-preview");
  let 칸 = document.getElementById("chat-block-note");
  if (!칸 && 목록) {
    칸 = document.createElement("p");
    칸.id = "chat-block-note";
    칸.className = "chat-empty";
    칸.hidden = true;
    목록.before(칸);
  }
  if (!칸) {
    return;
  }
  칸.textContent = 문구 || "";
  칸.hidden = !문구;
}

function 이용불가방닫기(문구) {
  대화창닫기();
  채팅목록안내(문구 || "현재 이용할 수 없는 채팅방이에요.");
  채팅목록그리기();
}

function 캐시로열린방확인() {
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  if (열린방종류 !== "dm" || !열린상대아이디 || !나) {
    return;
  }
  if (typeof 양방향아이디 === "undefined" || !양방향아이디 || 양방향주인 !== 나) {
    return;
  }
  if (양방향아이디.has(열린상대아이디)) {
    이용불가방닫기("현재 이용할 수 없는 채팅방이에요.");
  }
}

function 열린방차단다시받기() {
  if (차단확인중 || 열린방종류 !== "dm" || !열린상대아이디 || !열린방아이디) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 방 = 열린방아이디;
  if (!나 || typeof isBlockedBetween !== "function") {
    이용불가방닫기(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    return;
  }
  차단확인중 = true;
  isBlockedBetween(나, 열린상대아이디).then(function (막힘) {
    if (열린방아이디 !== 방) {
      return;
    }
    if (막힘) {
      이용불가방닫기("현재 이용할 수 없는 채팅방이에요.");
    }
  }).catch(function () {
    if (열린방아이디 === 방) {
      이용불가방닫기(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }).then(function () {
    차단확인중 = false;
  });
}

function 연결실패표시(칸) {
  if (!칸) {
    return;
  }
  칸.textContent = "";
  const 글 = document.createElement("p");
  글.className = "chat-empty";
  글.textContent = 채팅연결문구;
  칸.appendChild(글);
}

function 채팅줄(방, 지금) {
  const 마지막 = 방.lastMessage;
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "chat-row";
  버튼.dataset.roomId = 방.id;
  if (방.id === 열린방아이디) {
    버튼.classList.add("is-active");
    버튼.setAttribute("aria-current", "true");
  }

  const 아이콘 = document.createElement("span");
  아이콘.className = "chat-avatar";
  if (방.type === "group") {
    아이콘.classList.add("chat-avatar-group");
    아이콘.appendChild(여러사람아이콘());
  } else {
    아이콘.textContent = 닉첫글자(방.otherName);
  }

  const 본문 = document.createElement("span");
  본문.className = "chat-row-body";

  const 위 = document.createElement("span");
  위.className = "chat-row-top";
  const 이름 = document.createElement("span");
  이름.className = "chat-row-name";
  이름.textContent = 방.type === "group"
    ? (방.otherName || "단체 대화") + " " + (방.memberCount || 0) + "/4"
    : (방.otherName || "학생");
  const 시간 = document.createElement("span");
  시간.className = "chat-row-time";
  시간.textContent = 마지막 ? 채팅시각(new Date(마지막.createdAt), 지금) : "";
  위.append(이름, 시간);

  const 아래 = document.createElement("span");
  아래.className = "chat-row-bottom";
  const 내용 = document.createElement("span");
  내용.className = "chat-row-text";
  내용.textContent = 마지막 ? 마지막.body.replace(/\s+/g, " ") : "아직 메시지가 없어요";
  아래.appendChild(내용);
  if (방.unread > 0) {
    const 뱃지 = document.createElement("span");
    뱃지.className = "chat-unread";
    뱃지.textContent = String(방.unread);
    아래.appendChild(뱃지);
  }

  본문.append(위, 아래);
  버튼.append(아이콘, 본문);
  버튼.addEventListener("click", function () {
    대화창열기(방.id, 방.otherId, 방.otherName, 방.type);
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
  이름.addEventListener("click", function (이벤트) {
    if (열린방종류 === "group") {
      이벤트.preventDefault();
      참여자창열기();
      return;
    }
    const 공개아이디 = 이름.dataset.publicId;
    if (공개아이디) {
      window.location.href = "profile.html?id=" + encodeURIComponent(공개아이디);
    }
  });
  const 소속 = document.createElement("p");
  소속.id = "chat-peer-meta";
  소속.className = "chat-peer-meta";
  글.append(이름, 소속);

  const 도구 = document.createElement("div");
  도구.className = "chat-window-tools";
  const 초대 = document.createElement("button");
  초대.type = "button";
  초대.id = "chat-invite";
  초대.className = "chat-invite";
  초대.setAttribute("aria-label", "초대하기");
  초대.appendChild(사람추가아이콘());
  초대.addEventListener("click", 초대버튼누름);
  const 더보기 = document.createElement("button");
  더보기.type = "button";
  더보기.id = "chat-more";
  더보기.className = "chat-more";
  더보기.setAttribute("aria-label", "대화 메뉴");
  더보기.setAttribute("aria-expanded", "false");
  더보기.hidden = true;
  더보기.textContent = "⋯";
  const 메뉴 = document.createElement("div");
  메뉴.id = "chat-more-menu";
  메뉴.className = "chat-more-menu";
  메뉴.hidden = true;
  const 참여자메뉴 = document.createElement("button");
  참여자메뉴.type = "button";
  참여자메뉴.id = "chat-members-menu";
  참여자메뉴.className = "chat-menu-item";
  참여자메뉴.hidden = true;
  참여자메뉴.textContent = "참여자";
  참여자메뉴.addEventListener("click", function () {
    메뉴.hidden = true;
    더보기.setAttribute("aria-expanded", "false");
    참여자창열기();
  });
  메뉴.appendChild(참여자메뉴);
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
  닫기.setAttribute("aria-label", document.getElementById("message-detail") ? "대화 목록으로 돌아가기" : "대화 닫기");
  닫기.textContent = document.getElementById("message-detail") ? "‹" : "×";
  닫기.addEventListener("click", function () {
    const 선택한대화 = document.querySelector("#messages-panel .chat-row.is-active");
    대화창닫기();
    if (document.getElementById("message-detail")) {
      (선택한대화 || document.getElementById("new-chat")).focus();
    }
  });
  도구.append(초대, 더보기, 메뉴, 닫기);
  머리.append(글, 도구);

  const 매칭바 = document.createElement("div");
  매칭바.id = "chat-match";
  매칭바.className = "chat-match";
  매칭바.hidden = true;
  const 매칭힌트 = document.createElement("p");
  매칭힌트.id = "chat-match-hint";
  매칭힌트.className = "chat-match-hint";
  매칭힌트.hidden = true;
  const 매칭버튼 = document.createElement("button");
  매칭버튼.type = "button";
  매칭버튼.id = "chat-match-button";
  매칭버튼.className = "chat-match-button";
  매칭버튼.textContent = "매칭하기";
  매칭버튼.addEventListener("click", 매칭버튼누름);
  const 매칭알림칸 = document.createElement("p");
  매칭알림칸.id = "chat-match-note";
  매칭알림칸.className = "chat-match-note";
  매칭알림칸.hidden = true;
  매칭바.append(매칭힌트, 매칭버튼, 매칭알림칸);

  const 안내 = document.createElement("p");
  안내.className = "chat-notice";
  안내.textContent = "연락처는 팀원이 확정된 뒤 공유하는 걸 권장해요";

  const 기록 = document.createElement("div");
  기록.id = "chat-log";
  기록.className = "chat-log";

  const 입력줄 = document.createElement("form");
  입력줄.className = "chat-form";
  const 오류 = document.createElement("p");
  오류.id = "chat-send-error";
  오류.className = "chat-send-error";
  오류.hidden = true;
  const 칸 = document.createElement("textarea");
  칸.id = "chat-input";
  칸.rows = 1;
  칸.maxLength = 1000;
  칸.placeholder = "메시지를 입력하세요";
  칸.addEventListener("keydown", function (이벤트) {
    if (이벤트.key === "Enter" && !이벤트.shiftKey && !이벤트.isComposing) {
      이벤트.preventDefault();
      보내기시도();
    }
  });
  const 보내기 = document.createElement("button");
  보내기.type = "submit";
  보내기.className = "chat-send";
  보내기.textContent = "보내기";
  const 입력묶음 = document.createElement("div");
  입력묶음.className = "chat-form-row";
  입력묶음.append(칸, 보내기);
  입력줄.append(오류, 입력묶음);
  입력줄.addEventListener("submit", function (이벤트) {
    이벤트.preventDefault();
    보내기시도();
  });

  const 질문 = document.createElement("div");
  질문.id = "chat-ask";
  질문.className = "chat-ask";
  질문.hidden = true;
  const 질문글 = document.createElement("p");
  질문글.id = "chat-ask-text";
  const 질문버튼 = document.createElement("div");
  질문버튼.className = "chat-ask-actions";
  const 질문확인 = document.createElement("button");
  질문확인.type = "button";
  질문확인.id = "chat-ask-yes";
  질문확인.className = "primary-button";
  질문확인.textContent = "나가기";
  const 질문취소 = document.createElement("button");
  질문취소.type = "button";
  질문취소.className = "ghost-button";
  질문취소.textContent = "취소";
  질문취소.addEventListener("click", function () {
    질문.hidden = true;
  });
  질문버튼.append(질문취소, 질문확인);
  질문.append(질문글, 질문버튼);
  창.append(머리, 매칭바, 안내, 기록, 질문, 입력줄);
  const 상세 = document.getElementById("message-detail");
  (상세 || document.body).appendChild(창);
}

// home.html?chat=u03 처럼 공개아이디가 있으면 그 학생과의 대화창을 연다.
// home.html?room=방아이디 는 팝업에서 단체·팀 채팅으로 들어올 때 쓴다.
function 주소로대화열기(내아이디) {
  const 주소 = new URLSearchParams(window.location.search);
  const 방주소 = 주소.get("room") || "";
  if (방주소) {
    주소로방열기(내아이디, 방주소);
    return;
  }
  const 공개아이디 = 주소.get("chat") || 주소.get("dm");
  const 공모전 = 주소.get("contest") || "";
  if (!공개아이디) {
    return;
  }
  const 상대 = 상대학생(공개아이디);
  if (!상대 || 상대.공개아이디 === 내아이디) {
    return;
  }
  if (typeof window.socialNavigate === "function") {
    window.socialNavigate("messages");
  }
  const 조회문구 = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  if (typeof isBlockedBetween !== "function") {
    채팅목록안내(조회문구);
    return;
  }
  isBlockedBetween(내아이디, 상대.공개아이디).then(function (막힘) {
    if (막힘) {
      채팅목록안내("현재 이용할 수 없는 채팅방이에요.");
      return;
    }
    새대화열기(내아이디, 상대.공개아이디, 공모전, "현재 이용할 수 없는 채팅방이에요.");
  }).catch(function () {
    채팅목록안내(조회문구);
  });
}

// 팝업으로 넘어온 방. 참여가 확인된 뒤에만 연다. 내용은 여기서 보여 주지 않는다.
function 주소로방열기(내아이디, 방아이디) {
  if (!window.sb || !방아이디) {
    return;
  }
  const 조회문구 = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  window.sb.from("rooms").select("id, type, title").eq("id", 방아이디).maybeSingle().then(function (방결과) {
    if (방결과.error || !방결과.data) {
      return null;
    }
    return window.sb.from("room_members").select("user_id").eq("room_id", 방아이디).then(function (멤버결과) {
      if (멤버결과.error || !멤버결과.data) {
        return;
      }
      const 멤버 = 멤버결과.data.map(function (행) {
        return 행.user_id;
      });
      if (멤버.indexOf(내아이디) === -1) {
        return;
      }
      const 방 = 방결과.data;
      if (방.type === "dm") {
        const 상대 = 멤버.filter(function (아이디) {
          return 아이디 !== 내아이디;
        })[0] || "";
        if (!상대 || typeof isBlockedBetween !== "function") {
          채팅목록안내(조회문구);
          return;
        }
        isBlockedBetween(내아이디, 상대).then(function (막힘) {
          if (막힘) {
            채팅목록안내("현재 이용할 수 없는 채팅방이에요.");
            return;
          }
          대화창열기(방.id, 상대, 상대닉네임(상대), "dm");
        }).catch(function () {
          채팅목록안내(조회문구);
        });
        return;
      }
      대화창열기(방.id, "", 방.title || "단체 대화", 방.type || "group");
    });
  }).catch(function () {});
}

function 새대화열기(내아이디, 상대아이디, 공모전, 막힌문구) {
  const 번호 = ++대화열기번호;
  const 안내 = 막힌문구 || "현재 대화를 시작할 수 없어요.";
  if (typeof isBlockedBetween !== "function") {
    채팅목록안내(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    return;
  }
  const 조회문구 = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  isBlockedBetween(내아이디, 상대아이디).then(function (막힘) {
    if (번호 !== 대화열기번호) {
      return;
    }
    if (막힘) {
      채팅목록안내(안내);
      return;
    }
    getOrCreateDmRoom(내아이디, 상대아이디).then(function (방) {
      if (!방 || 번호 !== 대화열기번호) {
        return;
      }
      채팅목록안내("");
      대화창열기(방.id, 상대아이디, 상대닉네임(상대아이디), 방.type || "dm", 공모전);
    }).catch(function (오류) {
      if (번호 !== 대화열기번호) {
        return;
      }
      if (오류 && (오류.code === "CHAT_BLOCKED" || (typeof 차단서버코드 === "function" && 차단서버코드(오류) === "USER_BLOCKED"))) {
        채팅목록안내(안내);
        return;
      }
      if (오류 && 오류.code === "BLOCK_LOOKUP") {
        채팅목록안내(조회문구);
        return;
      }
      연결실패표시(document.getElementById("chat-preview"));
    });
  }).catch(function () {
    if (번호 !== 대화열기번호) {
      return;
    }
    채팅목록안내(조회문구);
  });
}

function 대화창열기(방아이디, 상대아이디, 표시이름, 종류, 공모전) {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  if (!학생 || !내아이디 || !방아이디) {
    return;
  }
  대화열기번호 += 1;
  const 번호 = 대화열기번호;
  방구독끄기();
  방구독끄기 = function () {};
  차단확인타이머정리();
  const 기록 = document.getElementById("chat-log");
  if (기록) {
    기록.textContent = "";
  }
  if ((종류 || "dm") === "dm" && 상대아이디) {
    const 창 = document.getElementById("chat-window");
    if (창) {
      창.hidden = true;
    }
    대화상세상태(false);
    if (typeof isBlockedBetween !== "function") {
      이용불가방닫기(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    isBlockedBetween(내아이디, 상대아이디).then(function (막힘) {
      if (번호 !== 대화열기번호) {
        return;
      }
      if (막힘) {
        이용불가방닫기("현재 이용할 수 없는 채팅방이에요.");
        return;
      }
      대화창채우기(방아이디, 상대아이디, 표시이름, 종류 || "dm", 공모전);
    }).catch(function () {
      if (번호 !== 대화열기번호) {
        return;
      }
      이용불가방닫기(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    });
    return;
  }
  대화창채우기(방아이디, 상대아이디, 표시이름, 종류, 공모전);
}

function 대화창채우기(방아이디, 상대아이디, 표시이름, 종류, 공모전) {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  if (!학생 || !내아이디 || !방아이디) {
    return;
  }
  if (typeof 패널닫기 === "function") {
    패널닫기();
  }
  if (document.getElementById("message-detail") && typeof window.socialNavigate === "function") {
    window.socialNavigate("messages");
  }
  학생고르기닫기();
  채팅목록안내("");
  방구독끄기();
  열린방아이디 = 방아이디;
  열린상대아이디 = 상대아이디 || "";
  열린방종류 = 종류 || "";
  고른매칭공모전 = 공모전 || "";
  매칭요청들 = [];
  매칭누름중 = false;
  매칭알림("");
  매칭창닫기();
  열린인원 = 0;
  열린멤버 = [];
  보인메시지 = {};
  마지막날 = "";
  기록준비 = false;
  대기메시지 = [];
  보내기오류("");
  const 창 = document.getElementById("chat-window");
  창.hidden = false;
  대화상세상태(true);
  창.dataset.publicId = 열린상대아이디;
  창.dataset.peerName = 표시이름 || "";
  대화머리그리기();
  const 기록 = document.getElementById("chat-log");
  기록.textContent = "";

  const 이방 = 방아이디;
  const 이번기록 = 보인메시지;
  getMessages(이방, 내아이디).then(function (메시지들) {
    if (보인메시지 !== 이번기록) {
      return;
    }
    (메시지들 || []).forEach(function (메시지) {
      메시지붙이기(메시지, false);
    });
    빈대화안내();
    기록준비 = true;
    대기메시지.forEach(function (메시지) {
      메시지붙이기(메시지, false);
    });
    대기메시지 = [];
    기록.scrollTop = 기록.scrollHeight;
    대화읽음저장(이방, 내아이디);
  }).catch(function () {
    if (보인메시지 !== 이번기록) {
      return;
    }
    기록.textContent = "";
    const 글 = document.createElement("p");
    글.className = "chat-empty";
    글.textContent = 채팅연결문구;
    기록.appendChild(글);
  });

  방구독끄기 = subscribeRoom(이방, function (메시지) {
    if (보인메시지 !== 이번기록) {
      return;
    }
    if (열린방종류 === "dm" && typeof 양방향아이디 !== "undefined" && 양방향아이디 && 양방향아이디.has(열린상대아이디)) {
      이용불가방닫기("현재 이용할 수 없는 채팅방이에요.");
      return;
    }
    if (!기록준비) {
      대기메시지.push(메시지);
      return;
    }
    const 새로붙음 = 메시지붙이기(메시지, true);
    if (메시지.kind === "system") {
      인원다시읽기(이방);
      매칭상태불러오기();
    }
    if (새로붙음 && 메시지.senderId !== 내아이디 && 메시지.kind !== "system") {
      대화읽음저장(이방, 내아이디);
    }
  });

  인원다시읽기(이방);
  매칭바맞추기();
  매칭상태불러오기();
  차단확인타이머시작();
  const 입력 = document.getElementById("chat-input");
  if (입력 && !입력.disabled) {
    입력.focus();
  }
}

function 대화읽음저장(방아이디, 내아이디) {
  const 창 = document.getElementById("chat-window");
  if (!방아이디 || 방아이디 !== 열린방아이디 || !기록준비 || document.hidden || !창 || 창.closest("[hidden]")) {
    return;
  }
  markRead(방아이디, 내아이디).then(채팅목록그리기).catch(function () {});
}

function 대화상세상태(열림) {
  const 패널 = document.getElementById("messages-panel");
  if (!패널) {
    return;
  }
  패널.classList.toggle("has-open-chat", 열림);
  const 빈상세 = 패널.querySelector("[data-message-empty], #message-detail-empty");
  if (빈상세) {
    빈상세.hidden = 열림;
  }
  패널.querySelectorAll(".chat-row").forEach(function (줄) {
    const 선택 = 열림 && 줄.dataset.roomId === 열린방아이디;
    줄.classList.toggle("is-active", 선택);
    if (선택) {
      줄.setAttribute("aria-current", "true");
    } else {
      줄.removeAttribute("aria-current");
    }
  });
}

function 대화창닫기() {
  대화열기번호 += 1;
  방구독끄기();
  방구독끄기 = function () {};
  차단확인타이머정리();
  열린방아이디 = "";
  열린상대아이디 = "";
  열린방종류 = "";
  고른매칭공모전 = "";
  매칭요청들 = [];
  매칭누름중 = false;
  매칭창닫기();
  열린인원 = 0;
  열린멤버 = [];
  보인메시지 = {};
  마지막날 = "";
  기록준비 = false;
  대기메시지 = [];
  보내는중 = false;
  const 질문층 = document.getElementById("chat-ask");
  if (질문층) {
    질문층.hidden = true;
  }
  초대창닫기();
  참여자창닫기();
  const 창 = document.getElementById("chat-window");
  if (창) {
    창.hidden = true;
  }
  대화상세상태(false);
  학생고르기닫기();
}

function 대화머리그리기() {
  const 사람 = 상대학생(열린상대아이디);
  const 이름버튼 = document.getElementById("chat-peer-name");
  const 창 = document.getElementById("chat-window");
  const 단체 = 열린방종류 === "group";
  const 초대 = document.getElementById("chat-invite");
  if (창) {
    창.dataset.publicId = 단체 ? "" : 열린상대아이디;
  }
  const 참여자메뉴 = document.getElementById("chat-members-menu");
  const 더보기 = document.getElementById("chat-more");
  if (참여자메뉴) {
    참여자메뉴.hidden = !단체;
  }
  if (더보기) {
    더보기.hidden = !단체;
    if (!단체) {
      더보기.setAttribute("aria-expanded", "false");
      const 메뉴 = document.getElementById("chat-more-menu");
      if (메뉴) {
        메뉴.hidden = true;
      }
    }
  }
  if (단체) {
    const 제목 = (창 && 창.dataset.peerName) || "단체 대화";
    이름버튼.textContent = 제목 + " " + 열린인원 + "/4";
    이름버튼.disabled = false;
    이름버튼.dataset.publicId = "";
    document.getElementById("chat-peer-meta").textContent = "";
  } else {
    이름버튼.textContent = 사람 ? 상대닉네임(열린상대아이디) : (창 && 창.dataset.peerName ? 창.dataset.peerName : "학생");
    이름버튼.disabled = !사람;
    이름버튼.dataset.publicId = 사람 ? 열린상대아이디 : "";
    document.getElementById("chat-peer-meta").textContent = 사람 ? "행정학과 · " + 사람.학년 + "학년" : "";
  }
  if (초대) {
    const 가득 = 단체 && 열린인원 >= 4;
    초대.disabled = false;
    초대.classList.toggle("is-dim", 가득);
    초대.setAttribute("aria-disabled", 가득 ? "true" : "false");
  }
  메시지잠금(false);
  매칭바맞추기();
}

// 이미 그린 id는 다시 그리지 않는다. 실시간으로 내 메시지가 한 번 더 와도 걸러진다.
function 메시지붙이기(메시지, 스크롤) {
  if (!메시지 || !메시지.id || 보인메시지[메시지.id]) {
    return false;
  }
  const 기록 = document.getElementById("chat-log");
  const 학생 = 로그인한학생가져오기();
  if (!기록 || !학생) {
    return false;
  }
  보인메시지[메시지.id] = true;
  빈대화안내지우기();
  const 시각 = new Date(메시지.createdAt);
  const 날 = 날짜키(시각);
  if (날 !== 마지막날) {
    기록.appendChild(날짜줄(시각));
    마지막날 = 날;
  }
  if (메시지.kind === "system") {
    기록.appendChild(안내줄(메시지.body));
  } else {
    기록.appendChild(말풍선(메시지, 메시지.senderId === 내공개아이디(학생), 시각));
  }
  if (스크롤) {
    기록.scrollTop = 기록.scrollHeight;
  }
  return true;
}

function 빈대화안내() {
  if (열린방종류 !== "dm") {
    return;
  }
  const 기록 = document.getElementById("chat-log");
  if (!기록 || 기록.querySelector(".chat-bubble, .chat-system, .chat-start-hint")) {
    return;
  }
  const 글 = document.createElement("p");
  글.className = "chat-start-hint";
  글.textContent = "첫 메시지를 보내 대화를 시작해 보세요.";
  기록.appendChild(글);
}

function 빈대화안내지우기() {
  const 안내 = document.querySelector(".chat-start-hint");
  if (안내) {
    안내.remove();
  }
}

function 매칭창준비() {
  const 배경 = document.createElement("div");
  배경.id = "match-picker";
  배경.className = "chat-picker";
  배경.hidden = true;
  const 상자 = document.createElement("div");
  상자.className = "chat-picker-card";
  const 머리 = document.createElement("div");
  머리.className = "chat-picker-head";
  const 제목 = document.createElement("h2");
  제목.textContent = "어느 공모전으로 매칭할까요?";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "chat-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 매칭창닫기);
  머리.append(제목, 닫기);
  const 목록 = document.createElement("div");
  목록.id = "match-picker-list";
  목록.className = "chat-picker-list";
  상자.append(머리, 목록);
  배경.appendChild(상자);
  document.body.appendChild(배경);
}

function 매칭창닫기() {
  const 창 = document.getElementById("match-picker");
  if (창) {
    창.hidden = true;
  }
}

function 매칭알림(문구) {
  const 칸 = document.getElementById("chat-match-note");
  if (!칸) {
    return;
  }
  칸.textContent = 문구 || "";
  칸.hidden = !문구;
}

function 매칭공모전찾기(아이디) {
  if (!아이디 || typeof 보이는공모전목록 !== "function") {
    return null;
  }
  return 보이는공모전목록().find(function (공모전) {
    return 공모전.id === 아이디;
  }) || null;
}

function 공모전마감인가(공모전) {
  return !!(공모전 && typeof 접수상태 === "function" && 접수상태(공모전, new Date()) === "마감");
}

function 매칭요청상태(행, 나) {
  if (!행) {
    return "none";
  }
  const 내가앞 = 나 === 행.a_id;
  const 내누름 = !!(내가앞 ? 행.a_ok : 행.b_ok);
  const 상대누름 = !!(내가앞 ? 행.b_ok : 행.a_ok);
  if (행.status === "matched" || (내누름 && 상대누름)) {
    return "done";
  }
  if (내누름) {
    return "mine";
  }
  if (상대누름) {
    return "theirs";
  }
  return "none";
}

function 고른매칭행() {
  return (매칭요청들 || []).find(function (행) {
    return 행.contest_id === 고른매칭공모전;
  }) || null;
}

function 매칭상태불러오기() {
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 방 = 열린방아이디;
  if (!나 || !열린상대아이디 || 열린방종류 !== "dm" || typeof 우리매칭요청 !== "function") {
    매칭바맞추기();
    return;
  }
  우리매칭요청(나, 열린상대아이디).then(function (행들) {
    if (열린방아이디 !== 방) {
      return;
    }
    매칭요청들 = 행들 || [];
    if (!고른매칭공모전) {
      const 상대만 = 매칭요청들.find(function (행) {
        return 매칭요청상태(행, 나) === "theirs";
      });
      const 나만 = 매칭요청들.find(function (행) {
        return 매칭요청상태(행, 나) === "mine";
      });
      const 확정 = 매칭요청들.find(function (행) {
        return 매칭요청상태(행, 나) === "done";
      });
      if (상대만) {
        고른매칭공모전 = 상대만.contest_id;
      } else if (나만) {
        고른매칭공모전 = 나만.contest_id;
      } else if (확정) {
        고른매칭공모전 = 확정.contest_id;
      }
    }
    매칭바맞추기();
  }).catch(function () {
    if (열린방아이디 === 방) {
      매칭바맞추기();
    }
  });
}

function 매칭바맞추기() {
  const 바 = document.getElementById("chat-match");
  const 버튼 = document.getElementById("chat-match-button");
  const 힌트 = document.getElementById("chat-match-hint");
  if (!바 || !버튼 || !힌트) {
    return;
  }
  const 일대일 = 열린방종류 === "dm" && !!열린상대아이디;
  바.hidden = !일대일;
  if (!일대일) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 상태 = 매칭요청상태(고른매칭행(), 나);
  버튼.classList.remove("is-accept", "is-done");
  버튼.disabled = false;
  힌트.hidden = true;
  힌트.textContent = "";
  if (상태 === "done") {
    버튼.textContent = "매칭 완료 ✓";
    버튼.classList.add("is-done");
    버튼.disabled = true;
    return;
  }
  if (상태 === "mine") {
    버튼.textContent = "요청 보냄 · 대기 중";
    return;
  }
  if (상태 === "theirs") {
    버튼.textContent = "수락하고 매칭하기";
    버튼.classList.add("is-accept");
    힌트.textContent = 상대닉네임(열린상대아이디) + "님이 매칭하기를 눌렀어요";
    힌트.hidden = false;
    return;
  }
  버튼.textContent = "매칭하기";
}

function 매칭버튼누름() {
  if (매칭누름중 || 열린방종류 !== "dm") {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 상태 = 매칭요청상태(고른매칭행(), 나);
  if (상태 === "done") {
    return;
  }
  const 공모전 = 매칭공모전찾기(고른매칭공모전);
  if (고른매칭공모전 && 공모전마감인가(공모전)) {
    매칭알림("마감된 공모전이에요.");
    return;
  }
  const 방 = 열린방아이디;
  매칭누름중 = true;
  매칭전차단확인(방).then(function (막힘) {
    매칭누름중 = false;
    if (막힘 || 열린방아이디 !== 방) {
      return;
    }
    if (상태 === "mine" || 상태 === "theirs") {
      매칭실행(고른매칭공모전);
      return;
    }
    매칭창열기();
  });
}

function 매칭전차단확인(방) {
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 조회문구 = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  if (!나 || typeof isBlockedBetween !== "function") {
    if (열린방아이디 === 방) {
      매칭알림(조회문구);
    }
    return Promise.resolve(true);
  }
  return isBlockedBetween(나, 열린상대아이디).then(function (막힘) {
    if (열린방아이디 !== 방) {
      return true;
    }
    if (막힘) {
      이용불가방닫기("현재 매칭을 진행할 수 없어요.");
      return true;
    }
    return false;
  }).catch(function () {
    if (열린방아이디 === 방) {
      매칭알림(조회문구);
    }
    return true;
  });
}

function 매칭창열기() {
  const 창 = document.getElementById("match-picker");
  const 목록 = document.getElementById("match-picker-list");
  if (!창 || !목록) {
    return;
  }
  목록.textContent = "";
  const 기다리는중 = document.createElement("p");
  기다리는중.className = "chat-match-empty";
  기다리는중.textContent = "불러오는 중이에요";
  목록.appendChild(기다리는중);
  창.hidden = false;
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 상대 = 열린상대아이디;
  const 방 = 열린방아이디;
  Promise.all([
    getMyCart(나),
    getMyCart(상대),
    typeof getAllContests === "function" ? getAllContests() : Promise.resolve([])
  ]).then(function (결과) {
    if (열린방아이디 !== 방 || 열린상대아이디 !== 상대) {
      return;
    }
    const 상대담음 = {};
    장바구니아이디만(결과[1]).forEach(function (아이디) {
      상대담음[아이디] = true;
    });
    const 내담음 = 장바구니아이디만(결과[0]);
    const 고름 = (결과[2] || []).filter(function (공모전) {
      return 내담음.indexOf(공모전.id) !== -1 && 상대담음[공모전.id] && !공모전마감인가(공모전);
    });
    고름.sort(function (가, 나란) {
      if (가.id === 고른매칭공모전) {
        return -1;
      }
      if (나란.id === 고른매칭공모전) {
        return 1;
      }
      return String(가.이름 || "").localeCompare(String(나란.이름 || ""), "ko");
    });
    매칭목록그리기(고름);
  }).catch(function () {
    if (열린방아이디 !== 방) {
      return;
    }
    목록.textContent = "";
    const 글 = document.createElement("p");
    글.className = "chat-match-empty";
    글.textContent = "매칭하지 못했어요. 다시 시도해 주세요.";
    목록.appendChild(글);
  });
}

function 매칭목록그리기(목록) {
  const 칸 = document.getElementById("match-picker-list");
  if (!칸) {
    return;
  }
  칸.textContent = "";
  if (!목록.length) {
    const 글 = document.createElement("p");
    글.className = "chat-match-empty";
    글.textContent = "두 분이 함께 담은 공모전이 없어요. 먼저 같은 공모전을 장바구니에 담아 주세요.";
    칸.appendChild(글);
    return;
  }
  목록.forEach(function (공모전) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "chat-picker-row";
    if (공모전.id === 고른매칭공모전) {
      버튼.classList.add("is-picked");
    }
    const 이름 = document.createElement("span");
    이름.className = "chat-match-name";
    이름.textContent = 공모전.이름 || "공모전";
    const 팀 = document.createElement("span");
    팀.className = "contest-team";
    팀.textContent = typeof 팀크기글 === "function" ? 팀크기글(공모전, true) : "";
    버튼.append(이름, 팀);
    버튼.addEventListener("click", function () {
      고른매칭공모전 = 공모전.id;
      매칭창닫기();
      매칭실행(공모전.id);
    });
    칸.appendChild(버튼);
  });
}

function 매칭실행(공모전아이디) {
  const 학생 = 로그인한학생가져오기();
  const 나 = 내공개아이디(학생);
  const 공모전 = 매칭공모전찾기(공모전아이디);
  if (!나 || !열린상대아이디 || !열린방아이디 || !공모전아이디 || 매칭누름중) {
    return;
  }
  if (공모전마감인가(공모전)) {
    매칭알림("마감된 공모전이에요.");
    return;
  }
  const 최대 = 공모전 && typeof getTeamSize === "function" ? getTeamSize(공모전).max : 4;
  const 방 = 열린방아이디;
  const 상대 = 열린상대아이디;
  매칭누름중 = true;
  매칭전차단확인(방).then(function (막힘) {
    if (막힘 || 열린방아이디 !== 방) {
      return;
    }
    return 매칭누르기(나, 상대, 공모전아이디, 최대, 방).then(function (코드) {
      if (코드 === "USER_BLOCKED") {
        이용불가방닫기("현재 매칭을 진행할 수 없어요.");
        return;
      }
      if (코드 === "TEAM_MEMBER_BLOCKED") {
        if (열린방아이디 === 방) {
          매칭알림("현재 해당 팀에 합류할 수 없어요.");
        }
        return;
      }
      if (코드 === "matched") {
        팀변경알리기();
      }
      if (열린방아이디 !== 방) {
        return;
      }
      매칭알림(매칭결과글(코드, 최대));
      return 매칭상태불러오기();
    });
  }).catch(function (오류) {
    const 서버 = typeof 차단서버코드 === "function" ? 차단서버코드(오류) : "";
    if (서버 === "USER_BLOCKED") {
      이용불가방닫기("현재 매칭을 진행할 수 없어요.");
      return;
    }
    if (서버 === "TEAM_MEMBER_BLOCKED") {
      if (열린방아이디 === 방) {
        매칭알림("현재 해당 팀에 합류할 수 없어요.");
      }
      return;
    }
    if (열린방아이디 === 방) {
      매칭알림("매칭하지 못했어요. 다시 시도해 주세요.");
    }
  }).then(function () {
    매칭누름중 = false;
  });
}

function 매칭결과글(코드, 최대) {
  if (코드 === "waiting") {
    return "매칭 요청을 보냈어요. 상대도 누르면 팀이 확정돼요.";
  }
  if (코드 === "matched") {
    return "매칭 완료! 팀이 확정됐어요.";
  }
  if (코드 === "already_pressed") {
    return "이미 보낸 요청이에요. 상대의 수락을 기다리고 있어요.";
  }
  if (코드 === "already_matched") {
    return "이미 같은 팀이에요.";
  }
  if (코드 === "team_full") {
    return "팀 정원(" + 최대 + "명)이 다 차서 확정하지 못했어요.";
  }
  if (코드 === "USER_BLOCKED") {
    return "현재 매칭을 진행할 수 없어요.";
  }
  if (코드 === "TEAM_MEMBER_BLOCKED") {
    return "현재 해당 팀에 합류할 수 없어요.";
  }
  if (코드 === "other_team") {
    return "두 분이 이 공모전에서 이미 서로 다른 팀이에요.";
  }
  return "매칭하지 못했어요. 다시 시도해 주세요.";
}

function 날짜줄(시각) {
  const 줄 = document.createElement("p");
  줄.className = "chat-date";
  const 요일 = "일월화수목금토"[시각.getDay()];
  줄.textContent = (시각.getMonth() + 1) + "월 " + 시각.getDate() + "일 (" + 요일 + ")";
  return 줄;
}

function 안내줄(글) {
  const 줄 = document.createElement("p");
  줄.className = "chat-system";
  줄.textContent = 글 || "";
  return 줄;
}

function 나가기시도() {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  if (!학생 || !내아이디 || !열린방아이디 || 열린방종류 !== "group" || 보내는중) {
    return;
  }
  const 확인 = document.getElementById("member-confirm");
  if (확인) {
    확인.hidden = false;
  }
}

function 나가기확정() {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  const 이방 = 열린방아이디;
  if (!학생 || !내아이디 || !이방 || 열린방종류 !== "group" || 보내는중) {
    return;
  }
  const 확인 = document.getElementById("member-confirm");
  if (확인) {
    확인.hidden = true;
  }
  보내는중 = true;
  sendMessage(이방, 내아이디, 상대닉네임(내아이디) + "님이 나갔어요", "system").then(function () {
    return leaveRoom(이방, 내아이디);
  }).then(function () {
    if (열린방아이디 === 이방) {
      대화창닫기();
    }
    채팅목록그리기();
  }).catch(function () {
    참여자오류("나가지 못했어요. 다시 시도해 주세요.");
  }).then(function () {
    보내는중 = false;
  });
}

function 화면질문(글, 확인) {
  const 층 = document.getElementById("chat-ask");
  const 문구 = document.getElementById("chat-ask-text");
  const 버튼 = document.getElementById("chat-ask-yes");
  if (!층 || !문구 || !버튼) {
    return;
  }
  문구.textContent = 글;
  층.hidden = false;
  버튼.onclick = function () {
    층.hidden = true;
    확인();
  };
}

function 말풍선(메시지, 내것인가, 시각) {
  const 줄 = document.createElement("div");
  줄.className = "chat-bubble-row" + (내것인가 ? " is-mine" : "");
  줄.dataset.messageId = 메시지.id;
  const 풍선 = document.createElement("p");
  풍선.className = "chat-bubble";
  풍선.textContent = 메시지.body;
  const 시간 = document.createElement("span");
  시간.className = "chat-bubble-time";
  시간.textContent = 채팅시각(시각);
  if (열린방종류 === "group" && !내것인가) {
    const 묶음 = document.createElement("div");
    묶음.className = "chat-bubble-stack";
    const 보낸이 = document.createElement("span");
    보낸이.className = "chat-sender";
    보낸이.textContent = 상대닉네임(메시지.senderId);
    묶음.append(보낸이, 풍선);
    줄.append(묶음, 시간);
  } else {
    줄.append(풍선, 시간);
  }
  return 줄;
}

function 보내기시도() {
  const 학생 = 로그인한학생가져오기();
  const 칸 = document.getElementById("chat-input");
  const 내아이디 = 내공개아이디(학생);
  if (!학생 || !칸 || !열린방아이디 || !내아이디 || 보내는중) {
    return;
  }
  const 내용 = 칸.value.trim();
  if (!내용 || 칸.disabled) {
    return;
  }
  if (내용.length > 1000) {
    보내기오류(보내기실패문구);
    return;
  }
  보내는중 = true;
  보내기버튼막기(true);
  보내기오류("");
  const 이방 = 열린방아이디;
  const 종류 = 열린방종류;
  const 상대 = 열린상대아이디;
  const 조회문구 = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  const 확인 = 종류 === "dm"
    ? (typeof isBlockedBetween === "function" ? isBlockedBetween(내아이디, 상대) : Promise.reject(new Error(조회문구)))
    : Promise.resolve(false);
  확인.then(function (막힘) {
    if (열린방아이디 !== 이방) {
      return;
    }
    if (막힘) {
      이용불가방닫기("현재 메시지를 보낼 수 없어요.");
      return;
    }
    return sendMessage(이방, 내아이디, 내용).then(function (메시지) {
      if (열린방아이디 === 이방) {
        칸.value = "";
        if (기록준비) {
          메시지붙이기(메시지, true);
        } else {
          대기메시지.push(메시지);
        }
      }
      채팅목록그리기();
    }).catch(function (오류) {
      const 서버 = typeof 차단서버코드 === "function" ? 차단서버코드(오류) : "";
      if (서버 === "USER_BLOCKED") {
        if (종류 === "dm") {
          이용불가방닫기("현재 메시지를 보낼 수 없어요.");
        } else if (열린방아이디 === 이방) {
          보내기오류("현재 메시지를 보낼 수 없어요.");
        }
        return;
      }
      if (열린방아이디 === 이방) {
        보내기오류(보내기실패문구);
      }
    });
  }).catch(function () {
    if (열린방아이디 === 이방) {
      보내기오류(조회문구);
    }
  }).then(function () {
    보내는중 = false;
    if (열린방아이디 === 이방) {
      보내기버튼막기(false);
    }
  });
}

function 보내기오류(글) {
  const 칸 = document.getElementById("chat-send-error");
  if (!칸) {
    return;
  }
  칸.hidden = !글;
  칸.textContent = 글 || "";
}

function 보내기버튼막기(막기) {
  const 버튼 = document.querySelector(".chat-send");
  if (버튼) {
    버튼.disabled = !!막기;
  }
}

function 메시지잠금(잠금) {
  const 칸 = document.getElementById("chat-input");
  if (칸) {
    칸.disabled = 잠금;
    칸.placeholder = 잠금 ? "메시지를 보낼 수 없어요" : "메시지를 입력하세요";
  }
  보내기버튼막기(잠금 || 보내는중);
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
  const 내아이디 = 내공개아이디(학생);
  if (!학생 || !내아이디) {
    return;
  }
  if (typeof 패널닫기 === "function") {
    패널닫기();
  }
  학생고르기목록();
}

function 학생고르기목록() {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  const 목록 = document.getElementById("chat-picker-list");
  if (!목록 || !내아이디) {
    return;
  }
  목록.textContent = "";
  const 기다리는중 = document.createElement("p");
  기다리는중.className = "chat-match-empty";
  기다리는중.textContent = "불러오는 중이에요";
  목록.appendChild(기다리는중);
  const 창 = document.getElementById("chat-picker");
  if (창) {
    창.hidden = false;
  }
  if (typeof getBlockedIds !== "function") {
    학생고르기실패(목록);
    return;
  }
  getBlockedIds(내아이디, true).then(function (막힌) {
    if (!목록.isConnected) {
      return;
    }
    학생고르기그리기(목록, 내아이디, 막힌);
  }).catch(function () {
    if (!목록.isConnected) {
      return;
    }
    학생고르기실패(목록);
  });
}

function 학생고르기실패(목록) {
  목록.textContent = "";
  const 글 = document.createElement("p");
  글.className = "chat-match-empty";
  글.textContent = typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  const 다시 = document.createElement("button");
  다시.type = "button";
  다시.className = "ghost-button block-retry";
  다시.textContent = "다시 시도";
  다시.addEventListener("click", function () {
    학생고르기목록();
  });
  목록.append(글, 다시);
}

function 학생고르기그리기(목록, 내아이디, 막힌) {
  목록.textContent = "";
  const 명단 = (typeof 학생명단 === "undefined" ? [] : 학생명단)
    .filter(function (사람) {
      if (!사람.공개아이디 || 사람.공개아이디 === 내아이디) {
        return false;
      }
      return !(막힌 && 막힌.has && 막힌.has(사람.공개아이디));
    })
    .slice()
    .sort(function (가, 나) {
      return 가.학년 - 나.학년 || 상대닉네임(가.공개아이디).localeCompare(상대닉네임(나.공개아이디), "ko");
    });

  명단.forEach(function (사람) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "chat-picker-row";
    const 이름 = document.createElement("span");
    이름.className = "chat-row-name";
    이름.textContent = 상대닉네임(사람.공개아이디);
    const 소속 = document.createElement("span");
    소속.className = "chat-peer-meta";
    소속.textContent = "행정학과 · " + 사람.학년 + "학년";
    버튼.append(이름, 소속);
    버튼.addEventListener("click", function () {
      학생고르기닫기();
      새대화열기(내아이디, 사람.공개아이디);
    });
    목록.appendChild(버튼);
  });
  if (!명단.length) {
    const 없음 = document.createElement("p");
    없음.className = "chat-match-empty";
    없음.textContent = "대화할 수 있는 학생이 없어요.";
    목록.appendChild(없음);
  }
  const 창 = document.getElementById("chat-picker");
  if (창) {
    창.hidden = false;
  }
}

function 학생고르기닫기() {
  const 창 = document.getElementById("chat-picker");
  if (창) {
    창.hidden = true;
  }
}

// Supabase에서는 화면에서 대화를 지우지 않는다. 시연 초기화는 쓰지 않는다.
// function 시연되돌리기() {
//   const 확인 = window.confirm("시연 대화를 처음 상태로 되돌릴까요?");
//   if (!확인) {
//     return;
//   }
//   대화창닫기();
//   채팅목록그리기();
// }

function 참여자창준비() {
  const 배경 = document.createElement("div");
  배경.id = "member-modal";
  배경.className = "chat-picker";
  배경.hidden = true;
  배경.addEventListener("mousedown", function (이벤트) {
    if (이벤트.target === 배경) {
      참여자창닫기();
    }
  });
  const 상자 = document.createElement("div");
  상자.className = "chat-picker-card member-card";
  const 머리 = document.createElement("div");
  머리.className = "chat-picker-head";
  const 제목 = document.createElement("h2");
  제목.textContent = "참여자";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "chat-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 참여자창닫기);
  머리.append(제목, 닫기);
  const 목록 = document.createElement("div");
  목록.id = "member-list";
  목록.className = "member-list";
  const 오류 = document.createElement("p");
  오류.id = "member-error";
  오류.className = "invite-error";
  오류.hidden = true;
  const 나가기 = document.createElement("button");
  나가기.type = "button";
  나가기.className = "member-leave";
  나가기.textContent = "단톡방 나가기";
  나가기.addEventListener("click", 나가기시도);
  const 확인 = document.createElement("div");
  확인.id = "member-confirm";
  확인.className = "member-confirm";
  확인.hidden = true;
  const 확인글 = document.createElement("p");
  확인글.textContent = "단톡방에서 나갈까요? 나가면 이 방의 대화를 더 볼 수 없어요.";
  const 확인버튼 = document.createElement("div");
  확인버튼.className = "chat-ask-actions";
  const 취소 = document.createElement("button");
  취소.type = "button";
  취소.className = "ghost-button";
  취소.textContent = "취소";
  취소.addEventListener("click", function () {
    확인.hidden = true;
  });
  const 확정 = document.createElement("button");
  확정.type = "button";
  확정.className = "member-leave";
  확정.textContent = "나가기";
  확정.addEventListener("click", 나가기확정);
  확인버튼.append(취소, 확정);
  확인.append(확인글, 확인버튼);
  상자.append(머리, 목록, 오류, 나가기, 확인);
  배경.appendChild(상자);
  document.body.appendChild(배경);
}

function 참여자창열기() {
  if (열린방종류 !== "group") {
    return;
  }
  참여자오류("");
  const 확인 = document.getElementById("member-confirm");
  if (확인) {
    확인.hidden = true;
  }
  참여자목록그리기();
  const 창 = document.getElementById("member-modal");
  if (창) {
    창.hidden = false;
  }
}

function 참여자창닫기() {
  const 창 = document.getElementById("member-modal");
  if (창) {
    창.hidden = true;
  }
  const 확인 = document.getElementById("member-confirm");
  if (확인) {
    확인.hidden = true;
  }
}

function 참여자오류(글) {
  const 칸 = document.getElementById("member-error");
  if (!칸) {
    return;
  }
  칸.hidden = !글;
  칸.textContent = 글 || "";
}

function 참여자목록그리기() {
  const 목록 = document.getElementById("member-list");
  if (!목록) {
    return;
  }
  목록.textContent = "";
  열린멤버.forEach(function (아이디) {
    const 링크 = document.createElement("a");
    링크.className = "member-row";
    링크.href = "profile.html?id=" + encodeURIComponent(아이디);
    링크.textContent = 상대닉네임(아이디);
    목록.appendChild(링크);
  });
}

function 인원다시읽기(방아이디) {
  if (!방아이디 || typeof getRoomMembers !== "function") {
    return;
  }
  getRoomMembers(방아이디).then(function (목록) {
    if (열린방아이디 !== 방아이디) {
      return;
    }
    열린멤버 = 목록 || [];
    열린인원 = 열린멤버.length;
    대화머리그리기();
    참여자목록그리기();
  }).catch(function () {});
}

function 초대버튼누름() {
  if (열린방종류 === "group" && 열린인원 >= 4) {
    보내기오류("정원(4명)이 다 찼어요.");
    return;
  }
  초대창열기();
}

function 초대창준비() {
  const 배경 = document.createElement("div");
  배경.id = "invite-modal";
  배경.className = "chat-picker";
  배경.hidden = true;
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      초대창닫기();
    }
  });
  const 상자 = document.createElement("div");
  상자.className = "chat-picker-card invite-card";
  const 머리 = document.createElement("div");
  머리.className = "chat-picker-head";
  const 제목 = document.createElement("h2");
  제목.textContent = "초대하기";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "chat-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 초대창닫기);
  머리.append(제목, 닫기);

  const 검색 = document.createElement("input");
  검색.id = "invite-search";
  검색.className = "invite-search";
  검색.type = "search";
  검색.placeholder = "닉네임으로 찾기";
  검색.setAttribute("aria-label", "닉네임으로 찾기");
  검색.addEventListener("input", 초대목록그리기);

  const 이름칸 = document.createElement("input");
  이름칸.id = "invite-title";
  이름칸.className = "invite-title";
  이름칸.type = "text";
  이름칸.maxLength = 20;
  이름칸.placeholder = "단톡방 이름 (선택, 20자 이내)";
  이름칸.setAttribute("aria-label", "단톡방 이름");

  const 오류 = document.createElement("p");
  오류.id = "invite-error";
  오류.className = "invite-error";
  오류.hidden = true;

  const 목록 = document.createElement("div");
  목록.id = "invite-list";
  목록.className = "invite-list";

  const 확인 = document.createElement("button");
  확인.type = "button";
  확인.id = "invite-submit";
  확인.className = "primary-button";
  확인.textContent = "초대하기";
  확인.addEventListener("click", 초대확정);

  상자.append(머리, 검색, 이름칸, 오류, 목록, 확인);
  배경.appendChild(상자);
  document.body.appendChild(배경);
}

function 초대창열기() {
  고른초대 = {};
  const 검색 = document.getElementById("invite-search");
  const 이름칸 = document.getElementById("invite-title");
  if (검색) {
    검색.value = "";
  }
  if (이름칸) {
    이름칸.value = "";
    이름칸.hidden = 열린방종류 === "group";
  }
  초대오류("");
  const 창 = document.getElementById("invite-modal");
  if (창) {
    창.hidden = false;
  }
  프로필먼저받기().then(function () {
    초대목록그리기();
  }).catch(function () {
    if (typeof 프로필연결문구 === "string") {
      초대오류(프로필연결문구);
    }
    초대목록그리기();
  });
}

function 초대창닫기() {
  const 창 = document.getElementById("invite-modal");
  if (창) {
    창.hidden = true;
  }
}

function 초대오류(글) {
  const 칸 = document.getElementById("invite-error");
  if (!칸) {
    return;
  }
  칸.hidden = !글;
  칸.textContent = 글 || "";
}

function 고른초대수() {
  return Object.keys(고른초대).filter(function (아이디) {
    return 고른초대[아이디];
  }).length;
}

function 초대기준인원() {
  if (열린방종류 === "group") {
    return 열린인원;
  }
  return 열린상대아이디 ? 2 : 1;
}

function 학생한줄(사람) {
  const 원본 = typeof 프로필원본 === "function" ? 프로필원본(사람) : 사람;
  return 원본.소개 || "";
}

function 초대목록그리기() {
  const 목록 = document.getElementById("invite-list");
  const 검색칸 = document.getElementById("invite-search");
  if (!목록) {
    return;
  }
  // 시연용. 나중에 찜·대화한 학생으로 좁힐 수 있음
  const 검색 = 검색칸 ? 검색칸.value.trim() : "";
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  const 이미 = {};
  열린멤버.forEach(function (아이디) {
    이미[아이디] = true;
  });
  if (열린방종류 !== "group" && 열린상대아이디) {
    이미[열린상대아이디] = true;
  }
  const 남은자리 = 4 - 초대기준인원();
  const 고른수 = 고른초대수();
  목록.textContent = "";
  (typeof 학생명단 === "undefined" ? [] : 학생명단).filter(function (사람) {
    if (!사람.공개아이디 || 사람.공개아이디 === 내아이디 || 이미[사람.공개아이디]) {
      return false;
    }
    if (검색 && 상대닉네임(사람.공개아이디).indexOf(검색) === -1) {
      return false;
    }
    return true;
  }).forEach(function (사람) {
    const 행 = document.createElement("label");
    행.className = "invite-row";
    const 체크 = document.createElement("input");
    체크.type = "checkbox";
    체크.checked = !!고른초대[사람.공개아이디];
    체크.disabled = !체크.checked && 고른수 >= 남은자리;
    체크.addEventListener("change", function () {
      if (체크.checked && 고른초대수() >= 남은자리) {
        체크.checked = false;
        초대오류("단톡방은 최대 4명까지예요.");
        return;
      }
      고른초대[사람.공개아이디] = 체크.checked;
      if (!체크.checked) {
        delete 고른초대[사람.공개아이디];
      }
      초대오류("");
      초대목록그리기();
    });
    행.addEventListener("click", function (이벤트) {
      if (!체크.disabled) {
        return;
      }
      이벤트.preventDefault();
      초대오류("단톡방은 최대 4명까지예요.");
    });
    const 글 = document.createElement("span");
    글.className = "invite-person";
    const 이름 = document.createElement("span");
    이름.className = "chat-row-name";
    이름.textContent = 상대닉네임(사람.공개아이디);
    const 소개 = document.createElement("span");
    소개.className = "invite-intro";
    소개.textContent = 학생한줄(사람);
    글.append(이름, 소개);
    행.append(체크, 글);
    목록.appendChild(행);
  });
}

function 초대확정() {
  const 학생 = 로그인한학생가져오기();
  const 내아이디 = 내공개아이디(학생);
  const 선택 = Object.keys(고른초대).filter(function (아이디) {
    return 고른초대[아이디];
  });
  if (!내아이디 || 선택.length === 0) {
    초대오류("초대할 학생을 골라 주세요.");
    return;
  }
  if (초대기준인원() + 선택.length > 4) {
    초대오류("단톡방은 최대 4명까지예요.");
    return;
  }
  if (열린방종류 === "group") {
    inviteToRoom(열린방아이디, 내아이디, 선택).then(function (멤버) {
      열린멤버 = 멤버 || 열린멤버;
      열린인원 = 열린멤버.length;
      대화머리그리기();
      초대창닫기();
      채팅목록그리기();
    }).catch(function (오류) {
      const 글 = 오류 && 오류.message ? String(오류.message) : "";
      const 서버 = typeof 차단서버코드 === "function" ? 차단서버코드(오류) : "";
      if (서버) {
        초대오류("초대하지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      초대오류(글.indexOf("정원") !== -1 ? "정원(4명)이 다 찼어요." : "초대하지 못했어요. 잠시 후 다시 시도해 주세요.");
    });
    return;
  }
  const 이름칸 = document.getElementById("invite-title");
  const 입력이름 = 이름칸 ? 이름칸.value.trim().slice(0, 20) : "";
  const 멤버 = [내아이디];
  if (열린상대아이디) {
    멤버.push(열린상대아이디);
  }
  선택.forEach(function (아이디) {
    if (멤버.indexOf(아이디) === -1) {
      멤버.push(아이디);
    }
  });
  const 제목 = 입력이름 || 멤버.map(function (아이디) {
    return 상대닉네임(아이디);
  }).join(", ");
  createGroupRoom(내아이디, 멤버, 제목).then(function (방) {
    초대창닫기();
    대화창열기(방.id, "", 방.title || 제목, "group");
    채팅목록그리기();
  }).catch(function (오류) {
    const 글 = 오류 && 오류.message ? String(오류.message) : "";
    const 서버 = typeof 차단서버코드 === "function" ? 차단서버코드(오류) : "";
    if (서버 || 글.indexOf("4명") === -1) {
      초대오류("단톡방을 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    초대오류(글);
  });
}

function 사람추가아이콘() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  const 사람 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  사람.setAttribute("fill", "currentColor");
  사람.setAttribute("d", "M8.5 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 1.5c-2.6 0-5 1.4-5 3.2V17h7.2v-1.3c0-1.4.9-2.6 2.3-3.1-1.2-.7-2.7-1.1-4.5-1.1z");
  const 더하기 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  더하기.setAttribute("fill", "currentColor");
  더하기.setAttribute("d", "M17 10h2v3h3v2h-3v3h-2v-3h-3v-2h3z");
  그림.append(사람, 더하기);
  return 그림;
}

function 여러사람아이콘() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  const 모양 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  모양.setAttribute("fill", "currentColor");
  모양.setAttribute("d", "M8 11a2.6 2.6 0 1 0-2.6-2.6A2.6 2.6 0 0 0 8 11zm7-1.2a2.2 2.2 0 1 0-2.2-2.2 2.2 2.2 0 0 0 2.2 2.2zM8 12.2c-2.5 0-4.6 1.3-4.6 3V17h6.4v-.8c0-1 .6-1.9 1.6-2.5-.9-.3-2-.5-3.4-.5zm6.2.2c-.5 0-1 .1-1.4.2 1.2.7 2 1.8 2 3.1V17H20v-1.4c0-1.6-2.1-2.8-4.6-2.8-.4 0-.8 0-1.2.1z");
  그림.appendChild(모양);
  return 그림;
}

function 닉첫글자(이름) {
  if (!이름) {
    return "?";
  }
  return String(이름).trim().charAt(0);
}

function 채팅시각(시각, 지금) {
  const 기준 = 지금 || new Date();
  if (Number.isNaN(시각.getTime())) {
    return "";
  }
  const 같은날 = 시각.getFullYear() === 기준.getFullYear()
    && 시각.getMonth() === 기준.getMonth()
    && 시각.getDate() === 기준.getDate();
  if (같은날) {
    const 시 = 시각.getHours();
    const 열두 = 시 % 12 || 12;
    return (시 < 12 ? "오전 " : "오후 ") + 열두 + ":" + 두자리(시각.getMinutes());
  }
  return (시각.getMonth() + 1) + "월 " + 시각.getDate() + "일";
}

function 날짜키(시각) {
  return 시각.getFullYear() + "-" + 시각.getMonth() + "-" + 시각.getDate();
}

function 두자리(수) {
  return String(수).padStart(2, "0");
}
