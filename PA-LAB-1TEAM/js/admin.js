// 관리자 화면.
// 공모전을 추가·수정·삭제하고, 신고 처리는 admin-report.js가 맡는다.
// 학생의 학번과 생년월일은 화면에 넣지 않는다.

let 고른구분 = "";
let 고른키워드 = [];
let 포스터주소 = "";
let 줄이는중 = false;
let 저장예약 = false;
let 작업번호 = 0;
let 수정아이디 = "";
let 삭제아이디 = "";
let 관리자공모전 = {};

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("admin-page")) {
    return;
  }
  if (!관리자화면지키기()) {
    return;
  }

  메뉴준비();
  폼준비();
  목록그리기();
  기본프로필버튼준비();
  기본장바구니버튼준비();
  매칭초기화준비();
  document.getElementById("admin-page").hidden = false;
});

function 기본장바구니버튼준비() {
  const 버튼 = document.getElementById("seed-carts");
  const 안내 = document.getElementById("seed-carts-message");
  if (!버튼 || !안내) {
    return;
  }
  버튼.addEventListener("click", function () {
    if (typeof seedDefaultCarts !== "function") {
      안내.textContent = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
      return;
    }
    버튼.disabled = true;
    안내.hidden = true;
    seedDefaultCarts().then(function () {
      안내.textContent = "기본 장바구니를 올렸어요. 이미 있던 내용은 그대로예요.";
      안내.hidden = false;
    }).catch(function () {
      안내.textContent = typeof 장바구니연결문구 === "string"
        ? 장바구니연결문구
        : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
    }).then(function () {
      버튼.disabled = false;
    });
  });
}

function 매칭초기화준비() {
  const 버튼 = document.getElementById("reset-matches");
  const 창 = document.getElementById("reset-matches-ask");
  const 안내 = document.getElementById("reset-matches-message");
  const 취소 = document.getElementById("reset-matches-no");
  const 확인 = document.getElementById("reset-matches-yes");
  if (!버튼 || !창 || !안내 || !취소 || !확인) {
    return;
  }
  버튼.addEventListener("click", function () {
    안내.hidden = true;
    창.hidden = false;
  });
  취소.addEventListener("click", function () {
    창.hidden = true;
  });
  확인.addEventListener("click", function () {
    if (typeof 관리자함수 !== "function") {
      안내.textContent = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
      return;
    }
    확인.disabled = true;
    관리자함수("admin_reset_matches", {}).then(function () {
      창.hidden = true;
      안내.textContent = "매칭 기록을 초기화했어요.";
      안내.hidden = false;
    }).catch(function (오류) {
      if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
        return;
      }
      안내.textContent = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
    }).then(function () {
      확인.disabled = false;
    });
  });
}

function 기본프로필버튼준비() {
  const 버튼 = document.getElementById("seed-profiles");
  const 안내 = document.getElementById("seed-profiles-message");
  if (!버튼 || !안내) {
    return;
  }
  버튼.addEventListener("click", function () {
    if (typeof seedDefaultProfiles !== "function") {
      안내.textContent = 프로필연결문구;
      안내.hidden = false;
      return;
    }
    버튼.disabled = true;
    안내.hidden = true;
    seedDefaultProfiles().then(function (수) {
      안내.textContent = "기본 프로필 " + 수 + "명을 올렸어요. 이미 있던 프로필은 그대로예요.";
      안내.hidden = false;
    }).catch(function () {
      안내.textContent = typeof 프로필연결문구 === "string"
        ? 프로필연결문구
        : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
    }).then(function () {
      버튼.disabled = false;
    });
  });
}

function 메뉴준비() {
  document.querySelectorAll(".admin-nav-button[data-panel]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      메뉴전환(버튼.dataset.panel);
    });
  });
  document.getElementById("add-contest").addEventListener("click", 추가열기);
  document.getElementById("cancel-contest").addEventListener("click", 목록열기);
  document.getElementById("contest-admin-rows").addEventListener("click", function (이벤트) {
    const 숨김 = 이벤트.target.closest(".admin-hide");
    const 수정 = 이벤트.target.closest(".admin-edit");
    const 삭제 = 이벤트.target.closest(".admin-delete");
    if (숨김 && !숨김.disabled) {
      숨김바꾸기(숨김);
      return;
    }
    if (수정 && !수정.disabled) {
      const 공모전 = 관리자공모전[수정.dataset.id];
      if (공모전) {
        수정열기(공모전);
      }
      return;
    }
    if (삭제 && !삭제.disabled) {
      const 공모전 = 관리자공모전[삭제.dataset.id];
      if (공모전) {
        삭제창열기(공모전);
      }
    }
  });
  document.getElementById("contest-delete-no").addEventListener("click", 삭제창닫기);
  document.getElementById("contest-delete-yes").addEventListener("click", 삭제확정);
  const 같은이름취소 = document.getElementById("contest-duplicate-no");
  const 같은이름추가 = document.getElementById("contest-duplicate-yes");
  if (같은이름취소) {
    같은이름취소.addEventListener("click", function () {
      document.getElementById("contest-duplicate").hidden = true;
    });
  }
  if (같은이름추가) {
    같은이름추가.addEventListener("click", function () {
      document.getElementById("contest-duplicate").hidden = true;
      const 시작값 = 시간입력값("contest-start");
      const 마감값 = 시간입력값("contest-end");
      const 팀입력 = 팀인원입력값();
      if (!팀입력) {
        return;
      }
      공모전저장(값("contest-name"), 시작값, 마감값, 팀입력);
    });
  }
}

