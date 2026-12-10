// 학생이 다른 학생을 신고하는 창.
// 누구를 신고했는지는 상대 학생 화면에 알리지 않는다.

document.addEventListener("DOMContentLoaded", function () {
  if (!document.body || document.getElementById("report-modal")) {
    return;
  }
  신고창만들기();
});

function 신고창만들기() {
  const 배경 = document.createElement("div");
  배경.id = "report-modal";
  배경.className = "report-modal";
  배경.hidden = true;
  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      신고창닫기();
    }
  });

  const 카드 = document.createElement("div");
  카드.className = "report-card";
  카드.setAttribute("role", "dialog");
  카드.setAttribute("aria-modal", "true");
  카드.setAttribute("aria-labelledby", "report-title");

  const 제목 = document.createElement("h2");
  제목.id = "report-title";
  제목.textContent = "신고하기";

  const 대기 = document.createElement("p");
  대기.id = "report-pending";
  대기.className = "report-pending";
  대기.hidden = true;
  대기.textContent = "이미 신고했어요. 관리자가 확인 중이에요";

  const 폼 = document.createElement("form");
  폼.id = "report-form";
  폼.className = "report-form";
  폼.noValidate = true;

  const 사유칸 = document.createElement("div");
  사유칸.className = "field";
  사유칸.id = "report-reason-field";
  const 사유이름 = document.createElement("span");
  사유이름.id = "report-reason-label";
  사유이름.textContent = "사유";
  const 묶음 = document.createElement("div");
  묶음.className = "choice-row";
  묶음.setAttribute("role", "radiogroup");
  묶음.setAttribute("aria-labelledby", "report-reason-label");
  신고사유목록.forEach(function (사유) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "filter-chip";
    버튼.dataset.reason = 사유;
    버튼.textContent = 사유;
    버튼.setAttribute("aria-pressed", "false");
    버튼.addEventListener("click", function () {
      신고사유고르기(사유);
    });
    묶음.appendChild(버튼);
  });
  const 사유오류 = document.createElement("p");
  사유오류.className = "field-error";
  사유오류.hidden = true;
  사유칸.append(사유이름, 묶음, 사유오류);

  const 설명칸 = document.createElement("div");
  설명칸.className = "field";
  const 설명이름 = document.createElement("label");
  설명이름.htmlFor = "report-detail";
  설명이름.textContent = "설명";
  const 설명 = document.createElement("textarea");
  설명.id = "report-detail";
  설명.maxLength = 500;
  설명.rows = 4;
  설명.placeholder = "선택이에요. 500자까지 적을 수 있어요";
  const 글자수 = document.createElement("p");
  글자수.className = "char-count";
  글자수.id = "report-count";
  글자수.textContent = "0/500";
  설명.addEventListener("input", function () {
    글자수.textContent = 설명.value.length + "/200";
  });
  설명칸.append(설명이름, 설명, 글자수);

  const 결과 = document.createElement("p");
  결과.id = "report-result";
  결과.className = "message";
  결과.hidden = true;

  const 동작 = document.createElement("div");
  동작.className = "admin-form-actions";
  const 취소 = document.createElement("button");
  취소.type = "button";
  취소.className = "ghost-button";
  취소.textContent = "취소";
  취소.addEventListener("click", 신고창닫기);
  const 보내기 = document.createElement("button");
  보내기.type = "submit";
  보내기.className = "primary-button";
  보내기.textContent = "신고하기";
  동작.append(취소, 보내기);

  폼.append(사유칸, 설명칸, 결과, 동작);
  폼.addEventListener("submit", function (이벤트) {
    이벤트.preventDefault();
    신고제출();
  });

  const 닫기만 = document.createElement("button");
  닫기만.id = "report-pending-close";
  닫기만.type = "button";
  닫기만.className = "ghost-button report-close";
  닫기만.hidden = true;
  닫기만.textContent = "닫기";
  닫기만.addEventListener("click", 신고창닫기);

  카드.append(제목, 대기, 폼, 닫기만);
  배경.appendChild(카드);
  document.body.appendChild(배경);
}

let 신고대상 = "";
let 고른사유 = "";

function 신고창열기(공개아이디) {
  const 나 = 로그인한학생가져오기();
  const 내아이디 = 학번의공개아이디(나 && 나.학번);
  if (!공개아이디 || !내아이디 || 공개아이디 === 내아이디) {
    return;
  }
  if (!document.getElementById("report-modal")) {
    신고창만들기();
  }
  신고대상 = 공개아이디;
  고른사유 = "";
  document.getElementById("report-pending").hidden = true;
  document.getElementById("report-form").hidden = false;
  document.getElementById("report-pending-close").hidden = true;
  document.getElementById("report-detail").value = "";
  document.getElementById("report-count").textContent = "0/500";
  신고사유고르기("");
  const 오류 = document.querySelector("#report-reason-field .field-error");
  오류.hidden = true;
  오류.textContent = "";
  const 결과 = document.getElementById("report-result");
  if (결과) {
    결과.hidden = true;
    결과.textContent = "";
  }
  document.getElementById("report-modal").hidden = false;
}

function 신고창닫기() {
  const 창 = document.getElementById("report-modal");
  if (창) {
    창.hidden = true;
  }
  신고대상 = "";
  고른사유 = "";
}

function 신고사유고르기(사유) {
  고른사유 = 사유 || "";
  document.querySelectorAll("#report-form [data-reason]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", 버튼.dataset.reason === 고른사유 ? "true" : "false");
  });
}

function 신고제출() {
  const 나 = 로그인한학생가져오기();
  const 내아이디 = 학번의공개아이디(나 && 나.학번);
  const 오류 = document.querySelector("#report-reason-field .field-error");
  if (!고른사유) {
    오류.hidden = false;
    오류.textContent = "사유를 선택해 주세요.";
    return;
  }
  오류.hidden = true;
  오류.textContent = "";
  const 결과 = document.getElementById("report-result");
  if (!내아이디 || !신고대상) {
    if (결과) {
      결과.textContent = 신고실패문구;
      결과.hidden = false;
    }
    return;
  }
  const 설명 = document.getElementById("report-detail").value.trim().slice(0, 500);
  const 버튼 = document.querySelector("#report-form button[type='submit']");
  if (버튼) {
    버튼.disabled = true;
  }
  if (결과) {
    결과.hidden = true;
  }
  신고넣기(내아이디, 신고대상, 고른사유, 설명).then(function () {
    신고창닫기();
    신고알림("신고가 접수됐어요. 관리자가 확인할게요.");
  }).catch(function () {
    if (결과) {
      결과.textContent = 신고실패문구;
      결과.hidden = false;
    }
  }).then(function () {
    if (버튼) {
      버튼.disabled = false;
    }
  });
}

function 학번의공개아이디(학번) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 사람 = 명단.find(function (학생) {
    return 학생.학번 === 학번;
  });
  return 사람 ? 사람.공개아이디 : "";
}

function 신고알림(문구) {
  if (typeof 알림 === "function") {
    알림(문구);
  }
}
