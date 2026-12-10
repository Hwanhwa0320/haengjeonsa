// 내 장바구니 화면.
// 담기·빼기·목록은 cart-store.js가 Supabase에 맡긴다.
// 학번은 서버로 보내지 않고, 공개용 아이디만 쓴다.

let 담긴아이디 = [];
let 장바구니준비됨 = false;
let 장바구니오류 = false;
let 내장바구니아이디 = "";

document.addEventListener("DOMContentLoaded", function () {
  if (!document.querySelector(".topbar")) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  내장바구니아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!내장바구니아이디) {
    return;
  }

  아이콘넣기();
  패널준비();
  장바구니불러오기();
});

function 장바구니불러오기() {
  if (typeof getMyCart !== "function") {
    장바구니오류 = true;
    장바구니준비됨 = true;
    화면갱신();
    return;
  }
  const 공모전일 = typeof getAllContests === "function"
    ? getAllContests()
    : Promise.reject(new Error(장바구니연결글()));
  Promise.all([getMyCart(내장바구니아이디), 공모전일]).then(function (결과) {
    담긴아이디 = 결과[0] || [];
    장바구니오류 = false;
  }).catch(function () {
    담긴아이디 = [];
    장바구니오류 = true;
  }).then(function () {
    장바구니준비됨 = true;
    화면갱신();
  });
}

function 화면갱신() {
  개수표시();
  패널목록그리기();
  상세버튼갱신();
  카드담기글갱신();
}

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
    담거나빼기(공모전.id, 버튼, true);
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

  if (!장바구니준비됨) {
    버튼.disabled = true;
    버튼.textContent = "불러오는 중이에요";
    return;
  }

  if (장바구니오류) {
    버튼.disabled = true;
    버튼.textContent = "다시 시도해 주세요";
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
  담기오류표시(장바구니오류);
}

function 담기오류표시(보임) {
  const 자리 = document.querySelector(".cart-slot");
  if (!자리) {
    return;
  }
  let 안내 = document.getElementById("cart-load-error");
  if (!보임) {
    if (안내) {
      안내.remove();
    }
    return;
  }
  if (!안내) {
    안내 = document.createElement("p");
    안내.id = "cart-load-error";
    안내.className = "message";
    자리.appendChild(안내);
  }
  안내.textContent = 장바구니연결글();
}

function 장바구니연결글() {
  return typeof 장바구니연결문구 === "string"
    ? 장바구니연결문구
    : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
}

function 장바구니실패글() {
  return typeof 장바구니실패문구 === "string"
    ? 장바구니실패문구
    : "처리하지 못했어요. 다시 시도해 주세요.";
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
  버튼.appendChild(장바구니아이콘());

  const 숫자 = document.createElement("span");
  숫자.className = "cart-count";
  숫자.hidden = true;
  버튼.appendChild(숫자);
  버튼.addEventListener("click", 패널열기);

  const 이름 = document.getElementById("topbar-name");
  묶음.insertBefore(버튼, 이름 || 묶음.firstChild);
}

function 장바구니아이콘() {
  const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  그림.setAttribute("viewBox", "0 0 24 24");
  그림.setAttribute("aria-hidden", "true");
  그림.appendChild(아이콘선("M6.5 8h11l-1 11h-9l-1-11z", true));
  그림.appendChild(아이콘선("M9 8V6.5a3 3 0 0 1 6 0V8", false));
  return 그림;
}

