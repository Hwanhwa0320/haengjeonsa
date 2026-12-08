// 로그인과 메인 화면이 같이 쓰는 스크립트
// index.html 에서는 학번·비밀번호를 확인하고,
// home.html 에서는 저장된 학생이 있는지만 살펴본 뒤 로그아웃을 붙인다.

// 로그인한 학생을 이 브라우저 탭에만 기억한다.
// 탭을 닫으면 사라지고, 다른 사람에게 서버로 전송하지 않는다.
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

  // 생년월일은 비밀번호이므로 저장하지 않는다.
  // 메인 화면에 필요한 닉네임·학년과, 누구인지 구분할 학번·이름만 남긴다.
  const 기억할정보 = {
    학번: 학생.학번,
    이름: 학생.이름,
    학년: 학생.학년,
    닉네임: 학생.닉네임
  };

  sessionStorage.setItem(로그인저장키, JSON.stringify(기억할정보));
  window.location.replace("home.html");
}

function 로그인오류보여주기(문구) {
  const 안내 = document.getElementById("login-message");
  안내.textContent = 문구;
}

// ----- 임시 홈 화면 -----

function 홈화면준비() {
  const 학생 = 로그인한학생가져오기();

  // 로그인 기록이 없거나 깨져 있으면 로그인 화면으로 돌려보낸다.
  if (!학생) {
    window.location.replace("index.html");
    return;
  }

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

function 로그인한학생가져오기() {
  const 저장된글 = sessionStorage.getItem(로그인저장키);
  if (!저장된글) {
    return null;
  }

  try {
    const 학생 = JSON.parse(저장된글);
    const 학년 = Number(학생 && 학생.학년);
    const 이름 = 학생 && typeof 학생.이름 === "string" ? 학생.이름.trim() : "";
    const 닉네임 = 학생 && typeof 학생.닉네임 === "string" ? 학생.닉네임.trim() : "";

    // 닉네임이 없는 예전 기록은 다시 로그인하게 한다.
    if (!이름 || !닉네임 || ![1, 2, 3, 4].includes(학년)) {
      return null;
    }

    return {
      학번: 학생.학번,
      이름: 이름,
      학년: 학년,
      닉네임: 닉네임
    };
  } catch (오류) {
    // 저장된 글이 깨져 있으면 로그인하지 않은 것으로 본다.
    return null;
  }
}
