// 참여완료는 증명 상태를 먼저 본다. 승인된 뒤에만 상호평가를 연다.
// 제출한 이름은 다시 보여 주지 않는다. 온도, 점수, 학번은 적지 않는다.

const 평가최대 = 5;
const 평가연결문구 = "잠시 후 다시 시도해 주세요.";

const 평가결과문구 = {
  OK: "상호평가를 제출했어요. 고마워요!",
  NOT_CLOSED: "공모전이 끝난 뒤에 평가할 수 있어요.",
  NOT_APPROVED: "학생회 승인 후에 평가할 수 있어요.",
  NOT_TEAMMATE: "같은 팀 팀원만 평가할 수 있어요.",
  ALREADY_DONE: "이미 평가한 팀원이 있어요.",
  BAD: "선택 내용을 확인해 주세요."
};

let 평가공모전 = "";
let 평가대상 = [];
let 평가제출중 = false;
let 평가이어안내 = "";
let 증명제출중 = false;

const 증명결과문구 = {
  OK: "제출했어요. 학생회 확인 후 상호평가를 할 수 있어요.",
  ALREADY: "이미 제출했어요.",
  NOT_JOINED: "참가한 공모전만 제출할 수 있어요.",
  BAD: "입력 내용을 확인해 주세요."
};

// 증명 상태에 따라 폼, 대기 안내, 상호평가 중 하나를 연다.
async function openCompletion(contestId) {
  if (!contestId) {
    return;
  }
  const 나 = 평가하는사람();
  if (!나 || !window.sb) {
    증명안내(평가연결문구);
    return;
  }
  let 상태 = "";
  try {
    const 결과 = await window.sb.rpc("get_my_proof_status", {
      p_user: 나,
      p_contest: contestId
    });
    if (결과.error) {
      throw 결과.error;
    }
    상태 = typeof 결과.data === "string" ? 결과.data.trim() : "";
  } catch (오류) {
    증명안내(평가연결문구);
    return;
  }
  if (상태 === "none") {
    증명폼열기(contestId, "");
    return;
  }
  if (상태 === "pending") {
    증명안내("학생회가 확인하고 있어요. 승인되면 상호평가를 할 수 있어요.");
    return;
  }
  if (상태 === "rejected") {
    증명폼열기(contestId, "반려되었어요. 내용을 고쳐 다시 제출해 주세요.");
    return;
  }
  if (상태 === "approved") {
    if (typeof openReview === "function") {
      openReview(contestId);
    }
    return;
  }
  증명안내(평가연결문구);
}

function 증명공모전(아이디) {
  let 공모전 = null;
  if (typeof 공모전찾기 === "function") {
    공모전 = 공모전찾기(아이디);
  }
  if (!공모전 && typeof 보이는공모전목록 === "function") {
    공모전 = 보이는공모전목록().find(function (항목) {
      return 항목.id === 아이디;
    }) || null;
  }
  if (!공모전 && typeof 공모전목록 !== "undefined") {
    공모전 = 공모전목록.find(function (항목) {
      return 항목.id === 아이디;
    }) || null;
  }
  return 공모전;
}

function 증명안내(문장) {
  const 창 = 증명창준비();
  const 카드 = 창.querySelector(".proof-card");
  const 제목 = document.createElement("h2");
  제목.id = "proof-title";
  제목.textContent = "활동 증명";
  const 글 = document.createElement("p");
  글.textContent = 문장;
  const 확인 = document.createElement("button");
  확인.type = "button";
  확인.className = "primary-button";
  확인.textContent = "확인";
  확인.addEventListener("click", function () {
    창.hidden = true;
  });
  카드.append(제목, 글, 확인);
  창.hidden = false;
  확인.focus();
}

