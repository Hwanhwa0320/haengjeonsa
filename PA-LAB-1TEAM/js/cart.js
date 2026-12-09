// 내 장바구니.
// 로그인한 학생의 학번으로만 저장하고, 다른 학생이 담은 목록은 화면에 꺼내지 않는다.
// 홈, 상세, 내 정보, 수정 화면이 이 파일을 같이 쓴다.

const 장바구니저장키 = "행정사_장바구니";

document.addEventListener("DOMContentLoaded", function () {
  if (!document.querySelector(".topbar")) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생 || !학생.학번) {
    return;
  }

  아이콘넣기();
  패널준비();
  개수표시();
});

// 상세 화면의 오른쪽 위 빈 자리에 담기 버튼을 붙인다.
function 장바구니버튼연결(자리, 공모전) {
  if (!자리 || !공모전) {
    return;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "cart-add";
  버튼.dataset.id = 공모전.id;
  자리.appendChild(버튼);
  상세버튼그리기(버튼, 공모전);

  버튼.addEventListener("click", function () {
    if (버튼.disabled) {
      return;
    }
    const 있었음 = 담겼는지(공모전.id);
    담기토글(공모전.id);
    알림(있었음 ? "장바구니에서 뺐어요" : "장바구니에 담았어요");
  });
}

function 상세버튼그리기(버튼, 공모전) {
  const 상태 = 접수상태(공모전, new Date());
  버튼.classList.remove("is-saved", "is-closed");
  버튼.disabled = false;

  if (상태 === "마감") {
    버튼.disabled = true;
    버튼.classList.add("is-closed");
    버튼.textContent = "마감된 공고예요";
    return;
  }

  if (담겼는지(공모전.id)) {
    버튼.classList.add("is-saved");
    버튼.textContent = "✓ 담았어요";
    return;
  }

  버튼.textContent = "🛒 장바구니에 담기";
}

function 상세버튼갱신() {
  const 버튼 = document.querySelector(".cart-add");
  if (!버튼) {
    return;
  }
  const 공모전 = 공모전찾기(버튼.dataset.id);
  if (공모전) {
    상세버튼그리기(버튼, 공모전);
  }
}

function 아이콘넣기() {
  const 묶음 = document.querySelector(".topbar-user");
  if (!묶음 || 묶음.querySelector(".cart-icon")) {
    return;
  }

  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "cart-icon";
  버튼.setAttribute("aria-label", "장바구니");
  버튼.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 8h11l-1 11h-9l-1-11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg>';

  const 숫자 = document.createElement("span");
  숫자.className = "cart-count";
  숫자.hidden = true;
  버튼.appendChild(숫자);
  버튼.addEventListener("click", 패널열기);

  const 이름 = document.getElementById("topbar-name");
  묶음.insertBefore(버튼, 이름 || 묶음.firstChild);
}

function 패널준비() {
  const 배경 = document.createElement("div");
  배경.className = "cart-backdrop";
  배경.addEventListener("click", 패널닫기);

  const 패널 = document.createElement("aside");
  패널.className = "cart-panel";
  패널.setAttribute("aria-label", "내 장바구니");

  const 머리 = document.createElement("div");
  머리.className = "cart-head";
  const 제목 = document.createElement("h2");
  제목.textContent = "내 장바구니";
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "cart-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "×";
  닫기.addEventListener("click", 패널닫기);
  머리.append(제목, 닫기);

  const 목록 = document.createElement("div");
  목록.className = "cart-list";

  패널.append(머리, 목록);
  document.body.append(배경, 패널);
}

function 패널열기() {
  if (typeof 대화창닫기 === "function") {
    대화창닫기();
  }
  패널목록그리기();
  document.querySelector(".cart-backdrop").classList.add("is-open");
  document.querySelector(".cart-panel").classList.add("is-open");
  document.body.classList.add("cart-open");
}

function 패널닫기() {
  const 배경 = document.querySelector(".cart-backdrop");
  const 패널 = document.querySelector(".cart-panel");
  if (배경) {
    배경.classList.remove("is-open");
  }
  if (패널) {
    패널.classList.remove("is-open");
  }
  document.body.classList.remove("cart-open");
}

function 패널목록그리기() {
  const 목록칸 = document.querySelector(".cart-list");
  if (!목록칸) {
    return;
  }
  목록칸.textContent = "";

  const 담은목록 = 정렬된목록();
  if (담은목록.length === 0) {
    목록칸.appendChild(빈장바구니());
    return;
  }

  const 지금 = new Date();
  담은목록.forEach(function (공모전) {
    목록칸.appendChild(장바구니항목(공모전, 지금));
  });
}

function 빈장바구니() {
  const 상자 = document.createElement("div");
  상자.className = "cart-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "아직 담은 공고가 없어요";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button";
  버튼.href = "home.html";
  버튼.textContent = "공고 보러 가기";
  상자.append(안내, 버튼);
  return 상자;
}

function 장바구니항목(공모전, 지금) {
  const 상태 = 접수상태(공모전, 지금);
  const 줄 = document.createElement("div");
  줄.className = "cart-item" + (상태 === "마감" ? " is-closed" : "");

  const 링크 = document.createElement("a");
  링크.className = "cart-item-link";
  링크.href = "contest.html?id=" + 공모전.id;

  const 그림 = document.createElement("img");
  그림.className = "cart-thumb";
  그림.alt = "";
  그림.src = 공모전.이미지;
  그림.addEventListener("error", function () {
    그림.remove();
  });

  const 글 = document.createElement("div");
  글.className = "cart-item-text";
  const 이름 = document.createElement("p");
  이름.className = "cart-item-name";
  이름.textContent = 공모전.이름;

  const 상태줄 = document.createElement("div");
  상태줄.className = "contest-status-row";
  const 배지 = document.createElement("p");
  배지.className = "contest-status " + 상태클래스(상태);
  배지.textContent = 상태;
  상태줄.appendChild(배지);
  if (상태 === "접수 중") {
    const 남은날 = document.createElement("p");
    남은날.className = "contest-dday";
    남은날.textContent = 디데이(new Date(공모전.마감), 지금);
    상태줄.appendChild(남은날);
  }
  글.append(이름, 상태줄);
  링크.append(그림, 글);

  const 빼기 = document.createElement("button");
  빼기.type = "button";
  빼기.className = "cart-remove";
  빼기.textContent = "빼기";
  빼기.addEventListener("click", function () {
    담기토글(공모전.id);
    알림("장바구니에서 뺐어요");
  });

  줄.append(링크, 빼기);
  return 줄;
}

// 접수 중인 공고는 마감이 가까운 순. 마감된 공고는 맨 아래.
function 정렬된목록() {
  const 지금 = new Date();
  return 내목록()
    .map(공모전찾기)
    .filter(function (공모전) {
      return 공모전;
    })
    .sort(function (가, 나) {
      const 마감가 = 접수상태(가, 지금) === "마감" ? 1 : 0;
      const 마감나 = 접수상태(나, 지금) === "마감" ? 1 : 0;
      if (마감가 !== 마감나) {
        return 마감가 - 마감나;
      }
      // 아직 열린 공고는 마감이 가까운 순. 이미 마감된 공고는 최근에 끝난 순.
      if (마감가 === 1) {
        return new Date(나.마감) - new Date(가.마감);
      }
      return new Date(가.마감) - new Date(나.마감);
    });
}

function 공모전찾기(아이디) {
  const 목록 = 보이는공모전목록();
  return 목록.find(function (공모전) {
    return 공모전.id === 아이디;
  }) || null;
}

function 담기토글(아이디) {
  const 목록 = 내목록();
  const 위치 = 목록.indexOf(아이디);
  if (위치 === -1) {
    목록.push(아이디);
  } else {
    목록.splice(위치, 1);
  }
  내목록저장(목록);
  개수표시();
  패널목록그리기();
  상세버튼갱신();
}

function 담겼는지(아이디) {
  return 내목록().indexOf(아이디) !== -1;
}

function 개수표시() {
  const 숫자 = document.querySelector(".cart-count");
  if (!숫자) {
    return;
  }
  const 수 = 내목록().length;
  숫자.hidden = 수 === 0;
  숫자.textContent = String(수);
}

function 알림(문구) {
  let 박스 = document.getElementById("cart-toast");
  if (!박스) {
    박스 = document.createElement("p");
    박스.id = "cart-toast";
    박스.className = "cart-toast";
    박스.setAttribute("role", "status");
    document.body.appendChild(박스);
  }
  박스.textContent = 문구;
  박스.hidden = false;
  clearTimeout(알림.타이머);
  알림.타이머 = setTimeout(function () {
    박스.hidden = true;
  }, 2000);
}

// 이 브라우저에 학번별로 담아 둔 공고 id만 다룬다.
function 장바구니전체() {
  try {
    const 값 = JSON.parse(localStorage.getItem(장바구니저장키) || "{}");
    if (!값 || typeof 값 !== "object" || Array.isArray(값)) {
      return {};
    }
    return 값;
  } catch (오류) {
    return {};
  }
}

// 직접 저장한 목록이 있으면 그걸 쓰고, 없으면 data/carts.js의 시연 목록을 쓴다.
// 화면의 내 장바구니는 내목록()만 보므로, 다른 학생이 담은 공고는 나오지 않는다.
function 담긴공모전(학번) {
  const 전체 = 장바구니전체();
  if (Object.prototype.hasOwnProperty.call(전체, 학번)) {
    const 저장 = 전체[학번];
    return Array.isArray(저장) ? 저장.filter(function (아이디) {
      return typeof 아이디 === "string" && 아이디;
    }) : [];
  }
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 사람 = 명단.find(function (학생) {
    return 학생.학번 === 학번;
  });
  const 시드 = 사람 && typeof 가짜장바구니 !== "undefined" ? 가짜장바구니[사람.공개아이디] : null;
  return Array.isArray(시드) ? 시드.slice() : [];
}

function 내목록() {
  const 학생 = 로그인한학생가져오기();
  if (!학생 || !학생.학번) {
    return [];
  }
  const 목록 = 장바구니전체()[학생.학번];
  if (!Array.isArray(목록)) {
    return [];
  }
  return 목록.filter(function (아이디) {
    return typeof 아이디 === "string" && 아이디;
  });
}

function 내목록저장(목록) {
  const 학생 = 로그인한학생가져오기();
  if (!학생 || !학생.학번) {
    return;
  }
  const 전체 = 장바구니전체();
  전체[학생.학번] = 목록;
  localStorage.setItem(장바구니저장키, JSON.stringify(전체));
}
