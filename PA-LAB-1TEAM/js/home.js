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

// 학생별로 "확인했어요"를 남긴다. 학번은 화면에 보이지 않는다.
const AI고지저장키 = "행정사_AI고지";

// 검색어, 상태, 교내·교외, 키워드, 마감 임박을 한꺼번에 기억한다.
const 필터상태 = {
  상태: "전체",
  구분: "전체",
  키워드: [],
  임박: false
};

function 메인화면채우기(학생) {
  const 이름 = document.getElementById("nickname");
  const 학년 = document.getElementById("grade");
  if (이름) 이름.textContent = 학생.닉네임;
  if (학년) 학년.textContent = "행정학과 · " + 학생.학년 + "학년";
  홈아바타그리기(학생.닉네임);
  내정보불러오기(학생);
  온도준비(학생);
  공모전영역준비();
  AI고지준비(학생);
  수정화면연결();
  프로필안내준비(학생);
}

// 같은 화면에서 안내 확인이 두 번 나가지 않게 한다.
let 프로필안내확인함 = false;

function 프로필안내준비(학생) {
  if (프로필안내확인함 || !document.getElementById("home")) {
    return;
  }
  if (!학생 || 학생.역할 === "관리자" || !프로필안내보여도되나()) {
    return;
  }
  const 공개아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!공개아이디 || typeof 프로필작성여부 !== "function" || typeof 프로필안내청구 !== "function") {
    프로필안내오류보이기();
    return;
  }
  프로필안내확인함 = true;
  프로필작성여부(공개아이디).then(function (작성함) {
    if (작성함 || !프로필안내같은학생(공개아이디) || !프로필안내보여도되나()) {
      return;
    }
    return 프로필안내청구(공개아이디).then(function (처음) {
      if (!처음 || !프로필안내같은학생(공개아이디) || !프로필안내보여도되나()) {
        return;
      }
      프로필안내열기();
    });
  }).catch(function () {
    프로필안내오류보이기();
  });
}

function 프로필안내보여도되나() {
  if (sessionStorage.getItem("privacyAgreed") !== "yes") {
    return false;
  }
  const 방침 = document.getElementById("privacy-modal");
  return !방침 || 방침.hidden;
}

function 프로필안내같은학생(공개아이디) {
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  if (!학생 || 학생.역할 === "관리자") {
    return false;
  }
  const 지금 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  return 지금 === 공개아이디;
}

function 프로필안내오류보이기() {
  const 자리 = document.querySelector('[data-panel="search"]') || document.querySelector(".profile-panel");
  if (!자리) {
    return;
  }
  let 안내 = document.getElementById("profile-intro-error");
  if (!안내) {
    안내 = document.createElement("p");
    안내.id = "profile-intro-error";
    안내.className = "profile-intro-error";
    안내.setAttribute("role", "status");
    const 헤더 = 자리.querySelector(".social-view-header");
    if (헤더) {
      헤더.insertAdjacentElement("afterend", 안내);
    } else {
      자리.insertBefore(안내, 자리.firstChild);
    }
  }
  안내.textContent = "프로필 안내 정보를 불러오지 못했어요.";
  안내.hidden = false;
}

function 프로필안내열기() {
  let 창 = document.getElementById("profile-intro");
  if (!창) {
    창 = 프로필안내만들기();
    document.body.appendChild(창);
  }
  창.hidden = false;
  document.body.classList.add("profile-intro-open");
  const 설정 = document.getElementById("profile-intro-setup");
  if (설정) {
    설정.focus();
  }
}

function 프로필안내닫기() {
  const 창 = document.getElementById("profile-intro");
  if (창) {
    창.hidden = true;
  }
  document.body.classList.remove("profile-intro-open");
}

function 프로필안내줄(글) {
  const 줄 = document.createElement("p");
  const 조각 = 글.split("\n");
  조각.forEach(function (문장, 번호) {
    if (번호 > 0) {
      줄.appendChild(document.createElement("br"));
    }
    줄.appendChild(document.createTextNode(문장));
  });
  return 줄;
}

function 프로필안내항목(아이콘, 글) {
  const 줄 = document.createElement("li");
  const 표시 = document.createElement("span");
  표시.className = "profile-intro-icon";
  표시.setAttribute("aria-hidden", "true");
  표시.textContent = 아이콘;
  const 이름 = document.createElement("span");
  이름.textContent = 글;
  줄.append(표시, 이름);
  return 줄;
}

function 프로필안내만들기() {
  const 배경 = document.createElement("div");
  배경.id = "profile-intro";
  배경.className = "profile-intro";
  배경.setAttribute("role", "dialog");
  배경.setAttribute("aria-modal", "true");
  배경.setAttribute("aria-labelledby", "profile-intro-title");

  const 카드 = document.createElement("section");
  카드.className = "profile-intro-card";

  const 손 = document.createElement("p");
  손.className = "profile-intro-wave";
  손.setAttribute("aria-hidden", "true");
  손.textContent = "👋";

  const 제목 = document.createElement("h2");
  제목.id = "profile-intro-title";
  제목.textContent = "행정사에 오신 것을 환영해요!";

  const 본문 = 프로필안내줄("나와 잘 맞는 팀원을 찾기 위해\n먼저 프로필을 설정해 볼까요?");
  본문.className = "profile-intro-lead";

  const 목록 = document.createElement("ul");
  목록.className = "profile-intro-points";
  목록.append(
    프로필안내항목("💡", "나의 강점과 관심 분야"),
    프로필안내항목("🕐", "함께 활동할 수 있는 시간대"),
    프로필안내항목("🤝", "평소 선호하는 협업 스타일")
  );

  const 설명 = 프로필안내줄("프로필을 작성하면 AI가 나에게 어울리는\n팀원을 추천해 드려요.");
  설명.className = "profile-intro-note";

  const 버튼줄 = document.createElement("div");
  버튼줄.className = "profile-intro-actions";

  const 설정 = document.createElement("button");
  설정.id = "profile-intro-setup";
  설정.type = "button";
  설정.className = "primary-button";
  설정.textContent = "프로필 설정하기";
  설정.addEventListener("click", 수정화면으로);

  const 나중 = document.createElement("button");
  나중.type = "button";
  나중.className = "profile-intro-later";
  나중.textContent = "나중에 하기";
  나중.addEventListener("click", 프로필안내닫기);

  버튼줄.append(설정, 나중);
  카드.append(손, 제목, 본문, 목록, 설명, 버튼줄);
  배경.appendChild(카드);

  배경.addEventListener("click", function (이벤트) {
    if (이벤트.target === 배경) {
      이벤트.preventDefault();
    }
  });
  document.addEventListener("keydown", function (이벤트) {
    const 창 = document.getElementById("profile-intro");
    if (!창 || 창.hidden || 이벤트.key !== "Escape") {
      return;
    }
    이벤트.preventDefault();
    프로필안내닫기();
  });

  return 배경;
}

