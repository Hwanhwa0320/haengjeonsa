// 프로필에서 차단하고, 내가 차단한 학생 목록을 관리한다.
// 채팅, 매칭, 찜은 이 단계에서 거르지 않는다.
// 학번과 실명은 화면에 넣지 않는다.

let 차단모드 = "";
let 차단상대 = "";
let 차단닉네임 = "";
let 차단처리중 = false;
let 차단끝났음 = false;

function 차단하기버튼(공개아이디, 닉네임) {
  const 있던버튼 = document.getElementById("block-user-button");
  if (있던버튼) {
    return 있던버튼;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.id = "block-user-button";
  버튼.className = "block-text";
  버튼.textContent = "차단하기";
  버튼.addEventListener("click", function () {
    차단확인열기(공개아이디, 닉네임);
  });
  return 버튼;
}

function 차단관리버튼() {
  const 있던버튼 = document.getElementById("block-manage-button");
  if (있던버튼) {
    return 있던버튼;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.id = "block-manage-button";
  버튼.className = "block-manage";
  const 글 = document.createElement("span");
  글.textContent = "차단한 사용자 관리";
  버튼.append(글, 오른쪽화살표());
  버튼.addEventListener("click", 차단목록열기);
  return 버튼;
}

function 사람아이콘() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  const 얼굴 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  얼굴.setAttribute("cx", "12");
  얼굴.setAttribute("cy", "8");
  얼굴.setAttribute("r", "3.5");
  const 몸 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  몸.setAttribute("d", "M6 19.5c.6-3 2.8-4.8 6-4.8s5.4 1.8 6 4.8H6z");
  그림.append(얼굴, 몸);
  return 그림;
}

function 오른쪽화살표() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  그림.classList.add("block-arrow");
  const 선 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  선.setAttribute("d", "M9 6l6 6-6 6");
  선.setAttribute("fill", "none");
  선.setAttribute("stroke", "currentColor");
  선.setAttribute("stroke-width", "1.8");
  선.setAttribute("stroke-linecap", "round");
  선.setAttribute("stroke-linejoin", "round");
  그림.appendChild(선);
  return 그림;
}

function 칸비우기(노드) {
  while (노드 && 노드.firstChild) {
    노드.removeChild(노드.firstChild);
  }
}

function 안내문장(부모, 글) {
  const 문단 = document.createElement("p");
  문단.textContent = 글;
  부모.appendChild(문단);
  return 문단;
}

function 차단확인준비() {
  let 배경 = document.getElementById("block-ask");
  if (배경) {
    return 배경;
  }
  배경 = document.createElement("div");
  배경.id = "block-ask";
  배경.className = "block-ask";
  배경.hidden = true;
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      차단확인닫기();
    }
  });

  const 카드 = document.createElement("section");
  카드.className = "block-card";
  카드.setAttribute("role", "dialog");
  카드.setAttribute("aria-modal", "true");
  카드.setAttribute("aria-labelledby", "block-ask-title");

  const 제목 = document.createElement("h2");
  제목.id = "block-ask-title";
  제목.tabIndex = -1;

  const 본문 = document.createElement("div");
  본문.id = "block-ask-body";
  본문.className = "block-ask-body";

  const 결과 = document.createElement("p");
  결과.id = "block-ask-message";
  결과.className = "block-ask-message";
  결과.hidden = true;

  const 동작 = document.createElement("div");
  동작.id = "block-ask-actions";
  동작.className = "block-ask-actions";
  const 취소 = document.createElement("button");
  취소.type = "button";
  취소.className = "ghost-button";
  취소.textContent = "취소";
  취소.addEventListener("click", 차단확인닫기);
  const 확정 = document.createElement("button");
  확정.type = "button";
  확정.id = "block-ask-yes";
  확정.className = "block-danger";
  확정.addEventListener("click", 차단확정);
  동작.append(취소, 확정);

  카드.append(제목, 본문, 결과, 동작);
  배경.appendChild(카드);
  document.body.appendChild(배경);

  if (!배경.dataset.esc) {
    배경.dataset.esc = "1";
    document.addEventListener("keydown", function (이벤트) {
      if (이벤트.key !== "Escape") {
        return;
      }
      const 확인 = document.getElementById("block-ask");
      if (확인 && !확인.hidden) {
        이벤트.preventDefault();
        차단확인닫기();
        return;
      }
      const 목록 = document.getElementById("block-modal");
      if (목록 && !목록.hidden) {
        이벤트.preventDefault();
        차단목록닫기();
      }
    });
  }
  return 배경;
}

function 보이는닉네임(닉네임) {
  const 글 = String(닉네임 || "").trim();
  return 글 || "학생";
}

function 차단확인열기(공개아이디, 닉네임) {
  const 나 = 현재공개아이디();
  if (!공개아이디 || !나 || 공개아이디 === 나) {
    return;
  }
  차단모드 = "block";
  차단상대 = 공개아이디;
  차단닉네임 = 보이는닉네임(닉네임);
  차단처리중 = false;
  차단끝났음 = false;
  확인내용(
    "사용자를 차단하시겠어요?",
    [
      차단닉네임 + "님과 서로의 프로필을 확인하거나 대화를 시작할 수 없게 됩니다.",
      "기존에 확정된 팀과 상호평가는 유지됩니다.",
      "상대방에게 차단 알림은 전송되지 않습니다."
    ],
    "차단하기"
  );
}

