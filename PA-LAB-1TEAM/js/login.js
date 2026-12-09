// 로그인과 메인 화면이 같이 쓰는 스크립트
// index.html 에서는 학생·관리자 로그인을 확인하고,
// 학생 화면은 학생만, 관리자 화면은 관리자만 들어온다.

// 로그인한 사람을 이 브라우저 탭에만 기억한다.
// 학생인지 관리자인지를 함께 넣고, 탭을 닫으면 사라진다.
// 생년월일과 관리자 비밀번호는 저장하지 않는다.
const 로그인저장키 = "행정사_로그인학생";

// 화면이 준비되면, 지금 열린 페이지에 맞는 일만 한다.
document.addEventListener("DOMContentLoaded", function () {
  const 로그인폼 = document.getElementById("login-form");
  const 홈화면 = document.getElementById("home");

  // 상단 바의 닉네임과 로그아웃은 홈, 내 정보, 수정 화면이 같이 쓴다.
  상단바준비();

  if (로그인폼) {
    로그인화면준비(로그인폼);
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

  // 정지 기간이 남은 계정은 들어오지 못한다. 사유는 보여 주지 않는다.
  const 정지 = typeof 정지정보 === "function" ? 정지정보(학생.공개아이디) : null;
  if (정지) {
    로그인오류보여주기(정지로그인안내(정지));
    return;
  }

  // 생년월일은 비밀번호이므로 저장하지 않는다.
  // 메인 화면에 필요한 닉네임·학년과, 누구인지 구분할 학번·이름, 역할만 남긴다.
  const 기억할정보 = {
    역할: "학생",
    학번: 학생.학번,
    이름: 학생.이름,
    학년: 학생.학년,
    닉네임: 학생.닉네임
  };

  sessionStorage.setItem(로그인저장키, JSON.stringify(기억할정보));
  window.location.replace("home.html");
}

function 관리자로그인시도(아이디, 비밀번호) {
  const 입력아이디 = 아이디.trim();
  const 입력비밀번호 = 비밀번호.trim();
  if (입력아이디 === "" || 입력비밀번호 === "") {
    관리자오류보여주기("아이디와 비밀번호를 모두 입력해 주세요.");
    return;
  }

  // 아이디만 있는 경우와 비밀번호만 틀린 경우를 구분해서 말하지 않는다.
  const 관리자 = (typeof 관리자명단 === "undefined" ? [] : 관리자명단).find(function (계정) {
    return 계정.아이디 === 입력아이디 && 계정.비밀번호 === 입력비밀번호;
  });

  if (!관리자) {
    관리자오류보여주기("아이디 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.");
    return;
  }

  sessionStorage.setItem(로그인저장키, JSON.stringify({
    역할: "관리자",
    아이디: 관리자.아이디
  }));
  window.location.replace("admin.html");
}

function 관리자오류보여주기(문구) {
  const 안내 = document.getElementById("admin-login-message");
  안내.textContent = 문구;
}

function 로그인오류보여주기(문구) {
  const 안내 = document.getElementById("login-message");
  안내.textContent = 문구;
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

  const 로그아웃 = document.getElementById("logout-button");
  if (!로그아웃) {
    return;
  }

  로그아웃.addEventListener("click", function () {
    sessionStorage.removeItem(로그인저장키);
    window.location.replace("index.html");
  });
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
function 학생화면지키기() {
  if (로그인한학생가져오기()) {
    return true;
  }
  window.location.replace(로그인한관리자가져오기() ? "admin.html" : "index.html");
  return false;
}

// 관리자 화면의 문지기. 학생이면 학생 첫 화면으로 돌려보낸다.
function 관리자화면지키기() {
  if (로그인한관리자가져오기()) {
    return true;
  }
  window.location.replace(로그인한학생가져오기() ? "home.html" : "index.html");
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