function 홈아바타그리기(닉네임) {
  const 아바타 = document.querySelector(".profile-panel .home-avatar");
  if (아바타 && 닉네임) {
    아바타.textContent = 닉첫글(닉네임);
  }
}

function 공모전영역준비() {
  const 격자 = document.getElementById("contest-grid");
  if (!격자) {
    return;
  }
  const 대기 = document.createElement("p");
  대기.className = "empty-message";
  대기.setAttribute("role", "status");
  대기.textContent = "공모전을 불러오는 중이에요.";
  격자.replaceChildren(대기);
  격자.setAttribute("aria-busy", "true");
  if (typeof getAllContests !== "function") {
    공모전불러오기실패(격자);
    return;
  }
  getAllContests().then(function (목록) {
    공모전카드그리기(목록);
    필터준비(목록);
    격자.removeAttribute('aria-busy');
  }).catch(function () {
    공모전불러오기실패(격자);
  });
}

function 공모전불러오기실패(격자) {
  격자.removeAttribute('aria-busy');
  격자.textContent = "";
  const 안내 = document.createElement("p");
  안내.className = "empty-message";
  안내.textContent = typeof 공모전연결문구 === "string"
    ? 공모전연결문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  안내.setAttribute("role", "status");
  안내.appendChild(홈다시시도버튼(공모전영역준비));
  격자.appendChild(안내);
}

function 홈다시시도버튼(불러오기) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "ghost-button";
  버튼.textContent = "다시 시도";
  버튼.addEventListener("click", 불러오기);
  return 버튼;
}

// 다른 기기에서 고친 닉네임이 왼쪽 내 정보에 보이게 한다.
function 내정보불러오기(학생) {
  const 공개아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  const 이름 = document.getElementById("nickname");
  if (!공개아이디 || !이름 || typeof getProfile !== "function") {
    프로필오류보이기();
    return;
  }
  getProfile(공개아이디).then(function (프로필) {
    if (프로필 && 프로필.닉네임) {
      이름.textContent = 프로필.닉네임;
      홈아바타그리기(프로필.닉네임);
      if (typeof 상단닉네임표시 === "function") {
        상단닉네임표시(프로필.닉네임);
      }
    }
    const 안내 = document.getElementById("profile-load-error");
    if (안내) {
      안내.hidden = true;
    }
  }).catch(function () {
    프로필오류보이기();
  });
}

// 사진 오른쪽에 내 협업 온도를 넣는다. 점수는 적지 않는다.
function 온도준비(학생) {
  const 칸 = document.getElementById("temp-value");
  const 버튼 = document.getElementById("temp-button");
  if (!칸 || !버튼) {
    return;
  }
  버튼.addEventListener("click", 온도안내열기);
  const 공개아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!공개아이디 || typeof getTemperature !== "function") {
    온도실패(칸);
    return;
  }
  칸.classList.remove("is-error");
  칸.textContent = "…℃";
  getTemperature(공개아이디).then(function (값) {
    칸.classList.remove("is-error");
    칸.textContent = "🌡️ " + Number(값).toFixed(1) + "℃";
  }).catch(function () {
    온도실패(칸);
  });
}

function 온도실패(칸) {
  칸.classList.add("is-error");
  칸.textContent = "온도를 불러오지 못했어요";
}

function 온도안내열기() {
  let 창 = document.getElementById("temp-modal");
  if (!창) {
    창 = 온도안내만들기();
    document.body.appendChild(창);
  }
  창.hidden = false;
  const 확인 = document.getElementById("temp-ok");
  if (확인) {
    확인.focus();
  }
}

function 온도안내만들기() {
  const 배경 = document.createElement("div");
  배경.id = "temp-modal";
  배경.className = "temp-modal";
  배경.setAttribute("role", "dialog");
  배경.setAttribute("aria-modal", "true");
  배경.setAttribute("aria-labelledby", "temp-title");

  const 카드 = document.createElement("section");
  카드.className = "temp-card";

  const 제목 = document.createElement("h2");
  제목.id = "temp-title";
  제목.textContent = "협업 온도";

  const 글 = document.createElement("p");
  글.textContent = "협업 온도는 36.5℃에서 시작해요. 함께한 팀원에게 칭찬을 받으면 올라가요.";

  const 확인 = document.createElement("button");
  확인.id = "temp-ok";
  확인.type = "button";
  확인.className = "primary-button";
  확인.textContent = "확인";
  확인.addEventListener("click", function () {
    배경.hidden = true;
  });

  카드.append(제목, 글, 확인);
  배경.appendChild(카드);
  return 배경;
}