function 메뉴전환(이름) {
  document.querySelectorAll(".admin-nav-button[data-panel]").forEach(function (버튼) {
    if (버튼.dataset.panel === 이름) {
      버튼.setAttribute("aria-current", "page");
    } else {
      버튼.removeAttribute("aria-current");
    }
  });
  document.getElementById("panel-contests").hidden = 이름 !== "contests";
  document.getElementById("panel-reports").hidden = 이름 !== "reports";
  const 평가칸 = document.getElementById("panel-reviews");
  if (평가칸) {
    평가칸.hidden = 이름 !== "reviews";
  }
  const 게시글칸 = document.getElementById("panel-posts");
  if (게시글칸) {
    게시글칸.hidden = 이름 !== "posts";
  }
  if (이름 === "posts" && typeof 게시글관리열기 === "function") {
    게시글관리열기();
  }
  if (이름 === "contests") {
    목록열기();
  }
  if (이름 === "reports" && typeof 신고관리새로고침 === "function") {
    신고관리새로고침();
  }
  if (이름 === "reviews" && typeof 평가목록새로고침 === "function") {
    평가목록새로고침();
  }
}

function 추가열기() {
  폼비우기();
  폼제목(false);
  폼화면보이기();
  document.getElementById("contest-name").focus();
  if (typeof getAllContests === "function") {
    getAllContests().then(function () {
      키워드칩그리기();
    }).catch(function () {
      키워드칩그리기();
    });
  }
}

function 목록열기() {
  삭제창닫기();
  document.getElementById("contest-form-view").hidden = true;
  document.getElementById("contest-list-view").hidden = false;
  목록그리기();
}

let 목록번호 = 0;

// 기본 공모전 뒤에 관리자가 넣은 공모전을 표로 쌓는다. 숨긴 것도 여기에는 남긴다.
function 목록그리기() {
  const 몸 = document.getElementById("contest-admin-rows");
  const 번호 = ++목록번호;
  몸.textContent = "";
  if (typeof getContestsForAdmin !== "function") {
    관리자목록오류();
    return;
  }
  getContestsForAdmin().then(function (추가목록) {
    if (번호 !== 목록번호) {
      return;
    }
    const 지금 = new Date();
    const 기본 = (typeof 공모전목록 === "undefined" ? [] : 공모전목록).map(function (공모전) {
      return { 공모전: 공모전, 방식: "기본" };
    });
    const 추가 = (추가목록 || []).map(function (공모전) {
      return { 공모전: 공모전, 방식: "관리자" };
    });
    관리자공모전 = {};
    (추가목록 || []).forEach(function (공모전) {
      관리자공모전[공모전.id] = 공모전;
    });
    const 안내 = document.getElementById("contest-admin-message");
    const 유지 = {
      "공모전을 추가했어요": true,
      "수정했어요": true,
      "삭제했어요": true,
      "이미 삭제된 공모전이에요.": true
    };
    if (안내 && !유지[안내.textContent]) {
      안내.hidden = true;
    }
    기본.concat(추가).forEach(function (항목) {
      목록행(항목, 지금);
    });
  }).catch(function (오류) {
    if (번호 !== 목록번호 || (typeof 관리자아님오류 === "function" && 관리자아님오류(오류))) {
      return;
    }
    관리자목록오류();
  });
}

function 관리자목록오류() {
  const 안내 = document.getElementById("contest-admin-message");
  if (!안내) {
    return;
  }
  안내.textContent = typeof 공모전연결문구 === "string"
    ? 공모전연결문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  안내.hidden = false;
}