function 아이콘선(모양, 모서리) {
  const 선 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  선.setAttribute("d", 모양);
  선.setAttribute("fill", "none");
  선.setAttribute("stroke", "currentColor");
  선.setAttribute("stroke-width", "1.8");
  선.setAttribute(모서리 ? "stroke-linejoin" : "stroke-linecap", 모서리 ? "round" : "round");
  return 선;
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

  if (!장바구니준비됨) {
    목록칸.appendChild(장바구니안내("불러오는 중이에요"));
    return;
  }
  if (장바구니오류) {
    목록칸.appendChild(장바구니안내(장바구니연결글()));
    return;
  }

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

function 장바구니안내(글) {
  const 상자 = document.createElement("div");
  상자.className = "cart-empty";
  const 안내 = document.createElement("p");
  안내.textContent = 글;
  상자.appendChild(안내);
  return 상자;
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

  const 동작 = document.createElement("div");
  동작.className = "cart-item-actions";

  const 매칭 = document.createElement(상태 === "마감" ? "button" : "a");
  매칭.className = "cart-match";
  매칭.textContent = "AI로 팀원 찾기";
  if (상태 === "마감") {
    매칭.type = "button";
    매칭.classList.add("is-dim");
    매칭.addEventListener("click", function () {
      알림("마감된 공모전이에요.");
    });
  } else {
    매칭.href = "matching.html?contest=" + encodeURIComponent(공모전.id);
  }

  const 빼기 = document.createElement("button");
  빼기.type = "button";
  빼기.className = "cart-remove";
  빼기.textContent = "빼기";
  빼기.addEventListener("click", function () {
    담거나빼기(공모전.id, 빼기, false);
  });

  동작.append(매칭, 빼기);
  줄.append(링크, 동작);
  return 줄;
}

// 접수 중인 공고는 마감이 가까운 순. 마감된 공고는 맨 아래.
// 이 화면에서 찾을 수 없는 공모전은 빼 둔다.
function 정렬된목록() {
  const 지금 = new Date();
  return 담긴아이디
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
      if (마감가 === 1) {
        return new Date(나.마감) - new Date(가.마감);
      }
      return new Date(가.마감) - new Date(나.마감);
    });
}

function 공모전찾기(아이디) {
  if (typeof 보이는공모전목록 !== "function") {
    return null;
  }
  const 목록 = 보이는공모전목록();
  return 목록.find(function (공모전) {
    return 공모전.id === 아이디;
  }) || null;
}

function 담거나빼기(아이디, 버튼, 담으면이동) {
  if (!장바구니준비됨 || 장바구니오류 || !내장바구니아이디) {
    알림(장바구니연결글());
    return;
  }
  if (버튼 && 버튼.disabled) {
    return;
  }
  const 있었음 = 담겼는지(아이디);
  if (!있었음 && 공모전마감담기(아이디)) {
    알림("마감된 공모전이에요.");
    return;
  }
  if (버튼) {
    버튼.disabled = true;
  }
  const 작업 = 있었음
    ? removeFromCart(내장바구니아이디, 아이디)
    : addToCart(내장바구니아이디, 아이디);
  작업.then(function () {
    if (있었음) {
      담긴아이디 = 담긴아이디.filter(function (값) {
        return 값 !== 아이디;
      });
    } else if (담긴아이디.indexOf(아이디) === -1) {
      담긴아이디.unshift(아이디);
    }
    화면갱신();
    if (!있었음 && 담으면이동) {
      window.location.href = "matching.html?contest=" + encodeURIComponent(아이디);
      return;
    }
    알림(있었음 ? "장바구니에서 뺐어요" : "장바구니에 담았어요");
  }).catch(function () {
    화면갱신();
    알림(장바구니실패글());
  }).then(function () {
    if (버튼 && document.body.contains(버튼)) {
      버튼.disabled = false;
    }
    상세버튼갱신();
    카드담기글갱신();
  });
}

function 카드담기글갱신() {
  document.querySelectorAll(".contest-save").forEach(function (버튼) {
    const 있음 = 담겼는지(버튼.dataset.id);
    버튼.textContent = 있음 ? "담았어요" : "담기";
    버튼.disabled = !장바구니준비됨 || 장바구니오류;
  });
}

function 담겼는지(아이디) {
  return 담긴아이디.indexOf(아이디) !== -1;
}

function 공모전마감담기(아이디) {
  const 공모전 = 공모전찾기(아이디);
  return !!(공모전 && typeof 접수상태 === "function" && 접수상태(공모전, new Date()) === "마감");
}

function 개수표시() {
  const 숫자 = document.querySelector(".cart-count");
  if (!숫자) {
    return;
  }
  const 수 = 장바구니준비됨 && !장바구니오류 ? 정렬된목록().length : 0;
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

// 예전에는 이 브라우저의 localStorage("행정사_장바구니")에 학번별로 저장했다.
// 시연 목록은 기록이 없을 때 data/carts.js를 그대로 보여 주기도 했다.
// 이제 쓰지 않는다. 어느 기기에서 보든 같게 하려고 Supabase만 쓴다.
// function 장바구니전체() { return JSON.parse(localStorage.getItem("행정사_장바구니") || "{}"); }
// function 담긴공모전(학번) { return 장바구니전체()[학번] || 가짜장바구니[공개아이디]; }
// function 내목록() { return 장바구니전체()[학번] || []; }
// function 내목록저장(목록) { localStorage.setItem("행정사_장바구니", ...); }
