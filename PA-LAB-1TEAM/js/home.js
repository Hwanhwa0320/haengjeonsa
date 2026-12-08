// 메인 화면 채우기
// 로그인 확인과 로그아웃은 login.js가 한다.
// 이 파일은 로그인한 학생의 닉네임·학년과 공모전 카드만 그린다.

// 오늘 시각과 접수 시작·마감을 비교해 카드에 붙일 말을 고른다.
function 접수상태(공모전, 지금) {
  const 시작 = new Date(공모전.시작);
  const 마감 = new Date(공모전.마감);

  if (지금 < 시작) {
    return "접수 예정";
  }
  if (지금 > 마감) {
    return "마감";
  }
  return "접수 중";
}

function 메인화면채우기(학생) {
  document.getElementById("nickname").textContent = 학생.닉네임;
  document.getElementById("grade").textContent = "행정학과 · " + 학생.학년 + "학년";
  공모전카드그리기();
  프로그램검색준비();
  수정화면연결();
}

// 프로그램명에 검색어가 들어간 카드만 남긴다. 앞뒤 공백은 빼고 비교한다.
function 프로그램검색준비() {
  const 입력칸 = document.getElementById("program-search");
  입력칸.addEventListener("input", function () {
    프로그램검색적용(입력칸.value);
  });
}

function 프로그램검색적용(입력값) {
  const 검색어 = 입력값.trim();
  const 카드목록 = document.querySelectorAll(".contest-card");
  let 보이는수 = 0;

  카드목록.forEach(function (카드) {
    const 프로그램명 = 카드.querySelector(".contest-name").textContent;
    const 포함됨 = 검색어 === "" || 프로그램명.includes(검색어);
    카드.hidden = !포함됨;
    if (포함됨) {
      보이는수 += 1;
    }
  });

  document.getElementById("empty-message").hidden = 보이는수 !== 0;
}

// 접수 중은 마감이 가까운 순, 그다음 접수 예정, 마지막에 마감.
function 공모전정렬(목록, 지금) {
  const 순위 = { "접수 중": 0, "접수 예정": 1, "마감": 2 };

  return 목록.slice().sort(function (가, 나) {
    const 상태가 = 접수상태(가, 지금);
    const 상태나 = 접수상태(나, 지금);
    if (순위[상태가] !== 순위[상태나]) {
      return 순위[상태가] - 순위[상태나];
    }
    // 접수 중은 마감이 가까운 것부터. 마감된 공고는 최근에 끝난 것부터.
    if (상태가 === "접수 중") {
      return new Date(가.마감) - new Date(나.마감);
    }
    if (상태가 === "마감") {
      return new Date(나.마감) - new Date(가.마감);
    }
    return new Date(가.시작) - new Date(나.시작);
  });
}

// 정렬된 순서로 카드를 만든다. 카드를 누르면 상세 화면으로 이동한다.
function 공모전카드그리기() {
  const 격자 = document.getElementById("contest-grid");
  const 목록 = typeof 공모전목록 === "undefined" ? [] : 공모전목록;
  const 지금 = new Date();

  공모전정렬(목록, 지금).forEach(function (공모전) {
    격자.appendChild(공모전카드만들기(공모전, 지금));
  });
}

function 공모전카드만들기(공모전, 지금) {
  const 상태 = 접수상태(공모전, 지금);
  const 카드 = document.createElement("a");
  카드.className = "contest-card " + 상태클래스(상태);
  카드.href = "contest.html?id=" + (공모전.id || "");

  카드.appendChild(공모전이미지(공모전));

  const 본문 = document.createElement("div");
  본문.className = "contest-body";

  const 상태줄 = document.createElement("div");
  상태줄.className = "contest-status-row";
  const 상태글 = document.createElement("p");
  상태글.className = "contest-status " + 상태클래스(상태);
  상태글.textContent = 상태;
  상태줄.appendChild(상태글);

  // 접수 중인 공고만, 마감일까지 남은 날을 옆에 붙인다.
  if (상태 === "접수 중") {
    const 남은날 = document.createElement("p");
    남은날.className = "contest-dday";
    남은날.textContent = 디데이(new Date(공모전.마감), 지금);
    상태줄.appendChild(남은날);
  }

  const 이름 = document.createElement("h3");
  이름.className = "contest-name";
  이름.textContent = 공모전.이름;

  const 기간 = document.createElement("p");
  기간.className = "contest-period";
  기간.textContent = 기간한줄(공모전, 상태, 지금);

  const 인원 = document.createElement("p");
  인원.className = "contest-people";
  인원.textContent = 인원글(공모전.인원);

  본문.append(상태줄, 이름, 기간, 인원);
  카드.appendChild(본문);
  return 카드;
}