function 목록행(항목, 지금) {
    const 공모전 = 항목.공모전;
    const 상태 = 접수상태(공모전, 지금);
    const 행 = document.createElement("tr");

    행.appendChild(칸(공모전.이름));
    행.appendChild(칸(공모전.구분 || ""));
    행.appendChild(칸(공모전.기간문구 || ""));

    const 상태칸 = document.createElement("td");
    const 배지 = document.createElement("span");
    배지.className = "contest-status " + 상태클래스(상태);
    배지.textContent = 상태;
    상태칸.appendChild(배지);
    행.appendChild(상태칸);

    행.appendChild(칸(항목.방식 === "관리자" ? "관리자 추가" : "기본 공모전"));

    const 동작칸 = document.createElement("td");
    if (항목.방식 === "관리자") {
      const 묶음 = document.createElement("div");
      묶음.className = "admin-row-actions";
      묶음.appendChild(동작버튼("수정", "admin-edit", 공모전.id));
      const 숨김 = 동작버튼(공모전.숨김 ? "다시 보이기" : "숨기기", "admin-hide", 공모전.id);
      숨김.dataset.hidden = 공모전.숨김 ? "1" : "0";
      묶음.appendChild(숨김);
      묶음.appendChild(동작버튼("삭제", "admin-delete", 공모전.id));
      동작칸.appendChild(묶음);
    }
    행.appendChild(동작칸);
    document.getElementById("contest-admin-rows").appendChild(행);
}

function 숨김바꾸기(버튼) {
  const 숨길까 = 버튼.dataset.hidden !== "1";
  버튼.disabled = true;
  setContestHidden(버튼.dataset.id, 숨길까).then(function () {
    목록그리기();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    버튼.disabled = false;
    const 안내 = document.getElementById("contest-admin-message");
    if (안내) {
      안내.textContent = typeof 공모전저장실패문구 === "string"
        ? 공모전저장실패문구
        : "저장하지 못했어요. 다시 시도해 주세요.";
      안내.hidden = false;
    }
  });
}

// 예전 삭제 버튼은 쓰지 않는다. 이제는 숨기기만 한다.
// function 공모전삭제(아이디) { 추가공모전저장하기(...); }

function 동작버튼(글자, 클래스, 아이디) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "ghost-button " + 클래스;
  버튼.dataset.id = 아이디;
  버튼.textContent = 글자;
  return 버튼;
}

function 폼제목(수정중) {
  const 제목 = document.getElementById("contest-form-title");
  const 저장 = document.getElementById("contest-save");
  const 같은이름 = document.getElementById("contest-duplicate-yes");
  if (제목) {
    제목.textContent = 수정중 ? "공모전 수정" : "공모전 추가";
  }
  if (저장) {
    저장.textContent = 수정중 ? "저장하기" : "추가하기";
  }
  if (같은이름) {
    같은이름.textContent = 수정중 ? "저장하기" : "추가하기";
  }
}

function 폼화면보이기() {
  삭제창닫기();
  document.getElementById("contest-list-view").hidden = true;
  document.getElementById("contest-form-view").hidden = false;
}

function 수정열기(공모전) {
  폼비우기();
  수정아이디 = 공모전.id;
  폼채우기(공모전);
  폼제목(true);
  폼화면보이기();
  document.getElementById("contest-name").focus();
}

function 폼채우기(공모전) {
  document.getElementById("contest-name").value = 공모전.이름 || "";
  시간넣기("contest-start", 공모전.시작);
  시간넣기("contest-end", 공모전.마감);
  고른구분 = 공모전.구분 || "";
  document.querySelectorAll("[data-scope]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", 버튼.dataset.scope === 고른구분 ? "true" : "false");
  });
  포스터주소 = 공모전.이미지 || "";
  포스터미리보기(포스터주소);
  document.getElementById("contest-people").value = 공모전.인원 || "";
  const 팀크기 = typeof getTeamSize === "function" ? getTeamSize(공모전) : { min: 2, max: 4 };
  document.getElementById("contest-min-team").value = String(팀크기.min);
  document.getElementById("contest-max-team").value = String(팀크기.max);
  고른키워드 = (공모전.키워드 || []).slice();
  키워드칩그리기();
  document.getElementById("contest-lead").value = 공모전.한줄소개 || "";
  document.getElementById("contest-host").value = [공모전.주최, 공모전.주관].filter(Boolean).join(" / ");
  document.getElementById("contest-who").value = 공모전.참여대상 || "";
  document.getElementById("contest-shape").value = 공모전.참가형태 || "";
  document.getElementById("contest-schedule").value = (공모전.진행일정 || []).map(function (항목) {
    if (!항목) {
      return "";
    }
    if (typeof 항목 === "string") {
      return 항목;
    }
    return (항목.단계 || "일정") + ": " + (항목.일정 || "");
  }).filter(Boolean).join("\n");
  document.getElementById("contest-submit").value = (공모전.제출물 || []).join("\n");
  document.getElementById("contest-prize").value = (공모전.시상내역 || []).join("\n");
  document.getElementById("contest-criteria").value = (공모전.심사기준 || []).join("\n");
  document.getElementById("contest-about").value = 공모전.소개 || "";
  document.getElementById("contest-contact").value = 공모전.문의처 || "";
}