function 프로필오류보이기() {
  const 칸 = document.querySelector(".profile-panel");
  if (!칸) {
    return;
  }
  let 안내 = document.getElementById("profile-load-error");
  if (!안내) {
    안내 = document.createElement("p");
    안내.id = "profile-load-error";
    안내.className = "message";
    칸.appendChild(안내);
  }
  안내.textContent = typeof 프로필연결문구 === "string"
    ? 프로필연결문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  안내.hidden = false;
}

// 처음 홈에 들어온 학생에게만 안내창을 연다.
function AI고지준비(학생) {
  const 창 = document.getElementById("ai-notice");
  const 버튼 = document.getElementById("ai-notice-ok");
  if (!창 || !버튼 || !학생) {
    return;
  }
  if (AI고지했나(학생.학번)) {
    return;
  }
  창.hidden = false;
  버튼.addEventListener("click", function () {
    AI고지남기기(학생.학번);
    창.hidden = true;
  });
  // 홈이 보인 뒤에 버튼을 집어야 키보드로 바로 닫을 수 있다.
  setTimeout(function () {
    버튼.focus();
  }, 0);
}

function AI고지기록() {
  try {
    return JSON.parse(localStorage.getItem(AI고지저장키) || "{}");
  } catch (오류) {
    return {};
  }
}

function AI고지했나(학번) {
  return !!AI고지기록()[학번];
}

function AI고지남기기(학번) {
  const 기록 = AI고지기록();
  기록[학번] = true;
  localStorage.setItem(AI고지저장키, JSON.stringify(기록));
}

// 열려 있는 필터 목록. 하나만 펼친다.
const 필터목록들 = [];

// 접수현황·교내·교외·분야 버튼을 만들고, 검색과 초기화에 연결한다.
function 필터준비(공모전들) {
  const 줄 = document.getElementById("contest-filters");
  const 입력칸 = document.getElementById("program-search");
  const 초기화 = document.getElementById("reset-filters");
  if (!줄 || !입력칸) {
    return;
  }

  줄.append(
    필터메뉴("접수현황", [
      { 글: "전체", 값: "전체" },
      { 글: "접수 중", 값: "접수 중" },
      { 글: "접수 예정", 값: "접수 예정" },
      { 글: "마감", 값: "마감" },
      { 글: "마감 7일 이내", 값: "임박" }
    ], false),
    필터메뉴("교내·교외", [
      { 글: "전체", 값: "전체" },
      { 글: "교내", 값: "교내" },
      { 글: "교외", 값: "교외" }
    ], false),
    분야메뉴(공모전들)
  );

  입력칸.addEventListener("input", 필터적용);
  if (초기화) {
    초기화.addEventListener("click", 필터초기화);
  }
  if (!줄.dataset.bound) {
    줄.dataset.bound = "1";
    document.addEventListener("click", function (이벤트) {
      if (!이벤트.target.closest("#contest-filters")) {
        필터목록닫기();
      }
    });
    document.addEventListener("keydown", function (이벤트) {
      if (이벤트.key === "Escape") {
        필터목록닫기();
      }
    });
  }
  필터적용();
}

// 버튼 하나를 누르면 그 목록만 스크롤로 연다.
function 필터메뉴(이름, 항목들, 여러개) {
  const 메뉴 = document.createElement("div");
  메뉴.className = "filter-menu";
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "filter-menu-button";
  버튼.setAttribute("aria-expanded", "false");
  버튼.setAttribute("aria-haspopup", "listbox");
  const 목록 = document.createElement("div");
  목록.className = "filter-sheet";
  목록.hidden = true;
  목록.setAttribute("role", "listbox");
  목록.setAttribute("aria-label", 이름);
  if (여러개) {
    목록.setAttribute("aria-multiselectable", "true");
  }

  function 골라짐(값) {
    if (이름 === "접수현황") {
      return 값 === "임박" ? 필터상태.임박 : !필터상태.임박 && 필터상태.상태 === 값;
    }
    if (이름 === "교내·교외") {
      return 필터상태.구분 === 값;
    }
    if (값 === "전체") {
      return 필터상태.키워드.length === 0;
    }
    return 필터상태.키워드.indexOf(값) !== -1;
  }

  function 버튼글() {
    const 고른말 = 항목들.filter(function (항목) {
      return 항목.값 !== "전체" && 골라짐(항목.값);
    }).map(function (항목) {
      return 항목.글;
    });
    if (고른말.length === 0) {
      return 이름;
    }
    if (고른말.length === 1) {
      return 이름 + " · " + 고른말[0];
    }
    return 이름 + " · " + 고른말.length;
  }

  function 고르기(값) {
    if (이름 === "접수현황") {
      if (값 === "임박") {
        필터상태.임박 = true;
        필터상태.상태 = "접수 중";
      } else {
        필터상태.임박 = false;
        필터상태.상태 = 값;
      }
      return;
    }
    if (이름 === "교내·교외") {
      필터상태.구분 = 값;
      return;
    }
    if (값 === "전체") {
      필터상태.키워드 = [];
      return;
    }
    if (필터상태.키워드.indexOf(값) === -1) {
      필터상태.키워드.push(값);
    } else {
      필터상태.키워드 = 필터상태.키워드.filter(function (고른말) {
        return 고른말 !== 값;
      });
    }
  }

  function 그리기() {
    버튼.textContent = 버튼글();
    버튼.setAttribute("aria-pressed", 버튼글() === 이름 ? "false" : "true");
    목록.textContent = "";
    항목들.forEach(function (항목) {
      const 칸 = document.createElement("button");
      칸.type = "button";
      칸.className = "filter-sheet-option";
      칸.textContent = 항목.글;
      칸.setAttribute("role", "option");
      칸.setAttribute("aria-pressed", 골라짐(항목.값) ? "true" : "false");
      칸.addEventListener("click", function (이벤트) {
        // 목록을 다시 그리면 버튼이 사라져, 바깥 클릭으로 오인되지 않게 막는다.
        이벤트.stopPropagation();
        고르기(항목.값);
        그리기();
        필터적용();
        if (!여러개 || 항목.값 === "전체") {
          필터목록닫기();
        }
      });
      목록.appendChild(칸);
    });
  }

  버튼.addEventListener("click", function (이벤트) {
    이벤트.stopPropagation();
    const 열릴까 = 목록.hidden;
    필터목록닫기();
    if (열릴까) {
      목록.hidden = false;
      버튼.setAttribute("aria-expanded", "true");
    }
  });

  그리기();
  필터목록들.push({ 버튼: 버튼, 목록: 목록, 그리기: 그리기 });
  메뉴.append(버튼, 목록);
  return 메뉴;
}

