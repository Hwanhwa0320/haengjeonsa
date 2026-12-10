// 로그인과 메인 화면이 같이 쓰는 스크립트
// index.html 에서는 학생·관리자 로그인을 확인하고,
// 학생 화면은 학생만, 관리자 화면은 관리자만 들어온다.

// 로그인한 사람을 이 브라우저 탭에만 기억한다.
// 학생인지 관리자인지를 함께 넣고, 탭을 닫으면 사라진다.
// 학생 비밀번호(생년월일)는 저장하지 않는다.
// 관리자 비밀번호는 admin-store.js가 이 탭에만 따로 둔다.
const 로그인저장키 = "행정사_로그인학생";

// 화면이 준비되면, 지금 열린 페이지에 맞는 일만 한다.
document.addEventListener("DOMContentLoaded", function () {
  const 로그인폼 = document.getElementById("login-form");
  const 홈화면 = document.getElementById("home");

  // 상단 바의 닉네임과 로그아웃은 홈, 내 정보, 수정 화면이 같이 쓴다.
  상단바준비();

  if (로그인폼) {
    로그인화면준비(로그인폼);
    관리자안내복원();
  }

  if (홈화면) {
    홈화면준비();
  }
});

// ----- 로그인 화면 -----

function 로그인화면준비(폼) {
  const 학번칸 = document.getElementById("student-id");
  const 비밀번호칸 = document.getElementById("password");

  // 숫자 외의 문자는 붙여 넣어도 바로 빼서, 칸에는 숫자만 남긴다.
  숫자만남기기(학번칸, 9);
  숫자만남기기(비밀번호칸, 6);

  폼.addEventListener("submit", function (이벤트) {
    // 엔터 키와 로그인 버튼 모두 이 제출 동작으로 들어온다.
    이벤트.preventDefault();
    로그인시도(학번칸.value, 비밀번호칸.value);
  });

  역할탭준비();
  const 관리자폼 = document.getElementById("admin-login-form");
  if (관리자폼) {
    관리자폼.addEventListener("submit", function (이벤트) {
      이벤트.preventDefault();
      관리자로그인시도(
        document.getElementById("admin-id").value,
        document.getElementById("admin-password").value
      );
    });
  }
}

// 로그인 박스 위 탭. 학생 칸과 관리자 칸 중 하나만 보여 준다.
function 역할탭준비() {
  const 학생탭 = document.getElementById("tab-student");
  const 관리자탭 = document.getElementById("tab-admin");
  if (!학생탭 || !관리자탭) {
    return;
  }
  학생탭.addEventListener("click", function () {
    역할보여주기("학생");
  });
  관리자탭.addEventListener("click", function () {
    역할보여주기("관리자");
  });
}

function 역할보여주기(역할) {
  const 학생인가 = 역할 === "학생";
  document.getElementById("tab-student").setAttribute("aria-selected", 학생인가 ? "true" : "false");
  document.getElementById("tab-admin").setAttribute("aria-selected", 학생인가 ? "false" : "true");
  document.getElementById("login-form").hidden = !학생인가;
  document.getElementById("admin-login-form").hidden = 학생인가;
  const 도움 = document.getElementById("login-help");
  if (도움) {
    도움.hidden = !학생인가;
  }
  document.getElementById("login-message").textContent = "";
  const 관리자안내 = document.getElementById("admin-login-message");
  if (관리자안내) {
    관리자안내.textContent = "";
  }
}

function 숫자만남기기(칸, 최대길이) {
  칸.addEventListener("input", function () {
    const 숫자만 = 칸.value.replace(/\D/g, "").slice(0, 최대길이);
    if (칸.value !== 숫자만) {
      칸.value = 숫자만;
    }
  });
}