// 날짜 칸과 시간 버튼을 한 묶음으로 만든다. 시작·마감이 같은 함수를 쓴다.
function createTimePicker(뿌리) {
  if (!뿌리) {
    return;
  }
  뿌리.textContent = "";
  const 상태 = { 날짜: "", 낮: "", 시: "", 분: "" };

  const 날짜 = document.createElement("input");
  날짜.type = "date";
  날짜.id = 뿌리.id + "-date";
  날짜.className = "time-date";
  날짜.addEventListener("change", function () {
    상태.날짜 = 날짜.value;
    미리보기();
    시간오류지우기(뿌리);
  });

  const 낮줄 = 시간줄("time-ampm", "오전 또는 오후");
  ["오전", "오후"].forEach(function (글) {
    낮줄.appendChild(시간버튼(글, function () {
      상태.낮 = 글;
      묶음표시(낮줄, 글);
    }));
  });

  const 시줄 = 시간줄("time-hours", "시");
  for (let 시 = 1; 시 <= 12; 시 += 1) {
    const 글 = String(시);
    시줄.appendChild(시간버튼(글, function () {
      상태.시 = 글;
      묶음표시(시줄, 글);
    }));
  }

  const 분줄 = 시간줄("time-minutes", "분");
  ["00", "30", "59"].forEach(function (글) {
    분줄.appendChild(시간버튼(글, function () {
      상태.분 = 글;
      묶음표시(분줄, 글);
    }));
  });

  const 미리 = document.createElement("p");
  미리.className = "time-preview";

  뿌리.append(날짜, 낮줄, 시줄, 분줄, 미리);

  function 시간버튼(글, 누름) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "time-choice";
    버튼.textContent = 글;
    버튼.setAttribute("aria-pressed", "false");
    버튼.addEventListener("click", function () {
      누름();
      미리보기();
      시간오류지우기(뿌리);
    });
    return 버튼;
  }

  function 묶음표시(줄, 글) {
    줄.querySelectorAll(".time-choice").forEach(function (버튼) {
      const 켜짐 = 버튼.dataset.minute ? 버튼.dataset.minute === 글 : 버튼.textContent === 글;
      버튼.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
      버튼.classList.toggle("is-on", 켜짐);
    });
  }

  function 미리보기() {
    const 합친 = 뿌리.시간읽기();
    if (!합친) {
      미리.textContent = "선택한 시간: 아직 고르지 않았어요";
      return;
    }
    const 날짜조각 = 상태.날짜.split("-");
    const 날 = new Date(Number(날짜조각[0]), Number(날짜조각[1]) - 1, Number(날짜조각[2]));
    const 요일 = ["일", "월", "화", "수", "목", "금", "토"][날.getDay()];
    const 분 = String(상태.분).padStart(2, "0");
    미리.textContent = "선택한 시간: " + Number(날짜조각[0]) + "년 "
      + Number(날짜조각[1]) + "월 " + Number(날짜조각[2]) + "일 ("
      + 요일 + ") " + 상태.낮 + " " + Number(상태.시) + ":" + 분;
  }

  function 기존분버튼(분) {
    const 있던것 = 분줄.querySelector(".time-legacy");
    if (있던것) {
      있던것.remove();
    }
    if (분 === "00" || 분 === "30" || 분 === "59") {
      return;
    }
    const 버튼 = 시간버튼(분 + " (기존 값)", function () {
      상태.분 = 분;
      묶음표시(분줄, 분);
    });
    버튼.classList.add("time-legacy");
    버튼.dataset.minute = 분;
    분줄.appendChild(버튼);
  }

  뿌리.시간읽기 = function () {
    if (!상태.날짜 || !상태.낮 || !상태.시 || 상태.분 === "") {
      return "";
    }
    const 시 = 이십사시(상태.낮 === "오후", Number(상태.시));
    return 상태.날짜 + "T" + 두자리(시) + ":" + 두자리(Number(상태.분));
  };

  뿌리.시간넣기 = function (값) {
    뿌리.시간비우기();
    const 글 = String(값 || "");
    const 짝 = 글.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
    if (!짝) {
      return;
    }
    const 열두 = 열두시간(Number(짝[2]));
    상태.날짜 = 짝[1];
    상태.낮 = 열두.오후 ? "오후" : "오전";
    상태.시 = String(열두.시);
    상태.분 = 짝[3];
    날짜.value = 상태.날짜;
    기존분버튼(상태.분);
    묶음표시(낮줄, 상태.낮);
    묶음표시(시줄, 상태.시);
    묶음표시(분줄, 상태.분);
    미리보기();
  };

  뿌리.시간비우기 = function () {
    상태.날짜 = "";
    상태.낮 = "";
    상태.시 = "";
    상태.분 = "";
    날짜.value = "";
    const 있던것 = 분줄.querySelector(".time-legacy");
    if (있던것) {
      있던것.remove();
    }
    뿌리.querySelectorAll(".time-choice").forEach(function (버튼) {
      버튼.setAttribute("aria-pressed", "false");
      버튼.classList.remove("is-on");
    });
    미리보기();
  };
  미리보기();
}