// 공고에 적힌 키워드를 한 번씩만 분야 목록에 넣는다. 여러 개 고를 수 있다.
function 분야메뉴(공모전들) {
  const 본적 = {};
  const 항목들 = [{ 글: "전체", 값: "전체" }];
  (공모전들 || []).forEach(function (공모전) {
    (공모전.키워드 || []).forEach(function (키워드) {
      if (본적[키워드]) {
        return;
      }
      본적[키워드] = true;
      항목들.push({ 글: 키워드, 값: 키워드 });
    });
  });
  return 필터메뉴("분야", 항목들, true);
}

function 필터목록닫기() {
  필터목록들.forEach(function (항목) {
    항목.목록.hidden = true;
    항목.버튼.setAttribute("aria-expanded", "false");
  });
}

function 필터초기화() {
  필터상태.상태 = "전체";
  필터상태.구분 = "전체";
  필터상태.키워드 = [];
  필터상태.임박 = false;
  const 입력칸 = document.getElementById("program-search");
  if (입력칸) {
    입력칸.value = "";
  }
  필터목록닫기();
  필터목록들.forEach(function (항목) {
    항목.그리기();
  });
  필터적용();
}

// 검색어, 상태, 구분, 고른 키워드, 마감 임박을 모두 만족하는 카드만 남긴다.
function 필터적용() {
  const 입력칸 = document.getElementById("program-search");
  const 검색어 = 입력칸 ? 입력칸.value.trim() : "";
  const 지금 = new Date();
  let 보이는수 = 0;

  document.querySelectorAll("#contest-grid .contest-card").forEach(function (카드) {
    const 검색본문 = 카드.dataset.search || "";
    const 키워드 = (카드.dataset.keywords || "").split("\n").filter(Boolean);
    const 검색됨 = 검색어 === "" || 검색본문.indexOf(검색어) !== -1;
    const 상태됨 = 필터상태.상태 === "전체" || 카드.dataset.status === 필터상태.상태;
    const 구분됨 = 필터상태.구분 === "전체" || 카드.dataset.kind === 필터상태.구분;
    const 키워드됨 = 필터상태.키워드.every(function (고른말) {
      return 키워드.indexOf(고른말) !== -1;
    });
    const 임박됨 = !필터상태.임박 || 마감임박(카드.dataset.deadline, 지금);
    const 보임 = 검색됨 && 상태됨 && 구분됨 && 키워드됨 && 임박됨;
    카드.hidden = !보임;
    if (보임) {
      보이는수 += 1;
    }
  });

  const 안내 = document.getElementById("empty-message");
  if (안내) 안내.hidden = 보이는수 !== 0;
}

// 아직 마감 전이고, 마감일이 오늘부터 7일 안이면 참이다.
function 마감임박(마감글, 지금) {
  const 마감 = new Date(마감글);
  if (!마감글 || 지금 > 마감) {
    return false;
  }
  const 오늘 = new Date(지금.getFullYear(), 지금.getMonth(), 지금.getDate());
  const 마감일 = new Date(마감.getFullYear(), 마감.getMonth(), 마감.getDate());
  const 차이 = Math.round((마감일.getTime() - 오늘.getTime()) / 86400000);
  return 차이 >= 0 && 차이 <= 7;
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
function 공모전카드그리기(목록) {
  const 격자 = document.getElementById("contest-grid");
  격자.textContent = "";
  const 지금 = new Date();

  공모전정렬(목록, 지금).forEach(function (공모전) {
    격자.appendChild(공모전카드만들기(공모전, 지금));
  });
  if (typeof 카드담기글갱신 === "function") {
    카드담기글갱신();
  }
}

function 공모전카드만들기(공모전, 지금) {
  const 상태 = 접수상태(공모전, 지금);
  const 카드 = document.createElement("article");
  카드.className = "contest-card " + 상태클래스(상태);
  const 키워드 = 공모전.키워드 || [];
  카드.dataset.status = 상태;
  카드.dataset.kind = 공모전.구분 || "";
  카드.dataset.deadline = 공모전.마감 || "";
  카드.dataset.keywords = 키워드.join("\n");
  카드.dataset.search = [공모전.이름, 키워드.join(" "), 공모전.한줄소개 || ""].join("\n");

  const 링크 = document.createElement("a");
  링크.className = "contest-card-link";
  링크.href = "contest.html?id=" + (공모전.id || "");
  링크.appendChild(공모전이미지(공모전));

  const 본문 = document.createElement("div");
  본문.className = "contest-body";

  const 상태줄 = document.createElement("div");
  상태줄.className = "contest-status-row";
  const 상태글 = document.createElement("p");
  상태글.className = "contest-status " + 상태클래스(상태);
  상태글.textContent = 상태;
  상태줄.appendChild(상태글);

  const 구분 = document.createElement("span");
  구분.className = "contest-scope";
  구분.textContent = 공모전.구분 || "";
  상태줄.appendChild(구분);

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

  const 팀 = document.createElement("p");
  팀.className = "contest-team";
  팀.textContent = typeof 팀크기글 === "function" ? 팀크기글(공모전, true) : "";

  const 기간 = document.createElement("p");
  기간.className = "contest-period";
  기간.textContent = 기간한줄(공모전, 상태, 지금);

  const 키워드줄 = document.createElement("div");
  키워드줄.className = "contest-keywords";
  키워드.slice(0, 3).forEach(function (말) {
    const 태그 = document.createElement("span");
    태그.className = "keyword-tag";
    태그.textContent = 말;
    키워드줄.appendChild(태그);
  });

  const 인원 = document.createElement("p");
  인원.className = "contest-people";
  인원.textContent = 인원글(공모전.인원);

  본문.append(상태줄, 이름, 팀, 기간, 키워드줄, 인원);
  링크.appendChild(본문);
  카드.appendChild(링크);
  if (상태 !== "마감") {
    const 담기 = document.createElement("button");
    담기.type = "button";
    담기.className = "contest-save";
    담기.dataset.id = 공모전.id || "";
    담기.textContent = "담기";
    담기.addEventListener("click", function () {
      if (typeof 담거나빼기 === "function") {
        담거나빼기(공모전.id, 담기, false);
      }
    });
    카드.appendChild(담기);
  }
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
  // 포스터를 올리지 않은 공모전은 회색 안내 칸만 둔다.
  if (!공모전.이미지) {
    return 이미지준비중칸();
  }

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
    틀.replaceWith(이미지준비중칸());
  });
  흐림.addEventListener("error", function () {
    흐림.remove();
  });

  흐림.src = 공모전.이미지;
  그림.src = 공모전.이미지;
  틀.append(흐림, 그림);
  return 틀;
}