// 제출 전이나 반려일 때 여는 폼. 반려 문구가 있으면 맨 위에 보여 준다.
function 증명폼열기(contestId, 반려문구) {
  const 공모전 = 증명공모전(contestId);
  const 공모전이름 = 공모전 && 공모전.이름 ? String(공모전.이름).trim() : "";
  증명제출중 = false;

  const 창 = 증명창준비();
  const 카드 = 창.querySelector(".proof-card");

  const 제목 = document.createElement("h2");
  제목.id = "proof-title";
  제목.textContent = "활동 증명";

  const 본문 = document.createElement("div");
  본문.className = "proof-body";

  if (반려문구) {
    const 반려 = document.createElement("p");
    반려.className = "proof-reject";
    반려.textContent = 반려문구;
    본문.appendChild(반려);
  }

  const 이름칸 = 증명입력칸("공모전 이름", "text");
  이름칸.입력.value = 공모전이름;
  이름칸.입력.readOnly = true;
  이름칸.입력.classList.add("is-readonly");

  const 활동칸 = 증명입력칸("활동 내용", "textarea");
  활동칸.입력.maxLength = 500;
  const 활동안내 = document.createElement("p");
  활동안내.className = "proof-hint";
  활동안내.textContent = "어떤 역할을 맡아 무엇을 했는지 간단히 적어 주세요.";
  const 활동수 = document.createElement("p");
  활동수.className = "proof-count";
  활동수.textContent = "0/500자";
  활동칸.입력.addEventListener("input", function () {
    활동수.textContent = 활동칸.입력.value.length + "/500자";
    활동칸.오류.textContent = "";
  });

  const 사람칸 = 증명입력칸("이름", "text");
  사람칸.입력.maxLength = 30;
  const 사람안내 = document.createElement("p");
  사람안내.className = "proof-hint";
  사람안내.textContent = "시연 단계에서는 실제 이름 대신 가짜 이름을 써 주세요.";
  사람칸.입력.addEventListener("input", function () {
    사람칸.오류.textContent = "";
  });

  const 증빙칸 = 증명입력칸("증빙 자료", "textarea");
  증빙칸.입력.maxLength = 300;
  const 증빙안내 = document.createElement("p");
  증빙안내.className = "proof-hint";
  증빙안내.textContent = "이수증·결과물 링크나 설명을 적어 주세요. (파일 올리기는 준비 중)";
  증빙칸.입력.addEventListener("input", function () {
    증빙칸.오류.textContent = "";
  });

  활동칸.묶음.append(활동안내, 활동칸.입력, 활동수, 활동칸.오류);
  사람칸.묶음.append(사람안내, 사람칸.입력, 사람칸.오류);
  증빙칸.묶음.append(증빙안내, 증빙칸.입력, 증빙칸.오류);
  본문.append(이름칸.묶음, 활동칸.묶음, 사람칸.묶음, 증빙칸.묶음);

  const 상태 = document.createElement("p");
  상태.id = "proof-message";
  상태.className = "proof-message";
  상태.setAttribute("role", "status");

  const 동작 = document.createElement("div");
  동작.className = "proof-actions";
  const 취소 = document.createElement("button");
  취소.type = "button";
  취소.className = "ghost-button";
  취소.textContent = "취소";
  취소.addEventListener("click", function () {
    if (증명제출중) {
      return;
    }
    사람칸.입력.value = "";
    창.hidden = true;
  });
  const 제출 = document.createElement("button");
  제출.type = "button";
  제출.className = "primary-button proof-submit";
  제출.textContent = "제출하기";
  제출.addEventListener("click", function () {
    증명제출(contestId, 공모전이름, 활동칸, 사람칸, 증빙칸, 상태);
  });
  동작.append(취소, 제출);

  카드.append(제목, 본문, 상태, 동작);
  창.hidden = false;
  제목.tabIndex = -1;
  제목.focus();
}

function 증명입력칸(라벨글, 종류) {
  const 묶음 = document.createElement("div");
  묶음.className = "proof-field";
  const 라벨 = document.createElement("label");
  라벨.textContent = 라벨글;
  const 입력 = 종류 === "textarea" ? document.createElement("textarea") : document.createElement("input");
  if (입력.tagName === "INPUT") {
    입력.type = "text";
  }
  입력.autocomplete = "off";
  const 오류 = document.createElement("p");
  오류.className = "proof-error";
  묶음.append(라벨, 입력, 오류);
  return { 묶음: 묶음, 입력: 입력, 오류: 오류 };
}

