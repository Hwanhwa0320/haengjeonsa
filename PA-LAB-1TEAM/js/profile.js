// 내 프로필 또는 다른 학생의 프로필을 보여 준다.
// 주소에 id가 있으면 그 공개아이디의 학생, 없으면 로그인한 학생이다.
// 학번과 생년월일은 주소와 화면에 넣지 않는다.

document.addEventListener("DOMContentLoaded", function () {
  if (!학생화면지키기()) {
    return;
  }
  const 나 = 로그인한학생가져오기();

  const 화면 = document.getElementById("profile-page");
  const 영역 = document.getElementById("profile-view");
  const 공개아이디 = new URLSearchParams(window.location.search).get("id");
  const 대상 = 공개아이디 ? 공개아이디로찾기(공개아이디) : 학번으로찾기(나.학번);

  if (!대상) {
    document.title = "행정사";
    영역.appendChild(없는학생());
    화면.hidden = false;
    return;
  }

  const 내프로필인가 = 대상.학번 === 나.학번;
  if (!내프로필인가 && typeof 정지중인가 === "function" && 정지중인가(대상.공개아이디)) {
    document.title = "행정사";
    영역.appendChild(볼수없는프로필());
    화면.hidden = false;
    return;
  }

  getProfile(대상.공개아이디).then(function (프로필) {
    const 자료 = 카드자료(대상, 프로필);
    document.title = (내프로필인가 ? "내 정보" : 자료.닉네임) + " | 행정사";
    const 도구 = document.getElementById("profile-toolbar");
    도구.hidden = false;
    if (!내프로필인가) {
      document.getElementById("profile-edit-link").hidden = true;
    }
    const 카드 = 프로필카드만들기(자료);
    if (!내프로필인가) {
      카드.appendChild(프로필버튼(나, 대상));
      카드.appendChild(신고버튼(대상.공개아이디));
    }
    영역.appendChild(카드);
    화면.hidden = false;
  }).catch(function () {
    document.title = "행정사";
    영역.appendChild(불러오기실패());
    화면.hidden = false;
  });
});

function 학번으로찾기(학번) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  return 명단.find(function (사람) {
    return 사람.학번 === 학번;
  }) || null;
}

function 카드자료(사람, 원본) {
  return {
    닉네임: 원본.닉네임 || 사람.닉네임,
    소개: 원본.소개,
    참여상태: 원본.참여상태,
    학과: "행정학과",
    학년: 사람.학년,
    강점: 원본.강점,
    성격: 원본.성격,
    요일: 원본.요일,
    시간: 원본.시간,
    활동방식: 원본.활동방식,
    연락수단: 원본.연락수단,
    연락스타일: 원본.연락스타일,
    AI: 원본.AI,
    관심분야: 원본.관심분야,
    활동목적: 원본.활동목적,
    준비공모전: 공모전이름들(원본.준비공모전)
  };
}

function 공모전이름들(아이디들) {
  const 목록 = 보이는공모전목록();
  return (아이디들 || []).map(function (아이디) {
    const 공고 = 목록.find(function (항목) {
      return 항목.id === 아이디;
    });
    return 공고 ? 공고.이름 : "";
  }).filter(Boolean);
}

function 프로필버튼(나, 대상) {
  const 줄 = document.createElement("div");
  줄.className = "profile-actions";

  const 채팅 = document.createElement("a");
  채팅.className = "primary-button";
  채팅.href = "home.html?chat=" + encodeURIComponent(대상.공개아이디);
  채팅.textContent = "채팅하기";

  const 찜 = document.createElement("button");
  찜.type = "button";
  찜.className = "ghost-button";
  찜버튼글(찜, 찜했나(나.학번, 대상.공개아이디));
  찜.addEventListener("click", function () {
    const 켜짐 = 찜토글(나.학번, 대상.공개아이디);
    찜버튼글(찜, 켜짐);
  });

  줄.append(채팅, 찜);
  return 줄;
}

function 찜버튼글(버튼, 켜짐) {
  버튼.textContent = 켜짐 ? "♥ 찜했어요" : "♡ 찜하기";
  버튼.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
}

function 신고버튼(공개아이디) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "report-text";
  버튼.textContent = "신고하기";
  버튼.addEventListener("click", function () {
    if (typeof 신고창열기 === "function") {
      신고창열기(공개아이디);
    }
  });
  return 버튼;
}

function 볼수없는프로필() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "볼 수 없는 프로필이에요";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button profile-link";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}

function 불러오기실패() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = 프로필연결문구;
  상자.appendChild(안내);
  return 상자;
}

function 없는학생() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "학생을 찾을 수 없어요";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button profile-link";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}