function 해제확인열기(공개아이디, 닉네임) {
  차단모드 = "unblock";
  차단상대 = 공개아이디;
  차단닉네임 = 보이는닉네임(닉네임);
  차단처리중 = false;
  차단끝났음 = false;
  확인내용(
    "차단을 해제하시겠어요?",
    [차단닉네임 + "님에 대한 차단을 해제합니다."],
    "차단 해제"
  );
}

function 확인내용(제목글, 문장들, 버튼글) {
  const 배경 = 차단확인준비();
  document.getElementById("block-ask-title").textContent = 제목글;
  const 본문 = document.getElementById("block-ask-body");
  칸비우기(본문);
  문장들.forEach(function (문장) {
    안내문장(본문, 문장);
  });
  const 결과 = document.getElementById("block-ask-message");
  결과.hidden = true;
  결과.textContent = "";
  const 동작 = document.getElementById("block-ask-actions");
  동작.hidden = false;
  동작.querySelectorAll("button").forEach(function (버튼) {
    버튼.disabled = false;
  });
  document.getElementById("block-ask-yes").textContent = 버튼글;
  배경.hidden = false;
  document.getElementById("block-ask-title").focus();
}

function 차단확인닫기() {
  if (차단처리중) {
    return;
  }
  if (차단끝났음 && 차단모드 === "block") {
    프로필닫고이동();
    return;
  }
  const 배경 = document.getElementById("block-ask");
  if (배경) {
    배경.hidden = true;
  }
  차단모드 = "";
  차단상대 = "";
}

function 확인오류(글) {
  const 결과 = document.getElementById("block-ask-message");
  if (!결과) {
    return;
  }
  결과.textContent = 글;
  결과.hidden = false;
}

function 코드안내(코드, 해제) {
  if (코드 === "SELF") {
    return "자기 자신은 차단할 수 없어요.";
  }
  if (코드 === "BAD") {
    return "사용자 정보를 확인할 수 없어요.";
  }
  return 해제
    ? "차단을 해제하지 못했어요. 잠시 후 다시 시도해 주세요."
    : "차단하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

function 버튼잠그기(잠금) {
  const 동작 = document.getElementById("block-ask-actions");
  if (!동작) {
    return;
  }
  동작.querySelectorAll("button").forEach(function (버튼) {
    버튼.disabled = 잠금;
  });
}

function 차단확정() {
  if (차단처리중 || 차단끝났음 || !차단상대) {
    return;
  }
  const 나 = 현재공개아이디();
  const 함수 = 차단모드 === "unblock" ? unblockUser : blockUser;
  if (!나 || typeof 함수 !== "function") {
    확인오류(코드안내("", 차단모드 === "unblock"));
    return;
  }
  차단처리중 = true;
  버튼잠그기(true);
  const 결과 = document.getElementById("block-ask-message");
  if (결과) {
    결과.hidden = true;
    결과.textContent = "";
  }
  함수(나, 차단상대).then(function (코드) {
    차단처리중 = false;
    버튼잠그기(false);
    if (코드 !== "OK") {
      확인오류(코드안내(코드, 차단모드 === "unblock"));
      return;
    }
    if (차단모드 === "unblock") {
      const 배경 = document.getElementById("block-ask");
      if (배경) {
        배경.hidden = true;
      }
      차단모드 = "";
      차단행빼기(차단상대);
      목록안내("차단을 해제했어요.");
      목록다시받기(true);
      return;
    }
    차단끝났음 = true;
    차단성공보여주기();
  }).catch(function () {
    차단처리중 = false;
    버튼잠그기(false);
    확인오류(코드안내("", 차단모드 === "unblock"));
  });
}

function 차단성공보여주기() {
  const 제목 = document.getElementById("block-ask-title");
  const 본문 = document.getElementById("block-ask-body");
  const 동작 = document.getElementById("block-ask-actions");
  if (제목) {
    제목.textContent = "사용자를 차단했어요.";
  }
  if (본문) {
    칸비우기(본문);
  }
  const 결과 = document.getElementById("block-ask-message");
  if (결과) {
    결과.hidden = true;
    결과.textContent = "";
  }
  if (동작) {
    동작.hidden = true;
  }
  window.setTimeout(프로필닫고이동, 1200);
}

function 프로필닫고이동() {
  const 창 = document.getElementById("profile-dialog");
  if (창) {
    창.hidden = true;
  }
  if (document.getElementById("profile-page")) {
    window.location.replace("home.html");
  }
}

function 현재공개아이디() {
  if (typeof 로그인한학생가져오기 !== "function" || typeof 공개아이디확보 !== "function") {
    return "";
  }
  return 공개아이디확보(로그인한학생가져오기());
}

function 차단목록준비() {
  let 배경 = document.getElementById("block-modal");
  if (배경) {
    return 배경;
  }
  배경 = document.createElement("div");
  배경.id = "block-modal";
  배경.className = "block-modal";
  배경.hidden = true;
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      차단목록닫기();
    }
  });

  const 카드 = document.createElement("section");
  카드.className = "block-card";
  카드.setAttribute("role", "dialog");
  카드.setAttribute("aria-modal", "true");
  카드.setAttribute("aria-labelledby", "block-modal-title");

  const 머리 = document.createElement("div");
  머리.className = "block-head";
  const 제목 = document.createElement("h2");
  제목.id = "block-modal-title";
  제목.tabIndex = -1;
  제목.textContent = "차단한 사용자 관리";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "block-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 차단목록닫기);
  머리.append(제목, 닫기);

  const 상태 = document.createElement("p");
  상태.id = "block-list-status";
  상태.className = "block-list-status";
  상태.hidden = true;

  const 목록 = document.createElement("div");
  목록.id = "block-list";
  목록.className = "block-list";

  카드.append(머리, 상태, 목록);
  배경.appendChild(카드);
  document.body.appendChild(배경);
  return 배경;
}