function 로그인시도(학번, 비밀번호) {
  // 하나라도 비어 있으면 명단을 찾지 않고, 빈칸 안내만 보여 준다.
  if (학번.trim() === "" || 비밀번호.trim() === "") {
    로그인오류보여주기("학번과 비밀번호를 모두 입력해 주세요.");
    return;
  }

  // 학번과 생년월일이 한 사람의 정보와 둘 다 같을 때만 성공이다.
  // 학번만 있는 경우와 비밀번호만 틀린 경우를 구분해서 말하지 않는다.
  const 학생 = (typeof 학생명단 === "undefined" ? [] : 학생명단).find(function (사람) {
    return 사람.학번 === 학번 && 사람.생년월일 === 비밀번호;
  });

  if (!학생) {
    로그인오류보여주기("학번 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.");
    return;
  }

  const 버튼 = document.querySelector("#login-form button[type='submit']");
  if (버튼) {
    버튼.disabled = true;
  }
  const 확인 = typeof 정지확인 === "function" ? 정지확인(학생.공개아이디) : Promise.reject(new Error("확인 불가"));
  확인.then(function (정지) {
    if (정지 && 정지.suspended) {
      로그인오류보여주기(정지안내문(정지.until_date));
      return;
    }
    // 생년월일은 비밀번호이므로 저장하지 않는다.
    // 메인 화면에 필요한 닉네임·학년과, 누구인지 구분할 학번·이름, 역할만 남긴다.
    sessionStorage.setItem(로그인저장키, JSON.stringify({
      역할: "학생",
      학번: 학생.학번,
      이름: 학생.이름,
      학년: 학생.학년,
      닉네임: 학생.닉네임
    }));
    // 동의 기록은 저장하지 않는다. 이 탭에서 안내창만 띄운다.
    처리방침보여주기();
  }).catch(function () {
    로그인오류보여주기("로그인 확인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  }).then(function () {
    if (버튼 && !처리방침열림) {
      버튼.disabled = false;
    }
  });
}

function 관리자로그인시도(아이디, 비밀번호) {
  const 입력아이디 = 아이디.trim();
  const 입력비밀번호 = 비밀번호.trim();
  if (입력아이디 === "" || 입력비밀번호 === "") {
    관리자오류보여주기("아이디와 비밀번호를 모두 입력해 주세요.");
    return;
  }

  const 계정 = (typeof 관리자명단 === "undefined" ? [] : 관리자명단).find(function (사람) {
    return 사람.아이디 === 입력아이디;
  });
  const 버튼 = document.querySelector("#admin-login-form button[type='submit']");
  if (!계정 || typeof adminLogin !== "function") {
    관리자오류보여주기("관리자 정보가 맞지 않아요.");
    return;
  }
  if (버튼) {
    버튼.disabled = true;
  }
  adminLogin(입력비밀번호).then(function (맞음) {
    if (!맞음) {
      관리자오류보여주기("관리자 정보가 맞지 않아요.");
      return;
    }
    sessionStorage.setItem(로그인저장키, JSON.stringify({
      역할: "관리자",
      아이디: 계정.아이디
    }));
    window.location.replace("admin.html");
  }).catch(function () {
    관리자오류보여주기(typeof 관리자연결문구 === "string" ? 관리자연결문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  }).then(function () {
    if (버튼) {
      버튼.disabled = false;
    }
  });
}

function 관리자안내복원() {
  const 글 = sessionStorage.getItem("행정사_관리자안내");
  if (!글) {
    return;
  }
  sessionStorage.removeItem("행정사_관리자안내");
  if (typeof 역할보여주기 === "function") {
    역할보여주기("관리자");
  }
  관리자오류보여주기(글);
}

function 관리자오류보여주기(문구) {
  const 안내 = document.getElementById("admin-login-message");
  안내.textContent = 문구;
}

function 로그인오류보여주기(문구) {
  const 안내 = document.getElementById("login-message");
  안내.textContent = 문구;
}

// 학생 로그인이 된 뒤에만 연다. 바깥을 눌러도 닫히지 않는다.
let 처리방침열림 = false;

function 처리방침보여주기() {
  처리방침열림 = true;
  let 창 = document.getElementById("privacy-modal");
  if (!창) {
    창 = 처리방침만들기();
    document.body.appendChild(창);
  }
  창.hidden = false;
  const 동의 = document.getElementById("privacy-agree");
  if (동의) {
    동의.focus();
  }
}

function 처리방침만들기() {
  const 배경 = document.createElement("div");
  배경.id = "privacy-modal";
  배경.className = "privacy-modal";
  배경.setAttribute("role", "dialog");
  배경.setAttribute("aria-modal", "true");
  배경.setAttribute("aria-labelledby", "privacy-title");

  const 카드 = document.createElement("section");
  카드.className = "privacy-card";

  const 제목 = document.createElement("h2");
  제목.id = "privacy-title";
  제목.textContent = "[행정사] 개인정보 처리방침";

  const 운영 = document.createElement("p");
  운영.className = "privacy-operator";
  운영.textContent = "운영자: 가천대학교 행정학과 학생회";

  const 본문 = document.createElement("div");
  본문.className = "privacy-body";
  const 조항 = typeof PRIVACY_POLICY === "undefined" ? [] : PRIVACY_POLICY;
  조항.forEach(function (조) {
    const 소제목 = document.createElement("h3");
    소제목.textContent = 조.title || "";
    본문.appendChild(소제목);
    (조.paragraphs || []).forEach(function (문단) {
      const 글 = document.createElement("p");
      글.textContent = 문단;
      본문.appendChild(글);
    });
  });

  const 안내 = document.createElement("p");
  안내.className = "privacy-note";
  안내.textContent = "내용을 확인하고 동의해야 행정사를 이용할 수 있어요.";

  const 버튼줄 = document.createElement("div");
  버튼줄.className = "privacy-actions";

  const 거절 = document.createElement("button");
  거절.type = "button";
  거절.className = "ghost-button";
  거절.textContent = "동의하지 않음";
  거절.addEventListener("click", 처리방침거절);

  const 동의 = document.createElement("button");
  동의.id = "privacy-agree";
  동의.type = "button";
  동의.className = "primary-button";
  동의.textContent = "동의합니다";
  동의.addEventListener("click", 처리방침동의);

  버튼줄.append(거절, 동의);
  카드.append(제목, 운영, 본문, 안내, 버튼줄);
  배경.appendChild(카드);
  return 배경;
}

function 처리방침동의() {
  sessionStorage.setItem("privacyAgreed", "yes");
  window.location.replace("home.html");
}

function 처리방침거절() {
  sessionStorage.removeItem(로그인저장키);
  처리방침열림 = false;
  const 창 = document.getElementById("privacy-modal");
  if (창) {
    창.hidden = true;
  }
  로그인오류보여주기("개인정보 처리방침에 동의해야 이용할 수 있어요.");
  const 버튼 = document.querySelector("#login-form button[type='submit']");
  if (버튼) {
    버튼.disabled = false;
  }
}

// ----- 임시 홈 화면 -----

function 홈화면준비() {
  // 관리자가 학생 첫 화면에 들어오면 관리자 화면으로 돌려보낸다.
  if (!학생화면지키기()) {
    return;
  }
  const 학생 = 로그인한학생가져오기();

  // 카드와 내 정보 글은 home.js가 채운다. 로그인 확인은 여기서 맡는다.
  if (typeof 메인화면채우기 === "function") {
    메인화면채우기(학생);
  }

  document.getElementById("home").hidden = false;
}

// 오른쪽 끝에 "닉네임님"을 넣고, 로그아웃 버튼을 기존 동작에 연결한다.
function 상단바준비() {
  const 학생 = 로그인한학생가져오기();
  const 이름칸 = document.getElementById("topbar-name");
  if (이름칸 && 학생) {
    이름칸.textContent = 학생.닉네임 + "님";
  }
  // 로그인 기록의 닉네임은 처음 명단 값이다. 프로필에서 바꾼 이름으로 맞춘다.
  상단닉네임맞추기(학생);

  const 로그아웃 = document.getElementById("logout-button");
  if (!로그아웃) {
    return;
  }

  로그아웃.addEventListener("click", function () {
    sessionStorage.removeItem(로그인저장키);
    if (typeof adminLogout === "function") {
      adminLogout();
    }
    window.location.replace("index.html");
  });
}

// 저장된 프로필 닉네임으로 오른쪽 위 "OOO님"과 이 탭의 로그인 기록을 맞춘다.
function 상단닉네임맞추기(학생) {
  if (!학생 || typeof getProfile !== "function" || typeof 공개아이디확보 !== "function") {
    return;
  }
  const 공개아이디 = 공개아이디확보(학생);
  if (!공개아이디) {
    return;
  }
  getProfile(공개아이디).then(function (프로필) {
    if (!프로필 || !프로필.닉네임) {
      return;
    }
    상단닉네임표시(프로필.닉네임);
  }).catch(function () {
    // 프로필을 못 받아도 지금 보이는 이름은 그대로 둔다.
  });
}

function 상단닉네임표시(닉네임) {
  const 이름 = String(닉네임 || "").trim();
  if (!이름) {
    return;
  }
  const 이름칸 = document.getElementById("topbar-name");
  if (이름칸) {
    이름칸.textContent = 이름 + "님";
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생 || 학생.닉네임 === 이름) {
    return;
  }
  학생.닉네임 = 이름;
  sessionStorage.setItem(로그인저장키, JSON.stringify(학생));
}

function 로그인원본() {
  const 저장된글 = sessionStorage.getItem(로그인저장키);
  if (!저장된글) {
    return null;
  }
  try {
    const 값 = JSON.parse(저장된글);
    if (!값 || typeof 값 !== "object") {
      return null;
    }
    return 값;
  } catch (오류) {
    return null;
  }
}

// 학생 화면의 문지기. 관리자면 관리자 첫 화면으로, 아무도 아니면 로그인으로 보낸다.
function 관리자비번있음() {
  return typeof getAdminPass === "function" && !!getAdminPass();
}

function 학생화면지키기() {
  if (로그인한학생가져오기()) {
    return true;
  }
  window.location.replace(로그인한관리자가져오기() && 관리자비번있음() ? "admin.html" : "index.html");
  return false;
}

// 관리자 화면의 문지기. 저장된 비밀번호가 없으면 로그인 화면으로 보낸다.
function 관리자화면지키기() {
  if (로그인한관리자가져오기() && 관리자비번있음()) {
    return true;
  }
  if (로그인한학생가져오기()) {
    window.location.replace("home.html");
    return false;
  }
  window.location.replace("index.html");
  return false;
}

function 로그인한관리자가져오기() {
  const 값 = 로그인원본();
  if (!값 || 값.역할 !== "관리자") {
    return null;
  }
  const 아이디 = typeof 값.아이디 === "string" ? 값.아이디.trim() : "";
  if (!아이디) {
    return null;
  }
  return {
    역할: "관리자",
    아이디: 아이디
  };
}

function 로그인한학생가져오기() {
  const 학생 = 로그인원본();
  if (!학생 || 학생.역할 === "관리자") {
    return null;
  }

  const 학년 = Number(학생.학년);
  const 이름 = typeof 학생.이름 === "string" ? 학생.이름.trim() : "";
  const 닉네임 = typeof 학생.닉네임 === "string" ? 학생.닉네임.trim() : "";

  // 닉네임이 없는 예전 기록은 다시 로그인하게 한다.
  // 역할이 없는 예전 학생 기록은 학생으로 본다.
  if (!이름 || !닉네임 || ![1, 2, 3, 4].includes(학년)) {
    return null;
  }

  return {
    역할: "학생",
    학번: 학생.학번,
    이름: 이름,
    학년: 학년,
    닉네임: 닉네임
  };
}
