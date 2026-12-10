// 관리자의 활동 증명 확인과 상호평가 기록.
// 활동 내용, 이름, 증빙, 평가 문장은 [내용 열기] 전에는 그리지 않는다.
// 점수와 온도는 보여 주지 않는다. 학번과 생년월일도 넣지 않는다.

let 증명목록 = [];
let 평가목록 = [];
let 공모전이름표 = {};
let 닉네임표 = {};
let 증명필터 = "확인 대기";
let 연증명 = "";
let 연평가 = "";
let 반려아이디 = "";
let 증명다음안내 = "";
let 증명번호 = 0;
let 평가번호 = 0;

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("panel-proofs")) {
    return;
  }
  if (typeof 로그인한관리자가져오기 !== "function" || !로그인한관리자가져오기()) {
    return;
  }
  증명화면준비();
  평가초기화준비();
});

function 증명화면준비() {
  document.querySelectorAll("[data-proof-filter]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      증명필터 = 버튼.dataset.proofFilter;
      증명필터표시();
      연증명 = "";
      증명목록그리기();
    });
  });
  const 목록 = document.getElementById("proof-list");
  if (목록) {
    목록.addEventListener("click", 증명클릭);
  }
  const 평가 = document.getElementById("review-list");
  if (평가) {
    평가.addEventListener("click", 평가클릭);
  }
  const 반려아니요 = document.getElementById("proof-reject-no");
  const 반려함 = document.getElementById("proof-reject-yes");
  if (반려아니요) {
    반려아니요.addEventListener("click", 반려창닫기);
  }
  if (반려함) {
    반려함.addEventListener("click", 반려확정);
  }
  증명필터표시();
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
      안내.textContent = "증명과 상호평가 기록을 지웠어요.";
      안내.hidden = false;
      증명목록 = [];
      평가목록 = [];
      연증명 = "";
      연평가 = "";
      if (!document.getElementById("panel-proofs").hidden) {
        증명목록그리기();
      }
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

function 증명필터표시() {
  document.querySelectorAll("[data-proof-filter]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", 버튼.dataset.proofFilter === 증명필터 ? "true" : "false");
  });
}

