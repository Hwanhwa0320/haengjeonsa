// 내가 찜한 학생만 보여 준다. 저장은 like-store.js가 Supabase에 한다.
// 누가 나를 찜했는지는 만들지 않는다.

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("like-list")) {
    return;
  }
  찜목록그리기();
});

function 보이는학생(공개아이디) {
  return !!공개아이디;
}

let 찜그리기번호 = 0;

function 찜목록그리기() {
  const 칸 = document.getElementById("like-list");
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  const 내아이디 = 학생 && typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!칸 || !내아이디) {
    return;
  }
  const 번호 = ++찜그리기번호;
  칸.textContent = "";
  if (typeof getMyLikes !== "function") {
    칸.appendChild(찜안내(찜연결문구));
    return;
  }
  const 차단일 = typeof getBlockedIds === "function"
    ? getBlockedIds(내아이디)
    : Promise.reject(new Error("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."));
  Promise.all([getMyLikes(내아이디), 차단일]).then(function (결과) {
    if (번호 !== 찜그리기번호 || !칸) {
      return;
    }
    const 차단 = 결과[1];
    const 목록 = (결과[0] || []).filter(function (아이디) {
      return 보이는학생(아이디) && 차단 && !차단.has(아이디);
    }).slice(0, 5);
    if (목록.length === 0) {
      칸.textContent = "";
      칸.appendChild(찜안내("아직 찜한 학생이 없어요", "like-empty"));
      return;
    }
    return getProfiles(목록).then(function (맵) {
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
    });
  }).catch(function () {
    if (번호 !== 찜그리기번호 || !칸) {
      return;
    }
    칸.textContent = "";
    칸.appendChild(찜안내(typeof 찜연결문구 === "string" ? 찜연결문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."));
    const 다시 = document.createElement("button");
    다시.type = "button";
    다시.className = "ghost-button block-retry";
    다시.textContent = "다시 시도";
    다시.addEventListener("click", 찜목록그리기);
    칸.appendChild(다시);
  });
}

function 찜안내(글, 클래스) {
  const 안내 = document.createElement("p");
  안내.className = 클래스 || "like-empty";
  안내.textContent = 글;
  return 안내;
}

// 예전에는 이 브라우저의 localStorage("행정사_찜")에 학번별로 저장했다.
// 이제 쓰지 않는다. 어느 기기에서 보든 같게 하려고 Supabase만 쓴다.
// function 찜전체() { return JSON.parse(localStorage.getItem("행정사_찜") || "{}"); }
// function 찜목록(학번) { return 찜전체()[학번] || []; }
// function 찜했나(학번, 공개아이디) { return 찜목록(학번).indexOf(공개아이디) !== -1; }
// function 찜토글(학번, 공개아이디) { localStorage.setItem("행정사_찜", ...); }