function 이미지준비중칸() {
  const 안내 = document.createElement("div");
  안내.className = "contest-image-fallback";
  안내.textContent = "이미지 준비 중";
  return 안내;
}

// 연필 버튼과 프로필 안내의 설정 버튼이 같은 수정 화면으로 간다.
const 프로필수정출발키 = "행정사_프로필수정출발";
const 프로필저장안내키 = "행정사_프로필저장안내";

function 수정출발기억() {
  sessionStorage.setItem(프로필수정출발키, window.location.href);
}

function 수정화면으로() {
  수정출발기억();
  window.location.href = "profile-edit.html";
}

// 홈이나 내 프로필에서 들어온 주소만 저장 후 돌아갈 곳으로 인정한다.
function 복귀로쓸주소(값) {
  if (!값) {
    return "";
  }
  let 주소;
  try {
    주소 = new URL(값, window.location.href);
  } catch (오류) {
    return "";
  }
  if (주소.origin !== window.location.origin) {
    return "";
  }
  const 파일 = 주소.pathname.split("/").pop();
  if (파일 !== "home.html" && 파일 !== "profile.html") {
    return "";
  }
  return 주소.pathname + 주소.search + 주소.hash;
}

// 참조 주소에는 #이 빠지므로, 같은 화면이면 버튼이 기억한 주소(해시 포함)를 유지한다.
function 수정출발정리() {
  if (!document.referrer) {
    return;
  }
  const 참조 = 복귀로쓸주소(document.referrer);
  if (!참조) {
    sessionStorage.removeItem(프로필수정출발키);
    return;
  }
  const 이미 = 복귀로쓸주소(sessionStorage.getItem(프로필수정출발키) || "");
  if (이미 && 이미.split("#")[0] === 참조.split("#")[0]) {
    return;
  }
  sessionStorage.setItem(프로필수정출발키, 참조);
}

// 탭은 닫지 않는다. 이전 화면을 새로 열어 방금 저장한 내용을 서버에서 다시 읽게 한다.
function 저장후이동() {
  const 출발 = sessionStorage.getItem(프로필수정출발키);
  sessionStorage.removeItem(프로필수정출발키);
  sessionStorage.setItem(프로필저장안내키, "1");
  window.location.href = 복귀로쓸주소(출발) || "home.html";
}

function 수정화면연결() {
  const 버튼 = document.getElementById("edit-profile");
  if (!버튼) return;
  버튼.addEventListener("click", 수정화면으로);
}

// 저장 후 돌아온 화면에만 잠깐 보여 준다. 읽고 바로 지워서 새로고침에는 다시 안 뜬다.
function 프로필저장안내보이기() {
  if (sessionStorage.getItem(프로필저장안내키) !== "1") {
    return;
  }
  sessionStorage.removeItem(프로필저장안내키);
  const 토스트 = document.createElement("p");
  토스트.className = "profile-save-toast";
  토스트.setAttribute("role", "status");
  토스트.textContent = "프로필이 저장되었어요.";
  document.body.appendChild(토스트);
  window.setTimeout(function () {
    토스트.hidden = true;
  }, 2000);
}

let 진행번호 = 0;
let 진행줄관찰;
let 진행상세창;

window.addEventListener("social:viewchange", function (이벤트) {
  if (이벤트.detail.view !== "home") {
    진행상세닫기();
  }
});
window.addEventListener("pagehide", 진행상세닫기);

function 진행상세닫기() {
  if (진행상세창 && 진행상세창.open) {
    진행상세창.close();
  }
}

// 참가했거나 팀이 확정된 공모전을 한 번씩 보여 준다.
function 진행공모전그리기() {
  const 칸 = document.getElementById("team-list");
  if (!칸) {
    return;
  }
  const 번호 = ++진행번호;
  진행상세닫기();
  if (진행줄관찰) {
    진행줄관찰.disconnect();
  }
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  const 나 = 학생 && typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!나 || typeof getMyCart !== "function" || typeof 내진행팀 !== "function") {
    진행빈칸(칸, "진행 중인 공모전을 불러오지 못했어요.", 홈다시시도버튼(진행공모전그리기));
    return;
  }
  칸.textContent = "";
  const 기다리는중 = document.createElement("p");
  기다리는중.className = "team-empty";
  기다리는중.setAttribute("role", "status");
  기다리는중.textContent = "불러오는 중이에요";
  칸.appendChild(기다리는중);
  Promise.all([
    getMyCart(나),
    내진행팀(나),
    typeof getAllContests === "function" ? getAllContests() : Promise.resolve(typeof 보이는공모전목록 === "function" ? 보이는공모전목록() : [])
  ]).then(function (결과) {
    if (번호 !== 진행번호) {
      return;
    }
    return 진행카드채우기(칸, 나, 결과[0] || [], 결과[1] || [], 결과[2] || [], 번호);
  }).catch(function () {
    if (번호 !== 진행번호) {
      return;
    }
    진행빈칸(칸, "진행 중인 공모전을 불러오지 못했어요.", 홈다시시도버튼(진행공모전그리기));
  });
}

