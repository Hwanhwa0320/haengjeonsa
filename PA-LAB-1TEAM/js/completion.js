// 홈의 상호평가 하기에서 연다.
// 온도, 점수, 학번은 적지 않는다.

const 평가최대 = 5;
const 평가연결문구 = "잠시 후 다시 시도해 주세요.";

const 평가결과문구 = {
  OK: "상호평가를 제출했어요. 고마워요!",
  NOT_CLOSED: "공모전이 끝난 뒤에 평가할 수 있어요.",
  NOT_TEAMMATE: "같은 팀 팀원만 평가할 수 있어요.",
  ALREADY_DONE: "이미 평가한 팀원이 있어요.",
  BAD: "선택 내용을 확인해 주세요."
};

let 평가공모전 = "";
let 평가대상 = [];
let 평가제출중 = false;
let 평가이어안내 = "";
let 평가순번 = 0;
let 평가유지 = null;

// 같은 공모전에서 팀이 확정된 팀원만 평가 창에 보여 준다.
async function openReview(contestId) {
  if (!contestId) {
    return;
  }
  평가공모전 = contestId;
  평가제출중 = false;
  const 나 = 평가하는사람();
  if (!나) {
    평가안내(평가연결문구);
    return;
  }
  let 목록;
  try {
    목록 = await 평가대상받기(나, contestId);
  } catch (오류) {
    평가안내(평가실패문구(오류));
    return;
  }
  if (!목록.length) {
    평가유지 = null;
    평가안내("같은 공모전에서 팀이 확정된 팀원이 없어 평가할 대상이 없어요.");
    return;
  }
  const 남은 = 목록.filter(function (항목) {
    return !항목.done;
  });
  if (!남은.length) {
    평가유지 = null;
    평가안내("상호평가를 모두 마쳤어요. 고마워요!", true);
    return;
  }
  let 프로필맵 = {};
  try {
    if (typeof getProfiles !== "function") {
      throw new Error(평가연결문구);
    }
    프로필맵 = await getProfiles(남은.map(function (항목) {
      return 항목.target_id;
    }));
  } catch (오류) {
    평가안내(평가연결문구);
    return;
  }
  평가대상 = 남은.map(function (항목) {
    const 프로필 = 프로필맵[항목.target_id];
    const 닉네임 = 프로필 ? String(프로필.닉네임 || "").trim() : "";
    const 유지 = 평가유지 && 평가유지[항목.target_id];
    return {
      target_id: 항목.target_id,
      닉네임: 닉네임 || "학생",
      praises: Array.isArray(유지) ? 유지.slice(0, 평가최대) : []
    };
  });
  평가유지 = null;
  평가순번 = 0;
  평가창그리기();
}

function 평가하는사람() {
  if (typeof 로그인한학생가져오기 !== "function" || typeof 공개아이디확보 !== "function") {
    return "";
  }
  return 공개아이디확보(로그인한학생가져오기());
}

async function 평가대상받기(나, contestId) {
  if (!window.sb) {
    throw new Error(평가연결문구);
  }
  const 결과 = await window.sb.rpc("get_review_targets", {
    p_user: 나,
    p_contest: contestId
  });
  if (결과.error) {
    throw 결과.error;
  }
  return 평가목록정리(결과.data);
}

function 평가목록정리(값) {
  if (typeof 값 === "string") {
    const 오류 = new Error(값);
    오류.평가코드 = 값;
    throw 오류;
  }
  const 배열 = Array.isArray(값) ? 값 : [];
  return 배열.map(function (항목) {
    if (!항목 || typeof 항목 !== "object") {
      return null;
    }
    const 아이디 = 항목.target_id || 항목.target || "";
    if (!아이디) {
      return null;
    }
    return {
      target_id: String(아이디),
      done: 항목.done === true || 항목.done === "true" || 항목.done === "t" || 항목.done === 1
    };
  }).filter(function (항목) {
    return 항목;
  });
}

// 14번 마감 판단과 같은 날짜. 시차 때문에 날짜가 하루 밀리지 않게 글자만 자른다.
function 평가마감일(아이디) {
  let 공모전 = null;
  if (typeof 공모전찾기 === "function") {
    공모전 = 공모전찾기(아이디);
  }
  if (!공모전 && typeof 보이는공모전목록 === "function") {
    const 목록 = 보이는공모전목록();
    공모전 = 목록.find(function (항목) {
      return 항목.id === 아이디;
    }) || null;
  }
  if (!공모전 && typeof 공모전목록 !== "undefined") {
    공모전 = 공모전목록.find(function (항목) {
      return 항목.id === 아이디;
    }) || null;
  }
  const 원문 = 공모전 && 공모전.마감 ? String(공모전.마감) : "";
  const 날짜 = 원문.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(날짜) ? 날짜 : "";
}