function 열두시간(시24) {
  const 오후 = 시24 >= 12;
  let 시 = 시24 % 12;
  if (시 === 0) {
    시 = 12;
  }
  return { 오후: 오후, 시: 시 };
}

function 이십사시(오후, 시) {
  if (!오후) {
    return 시 === 12 ? 0 : 시;
  }
  return 시 === 12 ? 12 : 시 + 12;
}

function 두자리(숫자) {
  return String(숫자).padStart(2, "0");
}

function 시간줄(클래스, 이름) {
  const 줄 = document.createElement("div");
  줄.className = 클래스;
  줄.setAttribute("role", "group");
  줄.setAttribute("aria-label", 이름);
  return 줄;
}

function 시간입력값(아이디) {
  const 칸 = document.getElementById(아이디);
  if (!칸 || typeof 칸.시간읽기 !== "function") {
    return "";
  }
  return 칸.시간읽기();
}

function 시간넣기(아이디, 값) {
  const 칸 = document.getElementById(아이디);
  if (칸 && typeof 칸.시간넣기 === "function") {
    칸.시간넣기(값);
  }
}

function 시간비우기(아이디) {
  const 칸 = document.getElementById(아이디);
  if (칸 && typeof 칸.시간비우기 === "function") {
    칸.시간비우기();
  }
}

function 시간오류지우기(뿌리) {
  const 칸 = 뿌리.closest(".field");
  if (칸) {
    칸오류지움(칸);
  }
}

function 삭제창열기(공모전) {
  삭제아이디 = 공모전.id;
  document.getElementById("contest-delete-text").textContent = "'" + (공모전.이름 || "이 공모전") + "'을 삭제할까요? 삭제하면 되돌릴 수 없고, 이 공모전을 담은 학생들의 장바구니에서도 빠져요.";
  document.getElementById("contest-delete").hidden = false;
}

function 삭제창닫기() {
  삭제아이디 = "";
  const 창 = document.getElementById("contest-delete");
  if (창) {
    창.hidden = true;
  }
}

function 삭제확정() {
  if (!삭제아이디 || typeof deleteAdminContest !== "function") {
    return;
  }
  const 아이디 = 삭제아이디;
  const 버튼 = document.getElementById("contest-delete-yes");
  버튼.disabled = true;
  deleteAdminContest(아이디).then(function () {
    삭제창닫기();
    목록안내쓰기("삭제했어요");
    목록그리기();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    if (없는공모전오류(오류)) {
      삭제창닫기();
      목록안내쓰기("이미 삭제된 공모전이에요.");
      목록그리기();
      return;
    }
    목록안내쓰기(typeof 공모전저장실패문구 === "string" ? 공모전저장실패문구 : "저장하지 못했어요. 다시 시도해 주세요.");
  }).then(function () {
    버튼.disabled = false;
  });
}

function 없는공모전오류(오류) {
  const 글 = 오류 ? String(오류.message || 오류.details || 오류.code || 오류) : "";
  return 글.indexOf("NOT_FOUND") !== -1;
}

function 목록안내쓰기(글) {
  const 안내 = document.getElementById("contest-admin-message");
  if (!안내) {
    return;
  }
  안내.textContent = 글;
  안내.hidden = !글;
}

function 칸(글자) {
  const 셀 = document.createElement("td");
  셀.textContent = 글자;
  return 셀;
}

// function 공모전삭제(아이디) {
//   추가공모전가져오기()로 고른 뒤 localStorage에 다시 저장했다.
//   이제는 setContestHidden으로 숨긴다.
// }