function 진행카드채우기(칸, 나, 장바구니, 팀들, 공모전들, 번호) {
  const 팀맵 = {};
  (팀들 || []).forEach(function (팀) {
    if (팀 && 팀.contestId && !팀맵[팀.contestId]) {
      팀맵[팀.contestId] = 팀;
    }
  });
  const 참가맵 = {};
  const 아이디들 = [];
  (장바구니 || []).forEach(function (항목) {
    if (!항목 || !항목.id) {
      return;
    }
    참가맵[항목.id] = !!항목.joined;
    if (!항목.joined) {
      return;
    }
    const 공모전 = 공모전들.find(function (공고) {
      return 공고.id === 항목.id;
    });
    // 마감 후에 참가한 공모전도 홈 카드에 남겨 상호평가로 이어 준다.
    if (공모전 && 아이디들.indexOf(항목.id) === -1) {
      아이디들.push(항목.id);
    }
  });
  Object.keys(팀맵).forEach(function (아이디) {
    if (아이디들.indexOf(아이디) === -1) {
      아이디들.push(아이디);
    }
  });
  const 목록 = 아이디들.map(function (아이디) {
    return 공모전들.find(function (항목) {
      return 항목.id === 아이디;
    });
  }).filter(Boolean);
  const 지금 = new Date();
  목록.sort(function (가, 나란) {
    const 순위 = { "접수 중": 0, "접수 예정": 1, "마감": 2 };
    const 상태가 = 접수상태(가, 지금);
    const 상태나 = 접수상태(나란, 지금);
    if (순위[상태가] !== 순위[상태나]) {
      return 순위[상태가] - 순위[상태나];
    }
    return new Date(가.마감) - new Date(나란.마감);
  });
  if (목록.length === 0) {
    const 링크 = document.createElement("a");
    링크.className = "primary-button";
    링크.href = "#search";
    링크.textContent = "공모전 검색";
    진행빈칸(칸, "진행 중인 공모전이 없어요. 관심 있는 공모전을 찾아 참가해 보세요.", 링크);
    return;
  }
  const 사람들 = [];
  if (나 && 사람들.indexOf(나) === -1) {
    사람들.push(나);
  }
  목록.forEach(function (공모전) {
    const 팀 = 팀맵[공모전.id];
    (팀 && 팀.members || []).forEach(function (아이디) {
      if (아이디 && 사람들.indexOf(아이디) === -1) {
        사람들.push(아이디);
      }
    });
  });
  const 프로필일 = 사람들.length && typeof getProfiles === "function"
    ? getProfiles(사람들).catch(function () { return {}; })
    : Promise.resolve({});
  const 평가일 = Promise.all(목록.map(function (공모전) {
    return 상호평가상태(나, 공모전, 팀맵[공모전.id]);
  }));
  return Promise.all([프로필일, 평가일]).then(function (묶음) {
    if (번호 !== 진행번호) {
      return;
    }
    진행줄그리기(칸, 목록, function (공모전, 순번) {
      return 진행칸(
        공모전,
        팀맵[공모전.id],
        나,
        묶음[0] || {},
        지금,
        !!참가맵[공모전.id],
        묶음[1][순번]
      );
    });
  });
}

function 진행줄그리기(칸, 목록, 상세만들기) {
  const 줄 = document.createElement("div");
  줄.className = "team-stories-track";
  줄.id = "team-stories-track";
  const 창 = document.createElement("dialog");
  창.className = "team-story-dialog";
  창.id = "team-story-dialog";
  창.setAttribute("aria-labelledby", "team-story-title");

  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "team-story-close";
  닫기.setAttribute("aria-label", "공모전 닫기");
  닫기.textContent = "×";
  닫기.autofocus = true;
  닫기.addEventListener("click", 진행상세닫기);
  창.addEventListener("click", function (이벤트) {
    if (이벤트.target === 창) 진행상세닫기();
  });
  const 내용 = document.createElement("div");
  내용.className = "team-story-content";
  창.addEventListener("close", function () {
    if (!창.open) 내용.replaceChildren();
  });
  창.append(닫기, 내용);

  목록.forEach(function (공모전, 순번) {
    const 이름 = String(공모전.이름 || "").trim() || "공모전";
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "team-story";
    버튼.title = 이름;
    버튼.setAttribute("aria-haspopup", "dialog");
    버튼.setAttribute("aria-controls", 창.id);

    const 원 = document.createElement("span");
    원.className = "team-story-poster";
    원.setAttribute("aria-hidden", "true");
    원.textContent = 닉첫글(이름);
    if (공모전.이미지) {
      const 이미지 = document.createElement("img");
      이미지.alt = "";
      이미지.addEventListener("error", function () { 이미지.remove(); });
      이미지.src = 공모전.이미지;
      원.appendChild(이미지);
    }

    const 글 = document.createElement("span");
    글.className = "team-story-name";
    글.textContent = 이름;
    버튼.append(원, 글);
    버튼.addEventListener("click", function () {
      내용.replaceChildren(상세만들기(공모전, 순번));
      버튼.focus({ preventScroll: true });
      창.showModal();
    });
    줄.appendChild(버튼);
  });

  const 이동 = document.createElement("div");
  이동.className = "team-stories-controls";
  이동.hidden = true;
  const 이전 = 진행줄이동버튼(줄, -1, "이전 공모전", "‹");
  const 다음 = 진행줄이동버튼(줄, 1, "다음 공모전", "›");
  이동.append(이전, 다음);
  function 이동버튼갱신() {
    const 한계 = 줄.scrollWidth - 줄.clientWidth;
    이동.hidden = 한계 <= 1;
    이전.disabled = 줄.scrollLeft <= 1;
    다음.disabled = 줄.scrollLeft >= 한계 - 1;
  }
  줄.addEventListener("scroll", 이동버튼갱신, { passive: true });
  칸.replaceChildren(줄, 이동, 창);
  진행상세창 = 창;
  진행줄관찰 = new ResizeObserver(이동버튼갱신);
  진행줄관찰.observe(줄);
  이동버튼갱신();
}

