// 관리자 화면.
// 공모전을 추가·삭제하고, 신고 처리는 admin-report.js가 맡는다.
// 학생의 학번과 생년월일은 화면에 넣지 않는다.

let 고른구분 = "";
let 고른키워드 = [];
let 포스터주소 = "";
let 줄이는중 = false;
let 저장예약 = false;
let 작업번호 = 0;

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
  document.getElementById("admin-page").hidden = false;
});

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
    const 버튼 = 이벤트.target.closest(".admin-delete");
    if (!버튼) {
      return;
    }
    공모전삭제(버튼.dataset.id);
  });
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
  if (이름 === "contests") {
    목록열기();
  }
  if (이름 === "reports" && typeof 신고관리새로고침 === "function") {
    신고관리새로고침();
  }
}

function 추가열기() {
  폼비우기();
  document.getElementById("contest-list-view").hidden = true;
  document.getElementById("contest-form-view").hidden = false;
  document.getElementById("contest-name").focus();
}

function 목록열기() {
  document.getElementById("contest-form-view").hidden = true;
  document.getElementById("contest-list-view").hidden = false;
  목록그리기();
}

// 기본 공모전 뒤에 관리자가 넣은 공모전을 표로 쌓는다.
function 목록그리기() {
  const 몸 = document.getElementById("contest-admin-rows");
  몸.textContent = "";
  const 지금 = new Date();
  const 기본 = (typeof 공모전목록 === "undefined" ? [] : 공모전목록).map(function (공모전) {
    return { 공모전: 공모전, 방식: "기본" };
  });
  const 추가 = 추가공모전가져오기().map(function (공모전) {
    return { 공모전: 공모전, 방식: "관리자" };
  });

  기본.concat(추가).forEach(function (항목) {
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

    행.appendChild(칸(항목.방식 === "관리자" ? "관리자 추가" : "기본"));

    const 삭제칸 = document.createElement("td");
    if (항목.방식 === "관리자") {
      const 버튼 = document.createElement("button");
      버튼.type = "button";
      버튼.className = "ghost-button admin-delete";
      버튼.dataset.id = 공모전.id;
      버튼.textContent = "삭제";
      삭제칸.appendChild(버튼);
    }
    행.appendChild(삭제칸);
    몸.appendChild(행);
  });
}

function 칸(글자) {
  const 셀 = document.createElement("td");
  셀.textContent = 글자;
  return 셀;
}

function 공모전삭제(아이디) {
  if (!아이디) {
    return;
  }
  if (!window.confirm("이 공모전을 삭제할까요?")) {
    return;
  }
  const 다음 = 추가공모전가져오기().filter(function (공모전) {
    return 공모전.id !== 아이디;
  });
  추가공모전저장하기(다음);
  목록그리기();
}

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
}

function 폼비우기() {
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
  이미지줄이기(파일, function (주소) {
    if (번호 !== 작업번호) {
      return;
    }
    줄이는중 = false;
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

// 가로가 800px을 넘으면 비율을 유지한 채 줄이고, JPEG로 저장 공간을 아낀다.
function 이미지줄이기(파일, 완료) {
  const 읽기 = new FileReader();
  읽기.onerror = function () {
    완료("");
  };
  읽기.onload = function () {
    const 그림 = new Image();
    그림.onload = function () {
      const 최대가로 = 800;
      const 비율 = 그림.width > 최대가로 ? 최대가로 / 그림.width : 1;
      const 가로 = Math.max(1, Math.round(그림.width * 비율));
      const 세로 = Math.max(1, Math.round(그림.height * 비율));
      try {
        const 캔버스 = document.createElement("canvas");
        캔버스.width = 가로;
        캔버스.height = 세로;
        캔버스.getContext("2d").drawImage(그림, 0, 0, 가로, 세로);
        let 품질 = 0.82;
        let 결과 = 캔버스.toDataURL("image/jpeg", 품질);
        // 너무 크면 화질을 한 단계씩 낮춰 브라우저 저장 공간에 맞춘다.
        while (결과.length > 500000 && 품질 > 0.5) {
          품질 = Math.round((품질 - 0.1) * 100) / 100;
          결과 = 캔버스.toDataURL("image/jpeg", 품질);
        }
        완료(결과);
      } catch (오류) {
        완료("");
      }
    };
    그림.onerror = function () {
      완료("");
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
  const 시작값 = document.getElementById("contest-start").value;
  const 마감값 = document.getElementById("contest-end").value;
  if (!이름) {
    문제("field-name", "공모전 이름을 입력해 주세요.");
  }
  if (!시작값) {
    문제("field-start", "접수 시작 일시를 입력해 주세요.");
  }
  if (!마감값) {
    문제("field-end", "접수 마감 일시를 입력해 주세요.");
  }
  if (시작값 && 마감값 && new Date(마감값) < new Date(시작값)) {
    문제("field-end", "마감 일시는 시작 일시보다 빠를 수 없어요.");
  }
  if (!고른구분) {
    문제("field-scope", "교내 또는 교외를 선택해 주세요.");
  }

  if (문제칸) {
    const 입력 = 문제칸.querySelector("input, textarea, button");
    if (입력) {
      입력.focus();
    }
    return;
  }

  const 같은이름 = 보이는공모전목록().some(function (공모전) {
    return (공모전.이름 || "").trim() === 이름;
  });
  if (같은이름 && !window.confirm("같은 이름의 공모전이 이미 있어요. 그래도 추가할까요?")) {
    return;
  }
  공모전저장(이름, 시작값, 마감값);
}

function 공모전저장(이름, 시작값, 마감값) {
  const 시작 = new Date(시작값);
  const 마감 = new Date(마감값);
  const 직접키워드 = document.getElementById("keyword-input").value.trim();
  const 키워드 = 고른키워드.slice();
  if (직접키워드 && 키워드.indexOf(직접키워드) === -1) {
    키워드.push(직접키워드);
  }
  const 시상내역 = 줄목록(값("contest-prize"));
  const 공모전 = {
    id: "added-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    등록방식: "관리자",
    이미지: 포스터주소,
    이름: 이름,
    기간문구: 시각문구(시작) + " ~ " + 시각문구(마감),
    시작: 일시저장값(시작값),
    마감: 일시저장값(마감값),
    인원: 값("contest-people"),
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

  const 목록 = 추가공모전가져오기();
  목록.push(공모전);
  try {
    추가공모전저장하기(목록);
  } catch (오류) {
    const 칸아이디 = 포스터주소 ? "field-poster" : "field-name";
    칸오류(document.getElementById(칸아이디), "브라우저 저장 공간이 부족해요. 포스터를 빼거나 더 작은 이미지를 선택해 주세요.");
    return;
  }
  목록열기();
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