function 폼준비() {
  document.getElementById("contest-form").addEventListener("submit", function (이벤트) {
    이벤트.preventDefault();
    if (줄이는중) {
      저장예약 = true;
      return;
    }
    저장검사();
  });

  document.querySelectorAll("[data-scope]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      고른구분 = 버튼.dataset.scope;
      document.querySelectorAll("[data-scope]").forEach(function (다른버튼) {
        다른버튼.setAttribute("aria-pressed", 다른버튼 === 버튼 ? "true" : "false");
      });
      칸오류지움(document.getElementById("field-scope"));
    });
  });

  document.getElementById("poster-file").addEventListener("change", 포스터고르기);
  document.getElementById("poster-clear").addEventListener("click", function () {
    포스터비우기();
    document.getElementById("poster-file").value = "";
  });
  document.getElementById("keyword-add").addEventListener("click", 키워드직접추가);
  document.getElementById("keyword-input").addEventListener("keydown", function (이벤트) {
    if (이벤트.key === "Enter") {
      이벤트.preventDefault();
      키워드직접추가();
    }
  });

  키워드칩그리기();
  createTimePicker(document.getElementById("contest-start"));
  createTimePicker(document.getElementById("contest-end"));
}

function 폼비우기() {
  수정아이디 = "";
  document.getElementById("contest-form").reset();
  고른구분 = "";
  고른키워드 = [];
  작업번호 += 1;
  줄이는중 = false;
  저장예약 = false;
  포스터주소 = "";
  document.querySelectorAll("[data-scope]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", "false");
  });
  포스터미리보기("");
  키워드칩그리기();
  document.querySelectorAll("#contest-form .field").forEach(칸오류지움);
  시간비우기("contest-start");
  시간비우기("contest-end");
  const 같은이름 = document.getElementById("contest-duplicate");
  const 저장안내 = document.getElementById("contest-save-message");
  if (같은이름) {
    같은이름.hidden = true;
  }
  if (저장안내) {
    저장안내.hidden = true;
  }
}

function 키워드후보() {
  const 목록 = [];
  const 본적 = {};
  function 넣기(말) {
    const 글 = String(말 || "").trim();
    if (!글 || 본적[글]) {
      return;
    }
    본적[글] = true;
    목록.push(글);
  }
  보이는공모전목록().forEach(function (공모전) {
    (공모전.키워드 || []).forEach(넣기);
  });
  고른키워드.forEach(넣기);
  return 목록;
}

function 키워드칩그리기() {
  const 칸 = document.getElementById("keyword-chips");
  칸.textContent = "";
  키워드후보().forEach(function (말) {
    const 칩 = document.createElement("button");
    칩.type = "button";
    칩.className = "filter-chip";
    칩.textContent = 말;
    칩.setAttribute("aria-pressed", 고른키워드.indexOf(말) !== -1 ? "true" : "false");
    칩.addEventListener("click", function () {
      const 켜짐 = 칩.getAttribute("aria-pressed") !== "true";
      칩.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
      if (켜짐) {
        고른키워드.push(말);
      } else {
        고른키워드 = 고른키워드.filter(function (고른말) {
          return 고른말 !== 말;
        });
      }
    });
    칸.appendChild(칩);
  });
}

function 키워드직접추가() {
  const 입력 = document.getElementById("keyword-input");
  const 말 = 입력.value.trim();
  if (!말) {
    return;
  }
  if (고른키워드.indexOf(말) === -1) {
    고른키워드.push(말);
  }
  입력.value = "";
  키워드칩그리기();
}

function 포스터고르기() {
  const 파일칸 = document.getElementById("poster-file");
  const 파일 = 파일칸.files && 파일칸.files[0];
  칸오류지움(document.getElementById("field-poster"));
  if (!파일) {
    포스터비우기();
    return;
  }
  if (!파일.type || 파일.type.indexOf("image/") !== 0) {
    파일칸.value = "";
    포스터비우기();
    칸오류(document.getElementById("field-poster"), "이미지 파일만 올릴 수 있어요.");
    return;
  }

  const 번호 = ++작업번호;
  줄이는중 = true;
  포스터주소 = "";
  이미지줄이기(파일, function (주소, 너무큼) {
    if (번호 !== 작업번호) {
      return;
    }
    줄이는중 = false;
    if (너무큼) {
      파일칸.value = "";
      포스터주소 = "";
      포스터미리보기("");
      칸오류(document.getElementById("field-poster"), "사진 용량이 너무 커요. 더 작은 사진을 골라 주세요.");
      저장예약 = false;
      return;
    }
    포스터주소 = 주소 || "";
    if (!포스터주소) {
      칸오류(document.getElementById("field-poster"), "이미지를 읽지 못했어요. 다른 파일을 선택해 주세요.");
      포스터미리보기("");
    } else {
      포스터미리보기(포스터주소);
    }
    if (저장예약) {
      저장예약 = false;
      if (포스터주소) {
        저장검사();
      }
    }
  });
}

function 포스터비우기() {
  작업번호 += 1;
  줄이는중 = false;
  저장예약 = false;
  포스터주소 = "";
  포스터미리보기("");
}

