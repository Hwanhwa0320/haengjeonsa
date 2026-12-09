// 내가 찜한 학생만 이 브라우저에 저장한다.
// 키는 내 학번이고, 값은 상대의 공개아이디다. 누가 나를 찜했는지는 만들지 않는다.

const 찜저장키 = "행정사_찜";

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("like-list")) {
    return;
  }
  찜목록그리기();
  window.addEventListener("storage", function (이벤트) {
    if (이벤트.key === 찜저장키 || 이벤트.key === "행정사_정지") {
      찜목록그리기();
    }
  });
});

function 찜전체() {
  try {
    const 값 = JSON.parse(localStorage.getItem(찜저장키) || "{}");
    if (!값 || typeof 값 !== "object" || Array.isArray(값)) {
      return {};
    }
    return 값;
  } catch (오류) {
    return {};
  }
}

function 찜목록(학번) {
  const 목록 = 찜전체()[학번];
  if (!Array.isArray(목록)) {
    return [];
  }
  return 목록.filter(function (아이디) {
    return typeof 아이디 === "string" && 아이디;
  });
}

function 보이는학생(공개아이디) {
  return typeof 정지중인가 !== "function" || !정지중인가(공개아이디);
}

function 찜했나(학번, 공개아이디) {
  return 찜목록(학번).indexOf(공개아이디) !== -1;
}

function 찜토글(학번, 공개아이디) {
  const 전체 = 찜전체();
  const 목록 = 찜목록(학번).filter(function (아이디) {
    return 아이디 !== 공개아이디;
  });
  if (!찜했나(학번, 공개아이디)) {
    목록.unshift(공개아이디);
  }
  전체[학번] = 목록;
  localStorage.setItem(찜저장키, JSON.stringify(전체));
  return 찜했나(학번, 공개아이디);
}

let 찜그리기번호 = 0;

function 찜목록그리기() {
  const 칸 = document.getElementById("like-list");
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  if (!칸 || !학생) {
    return;
  }
  const 번호 = ++찜그리기번호;
  칸.textContent = "";
  const 목록 = 찜목록(학생.학번).filter(보이는학생).slice(0, 5);
  if (목록.length === 0) {
    const 없음 = document.createElement("p");
    없음.className = "like-empty";
    없음.textContent = "아직 찜한 학생이 없어요";
    칸.appendChild(없음);
    return;
  }
  getProfiles(목록).then(function (맵) {
    if (번호 !== 찜그리기번호 || !칸) {
      return;
    }
    칸.textContent = "";
    목록.forEach(function (공개아이디) {
      const 사람 = 공개아이디로찾기(공개아이디);
      const 자료 = 맵[공개아이디];
      if (!사람 || !자료) {
        return;
      }
      const 줄 = document.createElement("a");
      줄.className = "like-row";
      줄.href = "profile.html?id=" + encodeURIComponent(공개아이디);
      const 이름 = document.createElement("span");
      이름.className = "like-name";
      이름.textContent = 자료.닉네임 || 사람.닉네임;
      const 소개 = document.createElement("span");
      소개.className = "like-intro";
      소개.textContent = 자료.소개 || "한 줄 소개가 없어요";
      줄.append(이름, 소개);
      칸.appendChild(줄);
    });
  }).catch(function () {
    if (번호 !== 찜그리기번호 || !칸) {
      return;
    }
    칸.textContent = "";
    const 안내 = document.createElement("p");
    안내.className = "like-empty";
    안내.textContent = 프로필연결문구;
    칸.appendChild(안내);
  });
}
