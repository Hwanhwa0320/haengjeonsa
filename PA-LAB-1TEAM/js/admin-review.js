// 관리자의 상호평가 기록.
// 평가 문장은 [내용 열기] 전에는 그리지 않는다.
// 점수와 온도는 보여 주지 않는다. 학번과 생년월일도 넣지 않는다.

let 평가목록 = [];
let 공모전이름표 = {};
let 닉네임표 = {};
let 연평가 = "";
let 평가번호 = 0;

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("panel-reviews")) {
    return;
  }
  if (typeof 로그인한관리자가져오기 !== "function" || !로그인한관리자가져오기()) {
    return;
  }
  평가화면준비();
  평가초기화준비();
});

function 평가화면준비() {
  const 평가 = document.getElementById("review-list");
  if (평가) {
    평가.addEventListener("click", 평가클릭);
  }
}

function 평가초기화준비() {
  const 버튼 = document.getElementById("reset-reviews");
  const 창 = document.getElementById("reset-reviews-ask");
  const 안내 = document.getElementById("reset-reviews-message");
  const 취소 = document.getElementById("reset-reviews-no");
  const 확인 = document.getElementById("reset-reviews-yes");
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
    관리자함수("admin_reset_reviews", {}).then(function (값) {
      if (!관리자값확인(값)) {
        return;
      }
      if (값 !== "OK") {
        안내.textContent = "초기화하지 못했어요. 다시 시도해 주세요.";
        안내.hidden = false;
        return;
      }
      창.hidden = true;
      안내.textContent = "상호평가 기록을 지웠어요.";
      안내.hidden = false;
      평가목록 = [];
      연평가 = "";
      if (!document.getElementById("panel-reviews").hidden) {
        평가목록그리기();
      }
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

function 평가목록새로고침() {
  const 칸 = document.getElementById("review-list");
  const 빈칸 = document.getElementById("review-empty");
  const 안내 = document.getElementById("review-message");
  if (!칸 || typeof 관리자함수 !== "function") {
    return;
  }
  const 번호 = ++평가번호;
  칸.textContent = "";
  if (빈칸) {
    빈칸.hidden = true;
  }
  if (안내) {
    안내.hidden = true;
  }
  칸.appendChild(증명안내줄("불러오는 중이에요"));
  const 공모전일 = typeof getAllContests === "function"
    ? getAllContests()
    : Promise.resolve(typeof 공모전목록 === "undefined" ? [] : 공모전목록);
  Promise.all([관리자함수("admin_list_reviews", {}), 공모전일]).then(function (결과) {
    if (번호 !== 평가번호) {
      return;
    }
    if (!관리자값확인(결과[0])) {
      return;
    }
    공모전이름기억(결과[1]);
    평가목록 = 목록으로(결과[0]);
    return 닉네임채우기(평가사람아이디(평가목록)).then(function () {
      if (번호 !== 평가번호) {
        return;
      }
      평가목록그리기();
    });
  }).catch(function (오류) {
    if (번호 !== 평가번호) {
      return;
    }
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    칸.textContent = "";
    평가메시지("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  });
}


function 평가목록그리기() {
  const 칸 = document.getElementById("review-list");
  const 빈칸 = document.getElementById("review-empty");
  if (!칸) {
    return;
  }
  칸.textContent = "";
  if (빈칸) {
    빈칸.hidden = 평가목록.length !== 0;
  }
  평가목록.forEach(function (행) {
    칸.appendChild(평가카드(행));
  });
}

function 평가카드(행) {
  const 아이디 = 행 && 행.id ? String(행.id) : "";
  const 카드 = document.createElement("article");
  카드.className = "proof-card";

  const 요약 = document.createElement("p");
  요약.className = "proof-summary";
  요약.appendChild(증명조각(공모전이름(행.contest_id, "")));
  const 누구 = document.createElement("span");
  누구.textContent = 사람줄(행.reviewer_id) + " → " + 사람줄(행.target_id);
  요약.appendChild(누구);
  요약.appendChild(증명조각(제출일글(행.created_at)));

  const 버튼줄 = document.createElement("div");
  버튼줄.className = "proof-actions";
  const 열기 = document.createElement("button");
  열기.type = "button";
  열기.className = "ghost-button proof-open";
  열기.dataset.reviewOpen = 아이디;
  열기.textContent = 연평가 === 아이디 ? "내용 닫기" : "내용 열기";
  버튼줄.appendChild(열기);

  const 본문 = document.createElement("div");
  본문.className = "proof-detail";
  본문.hidden = 연평가 !== 아이디;
  if (연평가 === 아이디) {
    평가본문채우기(본문, 행.praises);
  }

  카드.append(요약, 버튼줄, 본문);
  return 카드;
}

function 평가클릭(이벤트) {
  const 열기 = 이벤트.target.closest("[data-review-open]");
  if (!열기) {
    return;
  }
  연평가 = 연평가 === 열기.dataset.reviewOpen ? "" : 열기.dataset.reviewOpen;
  평가목록그리기();
}

function 평가본문채우기(칸, 칭찬) {
  칸.textContent = "";
  const 코드들 = 칭찬목록(칭찬);
  if (코드들.length === 0) {
    const 없음 = document.createElement("p");
    없음.className = "proof-text";
    없음.textContent = "고른 문장이 없어요";
    칸.appendChild(없음);
    return;
  }
  const 목록 = document.createElement("ul");
  목록.className = "praise-list";
  코드들.forEach(function (코드) {
    const 항목 = document.createElement("li");
    항목.textContent = 칭찬문장(코드);
    목록.appendChild(항목);
  });
  칸.appendChild(목록);
}

function 칭찬목록(값) {
  if (Array.isArray(값)) {
    return 값.filter(function (코드) {
      return 코드 !== null && 코드 !== undefined && String(코드) !== "";
    });
  }
  if (typeof 값 === "string" && 값.trim()) {
    try {
      const 파싱 = JSON.parse(값);
      if (Array.isArray(파싱)) {
        return 칭찬목록(파싱);
      }
    } catch (오류) {
      return [값.trim()];
    }
  }
  return [];
}

function 칭찬문장(코드) {
  const 키 = String(코드);
  const 목록 = typeof PRAISE_OPTIONS === "undefined" ? [] : PRAISE_OPTIONS;
  let 찾음 = null;
  if (Array.isArray(목록)) {
    찾음 = 목록.find(function (항목) {
      return 항목 && (항목.code === 키 || 항목.id === 키);
    }) || null;
  } else if (목록 && typeof 목록 === "object") {
    const 값 = 목록[키];
    if (typeof 값 === "string") {
      return 값;
    }
    찾음 = 값 || null;
  }
  if (!찾음) {
    const 글 = String(코드 || "");
    if (/[가-힣]/.test(글)) {
      return 글;
    }
    return "문장을 찾지 못했어요";
  }
  const 아이콘 = 찾음.icon || 찾음.아이콘 || "";
  const 문장 = 찾음.text || 찾음.문장 || 찾음.label || "";
  if (!문장) {
    return "문장을 찾지 못했어요";
  }
  return 아이콘 ? 아이콘 + " " + 문장 : 문장;
}

function 공모전이름기억(목록) {
  공모전이름표 = {};
  (목록 || []).forEach(function (공모전) {
    if (공모전 && 공모전.id) {
      공모전이름표[공모전.id] = 공모전.이름 || "";
    }
  });
}

function 공모전이름(아이디, 제목) {
  const 적힌이름 = String(제목 || "").trim();
  if (적힌이름) {
    return 적힌이름;
  }
  return 공모전이름표[아이디] || "공모전";
}

function 사람줄(공개아이디) {
  const 아이디 = String(공개아이디 || "").trim();
  if (!아이디) {
    return "학생";
  }
  const 닉네임 = 닉네임표[아이디] || "";
  return 닉네임 ? 아이디 + " " + 닉네임 : 아이디;
}

function 닉네임채우기(아이디들) {
  아이디들.forEach(function (아이디) {
    if (닉네임표[아이디]) {
      return;
    }
    if (typeof 학생표시 === "function") {
      const 사람 = 학생표시(아이디);
      if (사람 && 사람.닉네임 && 사람.닉네임 !== "학생") {
        닉네임표[아이디] = 사람.닉네임;
      }
    }
  });
  if (!아이디들.length || typeof getProfiles !== "function") {
    return Promise.resolve();
  }
  return getProfiles(아이디들).then(function (맵) {
    아이디들.forEach(function (아이디) {
      const 프로필 = 맵 && 맵[아이디];
      if (프로필 && 프로필.닉네임) {
        닉네임표[아이디] = 프로필.닉네임;
      }
    });
  }).catch(function () {
    // 닉네임을 못 받아도 공개용 아이디는 보여 준다.
  });
}

function 평가사람아이디(목록) {
  const 아이디들 = [];
  (목록 || []).forEach(function (행) {
    [행 && 행.reviewer_id, 행 && 행.target_id].forEach(function (아이디) {
      if (아이디 && 아이디들.indexOf(아이디) === -1) {
        아이디들.push(아이디);
      }
    });
  });
  return 아이디들;
}

function 제출일글(값) {
  const 시각 = new Date(값);
  if (!값 || Number.isNaN(시각.getTime())) {
    return "";
  }
  const 달 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  return 시각.getFullYear() + "." + 달 + "." + 일;
}

function 목록으로(값) {
  if (Array.isArray(값)) {
    return 값;
  }
  return [];
}

function 증명조각(글) {
  const 칸 = document.createElement("span");
  칸.textContent = 글 || "";
  return 칸;
}

function 증명안내줄(글) {
  const 안내 = document.createElement("p");
  안내.className = "proof-text";
  안내.textContent = 글;
  return 안내;
}

function 평가메시지(글) {
  const 안내 = document.getElementById("review-message");
  if (!안내) {
    return;
  }
  안내.textContent = 글;
  안내.hidden = !글;
}

function 관리자값확인(값) {
  if (값 !== "NOT_ADMIN") {
    return true;
  }
  if (typeof adminLogout === "function") {
    adminLogout();
  }
  try {
    sessionStorage.removeItem("행정사_로그인학생");
  } catch (오류) {
    // 로그인 기록을 못 지워도 안내 문구는 남긴다.
  }
  sessionStorage.setItem("행정사_관리자안내", "관리자 확인에 실패했어요. 다시 로그인해 주세요.");
  window.location.replace("index.html");
  return false;
}