function 포스터미리보기(주소) {
  const 칸 = document.getElementById("poster-preview");
  const 빼기 = document.getElementById("poster-clear");
  칸.textContent = "";
  if (!주소) {
    칸.hidden = true;
    빼기.hidden = true;
    return;
  }
  const 그림 = document.createElement("img");
  그림.src = 주소;
  그림.alt = "줄여 둔 포스터 미리보기";
  칸.appendChild(그림);
  칸.hidden = false;
  빼기.hidden = false;
}

// 가로 800px, JPEG로 줄인다. 저장되는 글자 크기가 700KB를 넘으면 품질만 한 번 더 낮춘다.
function 이미지줄이기(파일, 완료) {
  const 읽기 = new FileReader();
  읽기.onerror = function () {
    완료("", false);
  };
  읽기.onload = function () {
    const 그림 = new Image();
    그림.onload = function () {
      const 최대가로 = 800;
      const 비율 = 그림.width > 최대가로 ? 최대가로 / 그림.width : 1;
      const 가로 = Math.max(1, Math.round(그림.width * 비율));
      const 세로 = Math.max(1, Math.round(그림.height * 비율));
      const 한도 = 700 * 1024;
      try {
        const 캔버스 = document.createElement("canvas");
        캔버스.width = 가로;
        캔버스.height = 세로;
        const 붓 = 캔버스.getContext("2d");
        // 투명한 PNG를 JPEG로 바꾸면 빈 곳이 검게 보이므로 먼저 하얗게 칠한다.
        붓.fillStyle = "#ffffff";
        붓.fillRect(0, 0, 가로, 세로);
        붓.drawImage(그림, 0, 0, 가로, 세로);
        let 결과 = 캔버스.toDataURL("image/jpeg", 0.8);
        if (결과.length > 한도) {
          결과 = 캔버스.toDataURL("image/jpeg", 0.6);
        }
        if (결과.length > 한도) {
          완료("", true);
          return;
        }
        완료(결과, false);
      } catch (오류) {
        완료("", false);
      }
    };
    그림.onerror = function () {
      완료("", false);
    };
    그림.src = 읽기.result;
  };
  읽기.readAsDataURL(파일);
}

function 저장검사() {
  document.querySelectorAll("#contest-form .field").forEach(칸오류지움);
  let 문제칸 = null;

  function 문제(아이디, 문구) {
    const 칸 = document.getElementById(아이디);
    칸오류(칸, 문구);
    if (!문제칸) {
      문제칸 = 칸;
    }
  }

  const 이름 = 값("contest-name");
  const 시작값 = 시간입력값("contest-start");
  const 마감값 = 시간입력값("contest-end");
  if (!이름) {
    문제("field-name", "공모전 이름을 입력해 주세요.");
  }
  if (!시작값) {
    문제("field-start", "시간을 모두 골라 주세요.");
  }
  if (!마감값) {
    문제("field-end", "시간을 모두 골라 주세요.");
  }
  if (시작값 && 마감값 && new Date(마감값) < new Date(시작값)) {
    문제("field-end", "마감 일시는 시작 일시보다 빠를 수 없어요.");
  }
  if (!고른구분) {
    문제("field-scope", "교내 또는 교외를 선택해 주세요.");
  }
  const 팀입력 = 팀인원입력값();
  if (!팀입력) {
    문제("field-team", "팀 인원은 2~6명 사이로, 최소가 최대보다 클 수 없어요.");
  }

  if (문제칸) {
    const 입력 = 문제칸.querySelector("input, textarea, button");
    if (입력) {
      입력.focus();
    }
    return;
  }

  const 같은이름 = 보이는공모전목록().some(function (공모전) {
    return (공모전.이름 || "").trim() === 이름 && 공모전.id !== 수정아이디;
  });
  if (같은이름) {
    const 상자 = document.getElementById("contest-duplicate");
    const 글 = document.getElementById("contest-duplicate-text");
    if (글) {
      글.textContent = 수정아이디
        ? "같은 이름의 공모전이 이미 있어요. 그래도 저장할까요?"
        : "같은 이름의 공모전이 이미 있어요. 그래도 추가할까요?";
    }
    if (상자) {
      상자.hidden = false;
    }
    return;
  }
  공모전저장(이름, 시작값, 마감값, 팀입력);
}

// 저장 규칙(23514)에 걸린 경우만 사진 용량 안내로 바꾼다.
function 용량규칙오류(오류) {
  if (!오류) {
    return false;
  }
  if (String(오류.code || "") === "23514") {
    return true;
  }
  const 글 = String(오류.message || "") + String(오류.details || "");
  return 글.indexOf("23514") !== -1;
}