function 증명글자검사(활동, 이름, 증빙) {
  const 결과 = { 활동: "", 이름: "", 증빙: "" };
  if (활동.length < 10) {
    결과.활동 = "10자 이상 적어 주세요.";
  } else if (활동.length > 500) {
    결과.활동 = "500자 이하로 적어 주세요.";
  }
  if (이름.length < 1) {
    결과.이름 = "이름을 적어 주세요.";
  } else if (이름.length > 30) {
    결과.이름 = "30자 이하로 적어 주세요.";
  }
  if (증빙.length > 300) {
    결과.증빙 = "300자 이하로 적어 주세요.";
  }
  return 결과;
}

function 증명잠금(잠금) {
  const 창 = document.getElementById("proof-modal");
  if (!창) {
    return;
  }
  창.querySelectorAll("button, input, textarea").forEach(function (요소) {
    요소.disabled = 잠금;
  });
}

async function 증명제출(contestId, 공모전이름, 활동칸, 사람칸, 증빙칸, 상태) {
  if (증명제출중) {
    return;
  }
  const 활동 = 활동칸.입력.value.trim();
  const 이름 = 사람칸.입력.value.trim();
  const 증빙 = 증빙칸.입력.value.trim();
  const 검사 = 증명글자검사(활동, 이름, 증빙);
  활동칸.오류.textContent = 검사.활동;
  사람칸.오류.textContent = 검사.이름;
  증빙칸.오류.textContent = 검사.증빙;
  if (검사.활동 || 검사.이름 || 검사.증빙) {
    상태.textContent = "";
    return;
  }
  const 나 = 평가하는사람();
  if (!나 || !window.sb || !공모전이름) {
    상태.textContent = 공모전이름 ? 평가연결문구 : 증명결과문구.BAD;
    return;
  }
  증명제출중 = true;
  증명잠금(true);
  상태.textContent = "";
  try {
    const 결과 = await window.sb.rpc("submit_proof", {
      p_user: 나,
      p_contest: contestId,
      p_title: 공모전이름,
      p_activity: 활동,
      p_name: 이름,
      p_evidence: 증빙
    });
    if (결과.error) {
      증명제출중 = false;
      증명잠금(false);
      상태.textContent = 증명실패문구(결과.error);
      return;
    }
    const 코드 = typeof 결과.data === "string" ? 결과.data.trim() : "";
    if (코드 === "OK") {
      사람칸.입력.value = "";
      증명제출중 = false;
      증명안내(증명결과문구.OK);
      return;
    }
    증명제출중 = false;
    증명잠금(false);
    상태.textContent = 증명결과문구[코드] || 평가연결문구;
  } catch (오류) {
    증명제출중 = false;
    증명잠금(false);
    상태.textContent = 평가연결문구;
  }
}

function 증명실패문구(오류) {
  const 글 = String((오류 && (오류.message || 오류.details || 오류.hint)) || "");
  const 코드들 = ["ALREADY", "NOT_JOINED", "BAD", "OK"];
  const 코드 = 코드들.find(function (값) {
    return 글.indexOf(값) !== -1;
  });
  return 증명결과문구[코드] || 평가연결문구;
}

function 증명창준비() {
  let 창 = document.getElementById("proof-modal");
  if (!창) {
    창 = document.createElement("div");
    창.id = "proof-modal";
    창.className = "proof-modal";
    창.setAttribute("role", "dialog");
    창.setAttribute("aria-modal", "true");
    창.setAttribute("aria-labelledby", "proof-title");
    const 카드 = document.createElement("section");
    카드.className = "proof-card";
    창.appendChild(카드);
    document.body.appendChild(창);
  }
  창.hidden = true;
  const 카드 = 창.querySelector(".proof-card");
  while (카드.firstChild) {
    카드.removeChild(카드.firstChild);
  }
  return 창;
}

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
    평가안내("같은 공모전에서 팀이 확정된 팀원이 없어 평가할 대상이 없어요.");
    return;
  }
  const 남은 = 목록.filter(function (항목) {
    return !항목.done;
  });
  if (!남은.length) {
    평가안내("상호평가를 모두 마쳤어요. 고마워요!");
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
    return {
      target_id: 항목.target_id,
      닉네임: 닉네임 || "학생",
      praises: []
    };
  });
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