function 칭찬목록() {
  return typeof PRAISE_OPTIONS === "undefined" ? [] : PRAISE_OPTIONS;
}

function 평가안내(문장, 닫으면갱신) {
  const 창 = 평가창준비(false);
  const 카드 = 창.querySelector(".review-card");
  const 제목 = document.createElement("h2");
  제목.id = "review-title";
  제목.textContent = "상호평가";
  const 글 = document.createElement("p");
  글.textContent = 문장;
  const 확인 = document.createElement("button");
  확인.type = "button";
  확인.className = "primary-button";
  확인.textContent = "확인";
  확인.addEventListener("click", function () {
    창.hidden = true;
    if (닫으면갱신 && typeof 진행공모전그리기 === "function") {
      진행공모전그리기();
    }
  });
  카드.append(제목, 글, 확인);
  창.hidden = false;
  확인.focus();
}

function 평가창그리기() {
  const 창 = 평가창준비(true);
  const 카드 = 창.querySelector(".review-card");

  const 머리 = document.createElement("div");
  머리.className = "review-head";
  const 제목 = document.createElement("h2");
  제목.id = "review-title";
  제목.textContent = "상호평가";
  const 진행 = document.createElement("p");
  진행.id = "review-progress";
  진행.className = "review-progress";
  머리.append(제목, 진행);

  const 상태 = document.createElement("p");
  상태.id = "review-message";
  상태.className = "review-message";
  상태.setAttribute("role", "status");

  const 탭 = document.createElement("div");
  탭.id = "review-tabs";
  탭.className = "review-tabs";
  탭.setAttribute("role", "tablist");
  탭.setAttribute("aria-label", "평가할 팀원");

  const 본문 = document.createElement("div");
  본문.id = "review-panel";

  const 동작 = document.createElement("div");
  동작.className = "review-actions";
  const 제출 = document.createElement("button");
  제출.id = "review-submit";
  제출.type = "button";
  제출.className = "primary-button review-submit";
  제출.disabled = true;
  제출.addEventListener("click", function () {
    평가제출();
  });
  동작.appendChild(제출);

  const 주의 = document.createElement("p");
  주의.className = "review-note";
  주의.textContent = "누가 골랐는지는 상대에게 보이지 않아요. 제출 후에는 수정할 수 없어요.";

  카드.append(머리, 상태, 탭, 본문, 동작, 주의);
  평가탭그리기();
  평가칸그리기();
  평가진행갱신();
  창.hidden = false;
  if (평가이어안내) {
    평가상태(평가이어안내);
    평가이어안내 = "";
  }
  제목.tabIndex = -1;
  제목.focus();
}

function 평가탭그리기() {
  const 탭 = document.getElementById("review-tabs");
  if (!탭) {
    return;
  }
  탭.textContent = "";
  평가대상.forEach(function (사람, 순번) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "review-tab";
    버튼.setAttribute("role", "tab");
    버튼.addEventListener("click", function () {
      if (평가제출중 || 순번 === 평가순번) {
        return;
      }
      평가순번 = 순번;
      평가탭표시();
      평가칸그리기();
      평가맨위();
    });
    const 동그라미 = document.createElement("span");
    동그라미.className = "review-tab-avatar";
    동그라미.textContent = 닉첫글(사람.닉네임);
    const 이름 = document.createElement("span");
    이름.className = "review-tab-name";
    이름.textContent = 사람.닉네임;
    const 체크 = document.createElement("span");
    체크.className = "review-tab-check";
    체크.textContent = "✓";
    버튼.append(동그라미, 이름, 체크);
    탭.appendChild(버튼);
  });
  평가탭표시();
}

function 평가탭표시() {
  const 탭 = document.getElementById("review-tabs");
  if (!탭) {
    return;
  }
  Array.prototype.forEach.call(탭.children, function (버튼, 순번) {
    const 사람 = 평가대상[순번];
    const 고름 = !!(사람 && 사람.praises.length >= 1);
    const 보는중 = 순번 === 평가순번;
    버튼.classList.toggle("is-on", 보는중);
    버튼.classList.toggle("is-done", 고름);
    버튼.setAttribute("aria-selected", 보는중 ? "true" : "false");
    const 체크 = 버튼.querySelector(".review-tab-check");
    if (체크) {
      체크.hidden = !고름;
    }
  });
}