function 팀인원입력값() {
  const 최소 = 정수칸("contest-min-team");
  const 최대 = 정수칸("contest-max-team");
  if (최소 === null || 최대 === null || 최소 < 2 || 최소 > 6 || 최대 < 2 || 최대 > 6 || 최소 > 최대) {
    return null;
  }
  return { min: 최소, max: 최대 };
}

function 정수칸(아이디) {
  const 글 = document.getElementById(아이디).value.trim();
  if (!/^\d+$/.test(글)) {
    return null;
  }
  return Number(글);
}

function 공모전저장(이름, 시작값, 마감값, 팀입력) {
  const 시작 = new Date(시작값);
  const 마감 = new Date(마감값);
  const 직접키워드 = document.getElementById("keyword-input").value.trim();
  const 키워드 = 고른키워드.slice();
  if (직접키워드 && 키워드.indexOf(직접키워드) === -1) {
    키워드.push(직접키워드);
  }
  const 시상내역 = 줄목록(값("contest-prize"));
  const 공모전 = {
    등록방식: "관리자",
    이미지: 포스터주소,
    이름: 이름,
    기간문구: 시각문구(시작) + " ~ " + 시각문구(마감),
    시작: 일시저장값(시작값),
    마감: 일시저장값(마감값),
    인원: 값("contest-people"),
    minTeam: 팀입력.min,
    maxTeam: 팀입력.max,
    구분: 고른구분,
    키워드: 키워드,
    한줄소개: 값("contest-lead"),
    주최: 값("contest-host"),
    주관: "",
    참여대상: 값("contest-who"),
    참가형태: 값("contest-shape"),
    진행일정: 줄목록(값("contest-schedule")).map(일정항목),
    제출물: 줄목록(값("contest-submit")),
    시상내역: 시상내역,
    시상요약: 시상한줄(시상내역),
    심사기준: 줄목록(값("contest-criteria")),
    소개: document.getElementById("contest-about").value.trim(),
    문의처: 값("contest-contact")
  };

  const 저장버튼 = document.getElementById("contest-save");
  const 상태 = document.getElementById("contest-save-message");
  if (저장버튼) {
    저장버튼.disabled = true;
  }
  if (상태) {
    상태.hidden = true;
  }
  const 고치는중 = !!수정아이디;
  saveAdminContest(공모전, 수정아이디 || null).then(function () {
    목록안내쓰기(고치는중 ? "수정했어요" : "공모전을 추가했어요");
    목록열기();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    if (상태) {
      상태.textContent = 용량규칙오류(오류)
        ? "사진 용량이 너무 커서 저장하지 못했어요."
        : (typeof 공모전저장실패문구 === "string"
          ? 공모전저장실패문구
          : "저장하지 못했어요. 다시 시도해 주세요.");
      상태.hidden = false;
    }
  }).then(function () {
    if (저장버튼) {
      저장버튼.disabled = false;
    }
  });
}

function 값(아이디) {
  return document.getElementById(아이디).value.trim();
}

function 줄목록(글) {
  return String(글 || "").split(/\r?\n/).map(function (줄) {
    return 줄.trim();
  }).filter(Boolean);
}

function 일정항목(줄) {
  const 위치 = 줄.indexOf(":");
  if (위치 > 0 && 위치 <= 12) {
    return {
      단계: 줄.slice(0, 위치).trim(),
      일정: 줄.slice(위치 + 1).trim()
    };
  }
  return { 단계: "일정", 일정: 줄 };
}

function 시상한줄(항목들) {
  if (!항목들.length) {
    return "";
  }
  const 합 = 항목들.join(" · ");
  if (합.length <= 40) {
    return 합;
  }
  return 항목들[0];
}

function 시각문구(시각) {
  const 요일 = ["일", "월", "화", "수", "목", "금", "토"][시각.getDay()];
  const 월 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  const 시 = String(시각.getHours()).padStart(2, "0");
  const 분 = String(시각.getMinutes()).padStart(2, "0");
  return 시각.getFullYear() + "." + 월 + "." + 일 + "(" + 요일 + ") " + 시 + ":" + 분;
}

function 일시저장값(입력값) {
  return 입력값.length === 16 ? 입력값 + ":00" : 입력값;
}

function 칸오류(칸, 문구) {
  const 안내 = 칸.querySelector(".field-error");
  if (!안내) {
    return;
  }
  안내.hidden = false;
  안내.textContent = 문구;
  const 입력 = 칸.querySelector("input, textarea");
  if (입력) {
    입력.setAttribute("aria-invalid", "true");
  }
}

function 칸오류지움(칸) {
  const 안내 = 칸.querySelector(".field-error");
  if (!안내) {
    return;
  }
  안내.hidden = true;
  안내.textContent = "";
  const 입력 = 칸.querySelector("input, textarea");
  if (입력) {
    입력.removeAttribute("aria-invalid");
  }
}