function 진행줄이동버튼(줄, 방향, 이름, 표시) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.textContent = 표시;
  버튼.setAttribute("aria-label", 이름);
  버튼.setAttribute("aria-controls", 줄.id);
  버튼.addEventListener("click", function () {
    const 줄너비 = 줄.clientWidth;
    줄.scrollBy({ left: 방향 * 줄너비, behavior: "auto" });
  });
  return 버튼;
}

// 마감된 공모전만 평가 대상이 있는지를 본다. 마감 전이면 부르지 않는다.
function 상호평가상태(나, 공모전, 팀) {
  if (!공모전마감표시(공모전)) {
    return Promise.resolve(null);
  }
  const 다른팀원 = (팀 && 팀.members || []).filter(function (아이디) {
    return 아이디 && 아이디 !== 나;
  });
  if (!다른팀원.length || !나 || !window.sb) {
    return Promise.resolve({ 없음: true });
  }
  return window.sb.rpc("get_review_targets", {
    p_user: 나,
    p_contest: 공모전.id
  }).then(function (결과) {
    if (결과.error) {
      return { 실패: true };
    }
    if (typeof 결과.data === "string") {
      return { 없음: true };
    }
    const 목록 = typeof 평가목록정리 === "function" ? 평가목록정리(결과.data) : [];
    if (!목록.length) {
      return { 없음: true };
    }
    return {
      남음: 목록.some(function (항목) {
        return !항목.done;
      })
    };
  }).catch(function () {
    return { 실패: true };
  });
}

function 공모전마감표시(공모전) {
  return 접수상태(공모전, new Date()) === "마감";
}

function 진행칸(공모전, 팀, 나, 프로필맵, 지금, 참가함, 평가상태) {
  const 상자 = document.createElement("article");
  상자.className = "team-contest";
  const 머리 = document.createElement("div");
  머리.className = "team-contest-top";
  const 이름 = document.createElement("h2");
  이름.id = "team-story-title";
  이름.className = "team-contest-name";
  이름.textContent = String(공모전.이름 || "").trim() || "공모전";
  머리.appendChild(이름);
  const 표시 = 진행상태표시(공모전, 참가함, !!(팀 && (팀.members || []).length));
  if (표시) {
    머리.appendChild(표시);
  }
  const 정보 = document.createElement("p");
  정보.className = "team-meta";
  const 날 = document.createElement("span");
  날.className = "team-dday";
  const 상태 = 접수상태(공모전, 지금);
  날.textContent = 상태 === "마감" ? "마감" : 디데이(new Date(공모전.마감), 지금);
  const 인원 = document.createElement("span");
  인원.textContent = typeof 팀크기글 === "function" ? 팀크기글(공모전, true) : "";
  정보.append(날, 인원);
  상자.append(머리, 정보);
  if (팀 && (팀.members || []).length) {
    상자.appendChild(확정팀(팀, 공모전, 나, 프로필맵));
  } else if (!공모전마감표시(공모전)) {
    const 없음 = document.createElement("p");
    없음.className = "team-empty";
    없음.textContent = "아직 확정된 팀원이 없어요";
    const 링크 = document.createElement("a");
    링크.className = "team-match";
    링크.href = "matching.html?contest=" + encodeURIComponent(공모전.id || "");
    링크.textContent = "AI 매칭";
    상자.append(없음, 링크);
  } else {
    const 없음 = document.createElement("p");
    없음.className = "team-empty";
    없음.textContent = "아직 확정된 팀원이 없어요";
    상자.appendChild(없음);
  }
  if (공모전마감표시(공모전)) {
    상자.appendChild(상호평가칸(공모전, 평가상태));
  }
  상자.appendChild(진행공모전동작(공모전, 팀, 나));
  return 상자;
}

function 진행공모전동작(공모전, 팀, 나) {
  const 줄 = document.createElement("div");
  줄.className = "team-contest-actions";
  const 상세 = document.createElement("a");
  상세.className = "ghost-button";
  상세.href = "contest.html?id=" + encodeURIComponent(공모전.id);
  상세.textContent = "공모전 상세";
  줄.appendChild(상세);
  if (팀 && 팀.members && 팀.members.length > 1) {
    const 대화 = document.createElement("button");
    대화.type = "button";
    대화.className = "ghost-button";
    대화.textContent = "팀 대화";
    const 안내 = document.createElement("p");
    안내.className = "team-story-error";
    안내.setAttribute("role", "status");
    대화.addEventListener("click", function () {
      팀대화열기(공모전, 팀, 나, 대화, 안내);
    });
    줄.append(대화, 안내);
  }
  return 줄;
}

