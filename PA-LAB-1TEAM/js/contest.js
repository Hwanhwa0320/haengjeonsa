// 공모전 한 개의 상세 화면.
// 주소의 id로 목록에서 공고를 찾고, 없으면 안내만 보여 준다.

document.addEventListener("DOMContentLoaded", function () {
  if (!학생화면지키기()) {
    return;
  }

  const 화면 = document.getElementById("contest-page");
  const 영역 = document.getElementById("contest-detail");
  const 아이디 = new URLSearchParams(window.location.search).get("id");

  getContest(아이디).then(function (공모전) {
    if (!공모전) {
      영역.appendChild(없는공고());
    } else {
      document.title = 공모전.이름 + " | 행정사";
      영역.appendChild(상세그리기(공모전));
    }
    화면.hidden = false;
  }).catch(function () {
    영역.appendChild(공모전연결실패());
    화면.hidden = false;
  });
});

function 공모전연결실패() {
  const 상자 = document.createElement("section");
  상자.className = "detail-empty";
  const 안내 = document.createElement("p");
  안내.textContent = typeof 공모전연결문구 === "string"
    ? 공모전연결문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  상자.appendChild(안내);
  return 상자;
}

function 없는공고() {
  const 상자 = document.createElement("section");
  상자.className = "detail-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "찾을 수 없는 공모전이에요.";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}

function 상세그리기(공모전) {
  const 배치 = document.createElement("div");
  배치.className = "detail-layout";
  배치.append(포스터(공모전), 본문(공모전));
  return 배치;
}

function 포스터(공모전) {
  const 칸 = document.createElement("div");
  칸.className = "detail-poster";
  if (!공모전.이미지) {
    칸.appendChild(이미지준비중칸());
    return 칸;
  }
  const 그림 = document.createElement("img");
  그림.className = "detail-poster-image";
  그림.alt = 공모전.이름 + " 포스터";
  그림.addEventListener("error", function () {
    그림.replaceWith(이미지준비중칸());
  });
  그림.src = 공모전.이미지;
  칸.appendChild(그림);
  return 칸;
}

function 본문(공모전) {
  const 지금 = new Date();
  const 상태 = 접수상태(공모전, 지금);
  const 오른쪽 = document.createElement("div");
  오른쪽.className = "detail-main";

  const 머리 = document.createElement("div");
  머리.className = "detail-heading";

  const 글 = document.createElement("div");
  글.className = "detail-title-block";
  글.append(상태줄(공모전, 상태, 지금));

  const 이름 = document.createElement("h1");
  이름.className = "detail-name";
  이름.textContent = 공모전.이름;

  글.appendChild(이름);
  if ((공모전.한줄소개 || "").trim()) {
    const 소개한줄 = document.createElement("p");
    소개한줄.className = "detail-lead";
    소개한줄.textContent = 공모전.한줄소개;
    글.appendChild(소개한줄);
  }

  // 오른쪽 위. 담기 버튼은 cart.js가 이 자리에 붙인다.
  const 자리 = document.createElement("div");
  자리.className = "cart-slot";
  if (typeof 장바구니버튼연결 === "function") {
    장바구니버튼연결(자리, 공모전);
  }

  머리.append(글, 자리);
  오른쪽.append(머리, 핵심표(공모전));
  // 선택 항목을 비워 둔 공모전은 빈 카드를 만들지 않는다.
  if ((공모전.소개 || "").trim()) {
    오른쪽.appendChild(소개카드(공모전));
  }
  if ((공모전.진행일정 || []).length) {
    오른쪽.appendChild(일정카드(공모전));
  }
  if ((공모전.제출물 || []).length) {
    오른쪽.appendChild(목록카드("제출물", 공모전.제출물));
  }
  if ((공모전.시상내역 || []).length) {
    오른쪽.appendChild(목록카드("시상 내역", 공모전.시상내역));
  }
  if ((공모전.심사기준 || []).length) {
    오른쪽.appendChild(목록카드("심사 기준", 공모전.심사기준));
  }
  if ((공모전.문의처 || "").trim()) {
    오른쪽.appendChild(문의카드(공모전));
  }
  오른쪽.append(안내박스(), 예시안내());
  return 오른쪽;
}

// 홈 카드와 같은 배지, 접수 중일 때만 D-day.
function 상태줄(공모전, 상태, 지금) {
  const 줄 = document.createElement("div");
  줄.className = "contest-status-row";
  const 배지 = document.createElement("p");
  배지.className = "contest-status " + 상태클래스(상태);
  배지.textContent = 상태;
  줄.appendChild(배지);
  if (상태 === "접수 중") {
    const 남은날 = document.createElement("p");
    남은날.className = "contest-dday";
    남은날.textContent = 디데이(new Date(공모전.마감), 지금);
    줄.appendChild(남은날);
  }
  return 줄;
}

function 핵심표(공모전) {
  const 표 = document.createElement("dl");
  표.className = "info-table";
  [
    ["주최·주관", 주최주관글(공모전)],
    ["참여 대상", 공모전.참여대상],
    ["참가 형태", 공모전.참가형태],
    ["팀 인원", typeof 팀크기글 === "function" ? 팀크기글(공모전, false) : ""],
    ["구분", 공모전.구분],
    ["키워드", (공모전.키워드 || []).join(", ")],
    ["접수 기간", 공모전.기간문구],
    ["시상", 공모전.시상요약]
  ].forEach(function (쌍) {
    if (!쌍[1] || !String(쌍[1]).trim()) {
      return;
    }
    const 행 = document.createElement("div");
    행.className = "info-row";
    const 이름 = document.createElement("dt");
    이름.textContent = 쌍[0];
    const 값 = document.createElement("dd");
    값.textContent = 쌍[1] || "";
    행.append(이름, 값);
    표.appendChild(행);
  });
  return 표;
}

function 주최주관글(공모전) {
  return [공모전.주최, 공모전.주관].filter(function (글) {
    return 글 && String(글).trim();
  }).join(" / ");
}

function 소개카드(공모전) {
  const 카드 = 섹션카드("공모전 소개");
  const 글 = document.createElement("p");
  글.className = "detail-copy";
  글.textContent = 공모전.소개 || "";
  카드.appendChild(글);
  return 카드;
}

function 일정카드(공모전) {
  const 카드 = 섹션카드("진행 일정");
  const 목록 = document.createElement("ol");
  목록.className = "schedule-list";
  (공모전.진행일정 || []).forEach(function (일정) {
    const 항목 = document.createElement("li");
    const 단계 = document.createElement("span");
    단계.className = "schedule-step";
    단계.textContent = 일정.단계;
    const 때 = document.createElement("span");
    때.className = "schedule-when";
    때.textContent = 일정.일정;
    항목.append(단계, 때);
    목록.appendChild(항목);
  });
  카드.appendChild(목록);
  return 카드;
}

function 목록카드(제목, 항목들) {
  const 카드 = 섹션카드(제목);
  const 목록 = document.createElement("ul");
  목록.className = "detail-list";
  (항목들 || []).forEach(function (글자) {
    const 항목 = document.createElement("li");
    항목.textContent = 글자;
    목록.appendChild(항목);
  });
  카드.appendChild(목록);
  return 카드;
}

function 문의카드(공모전) {
  const 카드 = 섹션카드("문의처");
  const 글 = document.createElement("p");
  글.className = "detail-copy";
  글.textContent = 공모전.문의처 || "";
  카드.appendChild(글);
  return 카드;
}

function 섹션카드(제목) {
  const 카드 = document.createElement("section");
  카드.className = "detail-section";
  const 머리 = document.createElement("h2");
  머리.textContent = 제목;
  카드.appendChild(머리);
  return 카드;
}

function 안내박스() {
  const 박스 = document.createElement("p");
  박스.className = "detail-note";
  박스.textContent = "행정사에서 팀을 꾸려도 공모전 신청이 끝난 건 아니에요. 공식 신청은 주최 측 안내에 따라 따로 해 주세요.";
  return 박스;
}

function 예시안내() {
  const 글 = document.createElement("p");
  글.className = "detail-disclaimer";
  글.textContent = "※ 시연용으로 만든 예시 정보예요";
  return 글;
}