function 증명목록새로고침() {
  const 칸 = document.getElementById("proof-list");
  const 빈칸 = document.getElementById("proof-empty");
  const 안내 = document.getElementById("proof-message");
  if (!칸 || typeof 관리자함수 !== "function") {
    return;
  }
  const 번호 = ++증명번호;
  const 남길안내 = 증명다음안내;
  증명다음안내 = "";
  칸.textContent = "";
  if (빈칸) {
    빈칸.hidden = true;
  }
  if (안내 && !남길안내) {
    안내.hidden = true;
  }
  칸.appendChild(증명안내줄("불러오는 중이에요"));
  const 공모전일 = typeof getAllContests === "function"
    ? getAllContests()
    : Promise.resolve(typeof 공모전목록 === "undefined" ? [] : 공모전목록);
  Promise.all([관리자함수("admin_list_proofs", {}), 공모전일]).then(function (결과) {
    if (번호 !== 증명번호) {
      return;
    }
    if (!관리자값확인(결과[0])) {
      return;
    }
    공모전이름기억(결과[1]);
    증명목록 = 목록으로(결과[0]);
    return 닉네임채우기(증명사람아이디(증명목록)).then(function () {
      if (번호 !== 증명번호) {
        return;
      }
      증명목록그리기();
      if (남길안내) {
        증명메시지(남길안내);
      }
    });
  }).catch(function (오류) {
    if (번호 !== 증명번호) {
      return;
    }
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    칸.textContent = "";
    증명메시지("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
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

function 증명목록그리기() {
  const 칸 = document.getElementById("proof-list");
  const 빈칸 = document.getElementById("proof-empty");
  if (!칸) {
    return;
  }
  칸.textContent = "";
  const 보이는것 = 증명목록.filter(function (행) {
    if (증명필터 === "전체") {
      return true;
    }
    return 증명상태이름(행 && 행.status) === 증명필터;
  });
  if (빈칸) {
    빈칸.hidden = 보이는것.length !== 0;
  }
  보이는것.forEach(function (행) {
    칸.appendChild(증명카드(행));
  });
}

function 증명카드(행) {
  const 아이디 = 행 && 행.id ? String(행.id) : "";
  const 상태 = 증명상태이름(행 && 행.status);
  const 카드 = document.createElement("article");
  카드.className = "proof-card";
  카드.dataset.id = 아이디;

  const 요약 = document.createElement("p");
  요약.className = "proof-summary";
  요약.appendChild(증명조각(공모전이름(행.contest_id, 행.contest_title)));
  요약.appendChild(증명조각(사람줄(행.user_id)));
  요약.appendChild(증명조각(제출일글(행.created_at)));
  const 배지 = document.createElement("span");
  배지.className = "proof-badge " + 증명배지클래스(상태);
  배지.textContent = 상태;
  요약.appendChild(배지);

  const 버튼줄 = document.createElement("div");
  버튼줄.className = "proof-actions";
  const 열기 = document.createElement("button");
  열기.type = "button";
  열기.className = "ghost-button proof-open";
  열기.dataset.proofOpen = 아이디;
  열기.textContent = 연증명 === 아이디 ? "내용 닫기" : "내용 열기";
  버튼줄.appendChild(열기);
  if (상태 === "확인 대기") {
    const 승인 = document.createElement("button");
    승인.type = "button";
    승인.className = "primary-button proof-approve";
    승인.dataset.proofApprove = 아이디;
    승인.textContent = "승인";
    const 반려 = document.createElement("button");
    반려.type = "button";
    반려.className = "ghost-button proof-reject";
    반려.dataset.proofReject = 아이디;
    반려.textContent = "반려";
    버튼줄.append(승인, 반려);
  }

  const 본문 = document.createElement("div");
  본문.className = "proof-detail";
  본문.hidden = 연증명 !== 아이디;
  if (연증명 === 아이디) {
    증명본문채우기(본문, 행);
  }

  카드.append(요약, 버튼줄, 본문);
  return 카드;
}

function 증명클릭(이벤트) {
  const 열기 = 이벤트.target.closest("[data-proof-open]");
  if (열기) {
    연증명 = 연증명 === 열기.dataset.proofOpen ? "" : 열기.dataset.proofOpen;
    증명목록그리기();
    return;
  }
  const 승인 = 이벤트.target.closest("[data-proof-approve]");
  if (승인 && !승인.disabled) {
    증명처리(승인.dataset.proofApprove, "approved", 승인);
    return;
  }
  const 반려 = 이벤트.target.closest("[data-proof-reject]");
  if (반려) {
    반려아이디 = 반려.dataset.proofReject;
    const 창 = document.getElementById("proof-reject-ask");
    if (창) {
      창.hidden = false;
    }
  }
}

function 반려창닫기() {
  반려아이디 = "";
  const 창 = document.getElementById("proof-reject-ask");
  if (창) {
    창.hidden = true;
  }
}

function 반려확정() {
  const 아이디 = 반려아이디;
  const 버튼 = document.getElementById("proof-reject-yes");
  if (!아이디) {
    반려창닫기();
    return;
  }
  증명처리(아이디, "rejected", 버튼);
}

function 증명처리(아이디, 상태, 버튼) {
  if (!아이디 || typeof 관리자함수 !== "function") {
    증명메시지("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    return;
  }
  if (버튼) {
    버튼.disabled = true;
  }
  관리자함수("admin_review_proof", { p_id: 아이디, p_status: 상태 }).then(function (값) {
    if (!관리자값확인(값)) {
      return;
    }
    if (값 === "NOT_FOUND") {
      증명다음안내 = "이미 처리됐거나 찾을 수 없는 증명이에요.";
      증명목록새로고침();
      return;
    }
    if (값 !== "OK") {
      증명메시지("처리하지 못했어요. 다시 시도해 주세요.");
      return;
    }
    반려창닫기();
    연증명 = "";
    증명다음안내 = 상태 === "approved" ? "승인했어요." : "반려했어요.";
    증명목록새로고침();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    증명메시지("처리하지 못했어요. 다시 시도해 주세요.");
  }).then(function () {
    if (버튼 && document.body.contains(버튼)) {
      버튼.disabled = false;
    }
  });
}

function 증명본문채우기(칸, 행) {
  칸.textContent = "";
  칸.appendChild(증명항목("활동 내용", 행.activity));
  칸.appendChild(증명항목("이름", 행.real_name));
  칸.appendChild(증빙항목(행.evidence));
}

function 증명항목(제목, 값) {
  const 묶음 = document.createElement("div");
  const 라벨 = document.createElement("p");
  라벨.className = "proof-label";
  라벨.textContent = 제목;
  const 글 = document.createElement("p");
  글.className = "proof-text";
  const 내용 = String(값 || "").trim();
  글.textContent = 내용 || "없어요";
  묶음.append(라벨, 글);
  return 묶음;
}

function 증빙항목(값) {
  const 묶음 = document.createElement("div");
  const 라벨 = document.createElement("p");
  라벨.className = "proof-label";
  라벨.textContent = "증빙 자료";
  const 내용 = String(값 || "").trim();
  묶음.appendChild(라벨);
  if (/^https?:\/\//i.test(내용)) {
    const 링크 = document.createElement("a");
    링크.className = "proof-text";
    링크.href = 내용;
    링크.target = "_blank";
    링크.rel = "noopener noreferrer";
    링크.textContent = 내용;
    묶음.appendChild(링크);
    return 묶음;
  }
  const 글 = document.createElement("p");
  글.className = "proof-text";
  글.textContent = 내용 || "없어요";
  묶음.appendChild(글);
  return 묶음;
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

function 증명상태이름(상태) {
  const 값 = String(상태 || "").toLowerCase();
  if (값 === "approved" || 값 === "approve" || 상태 === "승인") {
    return "승인";
  }
  if (값 === "rejected" || 값 === "reject" || 상태 === "반려") {
    return "반려";
  }
  return "확인 대기";
}

function 증명배지클래스(상태) {
  if (상태 === "승인") {
    return "is-ok";
  }
  if (상태 === "반려") {
    return "is-no";
  }
  return "is-wait";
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

function 증명사람아이디(목록) {
  const 아이디들 = [];
  (목록 || []).forEach(function (행) {
    if (행 && 행.user_id && 아이디들.indexOf(행.user_id) === -1) {
      아이디들.push(행.user_id);
    }
  });
  return 아이디들;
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

function 증명메시지(글) {
  const 안내 = document.getElementById("proof-message");
  if (!안내) {
    return;
  }
  안내.textContent = 글;
  안내.hidden = !글;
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