function 평가칸그리기() {
  const 본문 = document.getElementById("review-panel");
  const 사람 = 평가대상[평가순번];
  if (!본문 || !사람) {
    return;
  }
  본문.textContent = "";
  const 칸 = document.createElement("article");
  칸.className = "review-person";

  const 제목 = document.createElement("p");
  제목.className = "review-ask";
  제목.textContent = 사람.닉네임 + "님을 평가해 주세요";

  const 안내줄 = document.createElement("div");
  안내줄.className = "review-ask-row";
  const 안내 = document.createElement("p");
  안내.className = "review-ask-hint";
  안내.textContent = "함께하며 좋았던 점을 골라 주세요 (1~5개)";
  const 개수 = document.createElement("p");
  개수.className = "review-count";
  개수.textContent = 사람.praises.length + "/5개 선택";
  안내줄.append(안내, 개수);

  const 칩줄 = document.createElement("div");
  칩줄.className = "pill-list";
  칭찬목록().forEach(function (칭찬) {
    if (!칭찬 || !칭찬.code) {
      return;
    }
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "pill";
    버튼.textContent = 칭찬글(칭찬);
    const 켜짐 = 사람.praises.indexOf(칭찬.code) !== -1;
    버튼.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
    버튼.addEventListener("click", function () {
      칩누르기(사람, 칭찬.code, 버튼);
    });
    칩줄.appendChild(버튼);
  });

  const 다음 = document.createElement("button");
  다음.id = "review-next";
  다음.type = "button";
  다음.className = "review-next";
  다음.textContent = "다음 팀원 ›";
  다음.addEventListener("click", function () {
    const 다음순 = 다음미평가(평가순번);
    if (다음순 === -1 || 평가제출중) {
      return;
    }
    평가순번 = 다음순;
    평가탭표시();
    평가칸그리기();
    평가맨위();
  });

  칸.append(제목, 안내줄, 칩줄, 다음);
  본문.appendChild(칸);
  다음버튼갱신();
}

function 칭찬글(칭찬) {
  const 아이콘 = String(칭찬.icon || "").trim();
  const 문장 = String(칭찬.text || "").trim();
  return 아이콘 ? 아이콘 + " " + 문장 : 문장;
}

function 칩누르기(사람, 코드, 버튼) {
  if (평가제출중) {
    return;
  }
  const 이전 = 사람.praises.length;
  const 켜짐 = 버튼.getAttribute("aria-pressed") === "true";
  if (켜짐) {
    사람.praises = 사람.praises.filter(function (값) {
      return 값 !== 코드;
    });
    버튼.setAttribute("aria-pressed", "false");
    평가상태("");
  } else if (사람.praises.length >= 평가최대) {
    평가상태("최대 5개까지 고를 수 있어요.");
    return;
  } else {
    사람.praises.push(코드);
    버튼.setAttribute("aria-pressed", "true");
    평가상태("");
  }
  const 개수 = document.querySelector("#review-panel .review-count");
  if (개수) {
    개수.textContent = 사람.praises.length + "/5개 선택";
  }
  평가탭표시();
  다음버튼갱신();
  평가진행갱신();
  if (이전 < 1 && 사람.praises.length >= 1 && 다음미평가(평가순번) === -1) {
    const 제출 = document.getElementById("review-submit");
    if (제출 && 제출.scrollIntoView) {
      제출.scrollIntoView({ block: "end" });
    }
  }
}

function 다음미평가(지금) {
  for (let 순번 = 지금 + 1; 순번 < 평가대상.length; 순번 += 1) {
    if (평가대상[순번].praises.length < 1) {
      return 순번;
    }
  }
  return -1;
}

function 다음버튼갱신() {
  const 다음 = document.getElementById("review-next");
  const 사람 = 평가대상[평가순번];
  if (!다음 || !사람) {
    return;
  }
  다음.hidden = 사람.praises.length < 1 || 다음미평가(평가순번) === -1;
}

function 평가완료수() {
  return 평가대상.filter(function (사람) {
    return 사람.praises.length >= 1;
  }).length;
}

function 평가진행갱신() {
  const 완료 = 평가완료수();
  const 전체 = 평가대상.length;
  const 글 = "평가 " + 완료 + "/" + 전체 + "명 완료";
  const 진행 = document.getElementById("review-progress");
  if (진행) {
    진행.textContent = 글;
  }
  const 제출 = document.getElementById("review-submit");
  if (제출 && !평가제출중) {
    제출.textContent = "제출하기 (" + 완료 + "/" + 전체 + "명 완료)";
    제출.disabled = !평가모두골랐나();
  }
}