function 평가안내(문장) {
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
  });
  카드.append(제목, 글, 확인);
  창.hidden = false;
  확인.focus();
}

function 평가창그리기() {
  const 창 = 평가창준비(true);
  const 카드 = 창.querySelector(".review-card");

  const 제목 = document.createElement("h2");
  제목.id = "review-title";
  제목.textContent = "상호평가";

  const 안내 = document.createElement("p");
  안내.className = "review-guide";
  안내.textContent = "팀원에게 고마웠던 점을 골라 주세요. 누가 골랐는지는 상대에게 보이지 않아요.";

  const 목록 = document.createElement("div");
  목록.className = "review-list";
  평가대상.forEach(function (사람) {
    목록.appendChild(평가카드(사람));
  });

  const 주의 = document.createElement("p");
  주의.className = "review-note";
  주의.textContent = "제출 후에는 수정할 수 없어요.";

  const 상태 = document.createElement("p");
  상태.id = "review-message";
  상태.className = "review-message";
  상태.setAttribute("role", "status");

  const 동작 = document.createElement("div");
  동작.className = "review-actions";

  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "ghost-button";
  닫기.textContent = "닫기";
  닫기.addEventListener("click", function () {
    if (평가제출중) {
      return;
    }
    창.hidden = true;
  });

  const 제출 = document.createElement("button");
  제출.id = "review-submit";
  제출.type = "button";
  제출.className = "primary-button review-submit";
  제출.textContent = "제출하기";
  제출.disabled = true;
  제출.addEventListener("click", function () {
    평가제출();
  });

  동작.append(닫기, 제출);
  카드.append(제목, 안내, 목록, 주의, 상태, 동작);
  창.hidden = false;
  if (평가이어안내) {
    상태.textContent = 평가이어안내;
    평가이어안내 = "";
  }
  제목.tabIndex = -1;
  제목.focus();
}

function 평가카드(사람) {
  const 카드 = document.createElement("article");
  카드.className = "review-person";

  const 이름 = document.createElement("p");
  이름.className = "review-name";
  이름.textContent = 사람.닉네임;

  const 개수 = document.createElement("p");
  개수.className = "review-count";
  개수.textContent = "0/5개 선택";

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
    버튼.setAttribute("aria-pressed", "false");
    버튼.addEventListener("click", function () {
      칩누르기(사람, 칭찬.code, 버튼, 카드);
    });
    칩줄.appendChild(버튼);
  });

  카드.append(이름, 개수, 칩줄);
  return 카드;
}

function 칭찬글(칭찬) {
  const 아이콘 = String(칭찬.icon || "").trim();
  const 문장 = String(칭찬.text || "").trim();
  return 아이콘 ? 아이콘 + " " + 문장 : 문장;
}

function 칩누르기(사람, 코드, 버튼, 카드) {
  if (평가제출중) {
    return;
  }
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
  const 개수 = 카드.querySelector(".review-count");
  if (개수) {
    개수.textContent = 사람.praises.length + "/5개 선택";
  }
  제출버튼갱신();
}

function 평가모두골랐나() {
  return 평가대상.length > 0 && 평가대상.every(function (사람) {
    return 사람.praises.length >= 1 && 사람.praises.length <= 평가최대;
  });
}

function 제출버튼갱신() {
  const 제출 = document.getElementById("review-submit");
  if (!제출 || 평가제출중) {
    return;
  }
  제출.disabled = !평가모두골랐나();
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
    평가안내(평가결과문구.OK);
    return;
  }
  if (결과 === "ALREADY_DONE") {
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
  const 코드들 = ["NOT_CLOSED", "NOT_APPROVED", "NOT_TEAMMATE", "ALREADY_DONE", "BAD", "OK"];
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
  창.hidden = true;
  const 카드 = 창.querySelector(".review-card");
  while (카드.firstChild) {
    카드.removeChild(카드.firstChild);
  }
  return 창;
}