async function 팀대화열기(공모전, 팀, 나, 버튼, 안내) {
  const 제목 = 공모전.이름 + " 팀 대화";
  const 창 = 버튼.closest(".team-story-dialog");
  버튼.disabled = true;
  안내.textContent = "";
  try {
    const 목록 = await listMyRooms(나);
    const 후보 = 목록.filter(function (방) {
      return 방.type === "group" && (방.contestId === 공모전.id || (!방.contestId && 방.title === 제목))
        && 방.memberCount === 팀.members.length;
    });
    let 대화방;
    for (const 방 of 후보) {
      const 멤버 = await getRoomMembers(방.id);
      if (팀.members.every(function (아이디) { return 멤버.includes(아이디); })) {
        대화방 = 방;
        break;
      }
    }
    if (!창.open || !버튼.isConnected) return;
    if (!대화방) {
      대화방 = await createGroupRoom(나, 팀.members, 제목, {
        contestId: 공모전.id,
        maxMembers: 팀최대(팀, 공모전)
      });
    }
    if (!창.open || !버튼.isConnected) return;
    창.close();
    대화창열기(대화방.id, "", 대화방.title || 제목, 대화방.type, 공모전.id);
  } catch (오류) {
    const 문구 = "팀 대화를 열지 못했어요. 다시 시도해 주세요.";
    if (창.open && 버튼.isConnected) 안내.textContent = 문구;
  } finally {
    버튼.disabled = false;
  }
}

// 오른쪽 위 표시만 한다. 마감 전은 참가중, 마감 후는 참여 완료.
function 진행상태표시(공모전, 참가함, 팀확정) {
  const 상태 = typeof getJoinState === "function"
    ? getJoinState(공모전, 참가함, 팀확정)
    : "";
  if (상태 === "completed_ready") {
    const 배지 = document.createElement("span");
    배지.className = "team-done-badge";
    배지.textContent = "참여 완료";
    return 배지;
  }
  if (상태 === "joined") {
    const 배지 = document.createElement("span");
    배지.className = "team-join-badge";
    배지.textContent = "참가중";
    return 배지;
  }
  return null;
}

// 마감 후에만 팀원 목록 아래에 붙인다.
function 상호평가칸(공모전, 평가상태) {
  const 묶음 = document.createElement("div");
  묶음.className = "team-review-block";
  if (!평가상태 || 평가상태.없음) {
    const 글 = document.createElement("p");
    글.className = "team-review-hint";
    글.textContent = "팀이 확정되지 않아 상호평가가 없어요";
    묶음.appendChild(글);
    return 묶음;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "team-review";
  if (평가상태.남음 || 평가상태.실패) {
    버튼.textContent = "✍️ 상호평가 하기";
    버튼.addEventListener("click", function () {
      if (typeof openReview === "function") {
        진행상세닫기();
        openReview(공모전.id);
      }
    });
    const 안내 = document.createElement("p");
    안내.className = "team-review-hint";
    안내.textContent = "함께한 팀원을 평가해 주세요";
    묶음.append(버튼, 안내);
    return 묶음;
  }
  버튼.textContent = "상호평가 완료 ✓";
  버튼.disabled = true;
  묶음.appendChild(버튼);
  return 묶음;
}

// 이미 확정된 팀은 차단해도 인원과 닉네임을 그대로 둔다. 프로필만 열 수 없다.
function 확정팀(팀, 공모전, 나, 프로필맵) {
  const 묶음 = document.createElement("div");
  const 최대 = 팀최대(팀, 공모전);
  const 제목 = document.createElement("p");
  제목.className = "team-count";
  제목.textContent = "확정된 팀원 (" + (팀.members || []).length + "/" + 최대 + "명)";
  묶음.appendChild(제목);
  if ((팀.members || []).length >= 최대) {
    const 완료 = document.createElement("p");
    완료.className = "team-done";
    완료.textContent = "팀 구성 완료";
    묶음.appendChild(완료);
  }
  const 목록 = document.createElement("ul");
  목록.className = "team-member-box";
  const 정렬 = (팀.members || []).slice().sort(function (가, 나란) {
    if (가 === 나) {
      return -1;
    }
    if (나란 === 나) {
      return 1;
    }
    return 0;
  });
  정렬.forEach(function (아이디) {
    목록.appendChild(팀원줄(아이디, 아이디 === 나, 프로필맵));
  });
  묶음.appendChild(목록);
  return 묶음;
}

function 팀원줄(아이디, 내칸, 프로필맵) {
  const 프로필 = 프로필맵[아이디];
  const 닉네임 = (프로필 && 프로필.닉네임) || (내칸 ? "나" : "학생");
  const 줄 = document.createElement(내칸 ? "div" : "a");
  줄.className = "team-member-row";
  if (!내칸) {
    줄.href = "profile.html?id=" + encodeURIComponent(아이디);
  }
  const 동그라미 = document.createElement("span");
  동그라미.className = "team-member-avatar";
  동그라미.textContent = 닉첫글(닉네임);
  const 이름 = document.createElement("span");
  이름.className = "team-member-name";
  이름.textContent = 닉네임;
  줄.append(동그라미, 이름);
  if (내칸) {
    const 배지 = document.createElement("span");
    배지.className = "team-member-me";
    배지.textContent = "나";
    줄.appendChild(배지);
  } else {
    const 화살표 = document.createElement("span");
    화살표.className = "team-member-go";
    화살표.textContent = "›";
    줄.appendChild(화살표);
  }
  const 항목 = document.createElement("li");
  항목.appendChild(줄);
  return 항목;
}

function 닉첫글(닉네임) {
  const 글자 = Array.from(String(닉네임 || "").trim());
  return 글자.length ? 글자[0] : "학";
}

function 팀최대(팀, 공모전) {
  const 숫자 = Number(팀 && 팀.max);
  if (Number.isInteger(숫자) && 숫자 > 0) {
    return 숫자;
  }
  if (typeof getTeamSize === "function") {
    return getTeamSize(공모전).max;
  }
  return 4;
}

function 진행빈칸(칸, 문구, 동작) {
  칸.textContent = "";
  const 글 = document.createElement("p");
  글.className = "team-empty";
  글.setAttribute("role", "status");
  글.textContent = 문구;
  칸.appendChild(글);
  if (동작) 칸.appendChild(동작);
}