function 평가맨위() {
  const 카드 = document.querySelector("#review-modal .review-card");
  if (카드) {
    카드.scrollTop = 0;
  }
}

function 닉첫글(닉네임) {
  const 글자 = Array.from(String(닉네임 || "").trim());
  return 글자.length ? 글자[0] : "학";
}

function 평가모두골랐나() {
  return 평가대상.length > 0 && 평가대상.every(function (사람) {
    return 사람.praises.length >= 1 && 사람.praises.length <= 평가최대;
  });
}

function 제출버튼갱신() {
  평가진행갱신();
}

function 평가상태(문장) {
  const 상태 = document.getElementById("review-message");
  if (상태) {
    상태.textContent = 문장 || "";
  }
}

function 평가잠금(잠금) {
  const 창 = document.getElementById("review-modal");
  if (!창) {
    return;
  }
  창.querySelectorAll("button").forEach(function (버튼) {
    if (버튼.id === "review-submit") {
      버튼.disabled = true;
      return;
    }
    버튼.disabled = 잠금;
  });
  if (!잠금) {
    제출버튼갱신();
  }
}

async function 평가제출() {
  if (평가제출중 || !평가모두골랐나()) {
    return;
  }
  const 나 = 평가하는사람();
  const 마감 = 평가마감일(평가공모전);
  if (!나 || !window.sb || !마감) {
    평가상태(!마감 ? 평가결과문구.BAD : 평가연결문구);
    return;
  }
  평가제출중 = true;
  평가잠금(true);
  try {
    const 결과 = await window.sb.rpc("submit_reviews", {
      p_user: 나,
      p_contest: 평가공모전,
      p_contest_end: 마감,
      p_items: 평가대상.map(function (사람) {
        return {
          target: 사람.target_id,
          praises: 사람.praises.slice()
        };
      })
    });
    if (결과.error) {
      await 평가결과처리("", 결과.error);
      return;
    }
    const 코드 = typeof 결과.data === "string" ? 결과.data.trim() : "";
    await 평가결과처리(코드, null);
  } catch (오류) {
    평가제출중 = false;
    평가잠금(false);
    평가상태(평가연결문구);
  }
}

async function 평가결과처리(코드, 오류) {
  const 결과 = 코드 || 평가코드(오류);
  if (결과 === "OK") {
    평가제출중 = false;
    평가안내(평가결과문구.OK, true);
    return;
  }
  if (결과 === "ALREADY_DONE") {
    평가유지 = {};
    평가대상.forEach(function (사람) {
      평가유지[사람.target_id] = 사람.praises.slice();
    });
    평가이어안내 = 평가결과문구.ALREADY_DONE;
    평가제출중 = false;
    await openReview(평가공모전);
    return;
  }
  평가제출중 = false;
  평가잠금(false);
  평가상태(평가결과문구[결과] || 평가연결문구);
}

function 평가코드(오류) {
  if (!오류) {
    return "";
  }
  if (오류.평가코드 && 평가결과문구[오류.평가코드]) {
    return 오류.평가코드;
  }
  const 글 = String(오류.message || 오류.details || 오류.hint || "");
  const 코드들 = ["NOT_CLOSED", "NOT_TEAMMATE", "ALREADY_DONE", "BAD", "OK"];
  return 코드들.find(function (코드) {
    return 글.indexOf(코드) !== -1;
  }) || "";
}

function 평가실패문구(오류) {
  const 코드 = 평가코드(오류);
  return 평가결과문구[코드] || 평가연결문구;
}

function 평가창준비(넓게) {
  let 창 = document.getElementById("review-modal");
  if (!창) {
    창 = document.createElement("div");
    창.id = "review-modal";
    창.setAttribute("role", "dialog");
    창.setAttribute("aria-modal", "true");
    창.setAttribute("aria-labelledby", "review-title");
    const 카드 = document.createElement("section");
    카드.className = "review-card";
    창.appendChild(카드);
    document.body.appendChild(창);
  }
  창.className = 넓게 ? "review-modal is-wide" : "review-modal";
  if (!창.dataset.esc) {
    창.dataset.esc = "1";
    document.addEventListener("keydown", function (이벤트) {
      if (이벤트.key !== "Escape") {
        return;
      }
      const 열린창 = document.getElementById("review-modal");
      if (열린창 && !열린창.hidden) {
        이벤트.preventDefault();
        이벤트.stopPropagation();
      }
    });
  }
  창.hidden = true;
  const 카드 = 창.querySelector(".review-card");
  while (카드.firstChild) {
    카드.removeChild(카드.firstChild);
  }
  return 창;
}