function 목록안내(글) {
  const 상태 = document.getElementById("block-list-status");
  if (!상태) {
    return;
  }
  상태.textContent = 글 || "";
  상태.hidden = !글;
}

function 차단목록열기() {
  차단확인준비();
  const 배경 = 차단목록준비();
  배경.hidden = false;
  document.getElementById("block-modal-title").focus();
  목록다시받기(false);
}

function 차단목록닫기() {
  const 확인 = document.getElementById("block-ask");
  if (확인 && !확인.hidden) {
    return;
  }
  const 배경 = document.getElementById("block-modal");
  if (배경) {
    배경.hidden = true;
  }
}

function 차단행빼기(아이디) {
  const 목록 = document.getElementById("block-list");
  if (!목록 || !아이디) {
    return;
  }
  목록.querySelectorAll(".block-row").forEach(function (행) {
    if (행.dataset.user === 아이디) {
      행.remove();
    }
  });
  if (!목록.querySelector(".block-row")) {
    목록그리기([]);
  }
}

function 목록다시받기(성공유지) {
  const 목록 = document.getElementById("block-list");
  const 나 = 현재공개아이디();
  if (!목록 || !나 || typeof getMyBlocks !== "function") {
    목록안내("목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    return;
  }
  if (!성공유지) {
    목록안내("불러오는 중이에요");
    칸비우기(목록);
  }
  getMyBlocks(나).then(function (행들) {
    return 닉네임붙이기(행들);
  }).then(function (사람들) {
    if (성공유지) {
      const 상태 = document.getElementById("block-list-status");
      if (상태 && 상태.textContent !== "차단을 해제했어요.") {
        목록안내("");
      }
    } else {
      목록안내("");
    }
    목록그리기(사람들);
  }).catch(function () {
    if (성공유지 && 목록.childNodes.length) {
      목록안내("차단을 해제했어요. 목록을 다시 불러오지 못했어요.");
      return;
    }
    칸비우기(목록);
    목록안내("목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    const 다시 = document.createElement("button");
    다시.type = "button";
    다시.className = "ghost-button block-retry";
    다시.textContent = "다시 불러오기";
    다시.addEventListener("click", function () {
      목록다시받기(false);
    });
    목록.appendChild(다시);
  });
}

function 닉네임붙이기(행들) {
  const 아이디들 = (행들 || []).map(function (행) {
    return 행.target_id;
  });
  if (!아이디들.length) {
    return Promise.resolve([]);
  }
  if (typeof getProfiles !== "function") {
    return Promise.reject(new Error("목록을 불러오지 못했어요."));
  }
  return getProfiles(아이디들).then(function (맵) {
    return (행들 || []).map(function (행) {
      const 프로필 = 맵 && 맵[행.target_id];
      return {
        id: 행.target_id,
        닉네임: 보이는닉네임(프로필 && 프로필.닉네임)
      };
    });
  });
}

function 목록그리기(사람들) {
  const 목록 = document.getElementById("block-list");
  if (!목록) {
    return;
  }
  칸비우기(목록);
  if (!사람들 || !사람들.length) {
    const 없음 = document.createElement("p");
    없음.className = "block-empty";
    없음.textContent = "차단한 사용자가 없어요.";
    목록.appendChild(없음);
    return;
  }
  사람들.forEach(function (사람) {
    목록.appendChild(차단행(사람));
  });
}

function 차단행(사람) {
  const 행 = document.createElement("div");
  행.className = "block-row";
  행.dataset.user = 사람.id;
  const 아이콘 = document.createElement("div");
  아이콘.className = "block-avatar";
  아이콘.appendChild(사람아이콘());
  const 이름 = document.createElement("p");
  이름.className = "block-name";
  이름.textContent = 사람.닉네임;
  const 해제 = document.createElement("button");
  해제.type = "button";
  해제.className = "ghost-button block-release";
  해제.textContent = "차단 해제";
  해제.addEventListener("click", function () {
    해제확인열기(사람.id, 사람.닉네임);
  });
  행.append(아이콘, 이름, 해제);
  return 행;
}