// 마감 당일은 D-day, 그 전날은 D-1처럼 날짜만 센다.
function 디데이(마감, 지금) {
  const 오늘 = new Date(지금.getFullYear(), 지금.getMonth(), 지금.getDate());
  const 마감일 = new Date(마감.getFullYear(), 마감.getMonth(), 마감.getDate());
  const 차이 = Math.round((마감일.getTime() - 오늘.getTime()) / 86400000);
  if (차이 <= 0) {
    return "D-day";
  }
  return "D-" + 차이;
}

// 보여줄 날짜가 올해가 아니면 연도를 앞에 붙인다.
function 기간한줄(공모전, 상태, 지금) {
  const 올해 = 지금.getFullYear();
  if (상태 === "접수 예정") {
    return 날짜글(new Date(공모전.시작), 올해) + " 접수 시작";
  }
  if (상태 === "마감") {
    return 날짜글(new Date(공모전.마감), 올해) + " 마감됨";
  }
  return "~ " + 날짜글(new Date(공모전.마감), 올해) + " 마감";
}

function 날짜글(시각, 올해) {
  const 요일 = ["일", "월", "화", "수", "목", "금", "토"][시각.getDay()];
  const 월 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  const 시 = String(시각.getHours()).padStart(2, "0");
  const 분 = String(시각.getMinutes()).padStart(2, "0");
  const 연도 = 시각.getFullYear() === 올해 ? "" : 시각.getFullYear() + ".";
  return 연도 + 월 + "." + 일 + "(" + 요일 + ") " + 시 + ":" + 분;
}

// 인원 제한이 없는 공고는 짧은 한 줄로만 보여 준다.
function 인원글(원문) {
  if (!원문 || 원문.indexOf("무제한") !== -1 || 원문.indexOf("제한없음") !== -1) {
    return "인원 제한 없음";
  }
  return 원문;
}

function 상태클래스(상태) {
  if (상태 === "접수 예정") {
    return "is-soon";
  }
  if (상태 === "마감") {
    return "is-closed";
  }
  return "is-open";
}

// 포스터 전체는 앞에 두고, 남는 칸은 같은 그림을 흐리게 깔아 채운다.
// 그림이 없으면 회색 안내 칸으로 바꾼다.
function 공모전이미지(공모전) {
  const 틀 = document.createElement("div");
  틀.className = "contest-visual";

  const 흐림 = document.createElement("img");
  흐림.className = "contest-blur";
  흐림.alt = "";
  흐림.setAttribute("aria-hidden", "true");

  const 그림 = document.createElement("img");
  그림.className = "contest-image";
  그림.alt = "";
  그림.addEventListener("error", function () {
    const 안내 = document.createElement("div");
    안내.className = "contest-image-fallback";
    안내.textContent = "이미지 준비 중";
    틀.replaceWith(안내);
  });
  흐림.addEventListener("error", function () {
    흐림.remove();
  });

  흐림.src = 공모전.이미지;
  그림.src = 공모전.이미지;
  틀.append(흐림, 그림);
  return 틀;
}

// 연필 버튼을 누르면 내 정보 수정 화면으로 이동한다.
function 수정화면연결() {
  document.getElementById("edit-profile").addEventListener("click", function () {
    window.location.href = "profile-edit.html";
  });
}
