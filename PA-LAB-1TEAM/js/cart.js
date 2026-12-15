// 내 장바구니 화면.
// 담기·빼기·목록은 cart-store.js가 Supabase에 맡긴다.
// 학번은 서버로 보내지 않고, 공개용 아이디만 쓴다.

let 담긴아이디 = [];
let 내팀공모전 = [];
let 장바구니준비됨 = false;
let 장바구니오류 = false;
let 내장바구니아이디 = "";

document.addEventListener("DOMContentLoaded", function () {
  if (!document.querySelector(".topbar, #cart-view")) {
    return;
  }
  const 학생 = 로그인한학생가져오기();
  내장바구니아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!내장바구니아이디) {
    return;
  }

  if (!document.getElementById("cart-view")) {
    아이콘넣기();
  }
  패널준비();
  장바구니불러오기();
  window.addEventListener("social:viewchange", function (이벤트) {
    if (이벤트.detail.view !== "cart") 패널닫기();
  });
});

function 장바구니불러오기() {
  장바구니준비됨 = false;
  화면갱신();
  if (typeof getMyCart !== "function") {
    장바구니오류 = true;
    장바구니준비됨 = true;
    화면갱신();
    return;
  }
  const 공모전일 = typeof getAllContests === "function"
    ? getAllContests()
    : Promise.reject(new Error(장바구니연결글()));
  const 팀일 = typeof getMyTeamContestIds === "function"
    ? getMyTeamContestIds(내장바구니아이디)
    : Promise.reject(new Error(장바구니연결글()));
  Promise.all([getMyCart(내장바구니아이디), 공모전일, 팀일]).then(function (결과) {
    담긴아이디 = 결과[0] || [];
    내팀공모전 = 결과[2] || [];
    장바구니오류 = false;
  }).catch(function () {
    담긴아이디 = [];
    내팀공모전 = [];
    장바구니오류 = true;
  }).then(function () {
    장바구니준비됨 = true;
    화면갱신();
    담은학생주소열기();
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
  const 페이지 = document.getElementById("cart-view");
  const 배경 = document.createElement("div");
  배경.className = "cart-backdrop";
  배경.addEventListener("click", 패널닫기);

  const 패널 = document.createElement("aside");
  패널.className = 페이지 ? "cart-inline" : "cart-panel";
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

  const 확인 = document.createElement("div");
  확인.id = "cart-remove-ask";
  확인.className = "cart-remove-ask";
  확인.hidden = true;
  const 확인글 = document.createElement("p");
  확인글.textContent = "참가 중인 공모전이에요. 빼면 진행 중인 공모전에서도 사라져요.";
  const 확인버튼 = document.createElement("div");
  확인버튼.className = "cart-remove-ask-actions";
  const 취소 = document.createElement("button");
  취소.type = "button";
  취소.className = "ghost-button";
  취소.textContent = "취소";
  취소.addEventListener("click", 빼기확인닫기);
  const 확정 = document.createElement("button");
  확정.type = "button";
  확정.id = "cart-remove-yes";
  확정.className = "primary-button";
  확정.textContent = "빼기";
  확정.addEventListener("click", 빼기확인);
  확인버튼.append(취소, 확정);
  확인.append(확인글, 확인버튼);

  const 취소확인 = document.createElement("div");
  취소확인.id = "cart-cancel-ask";
  취소확인.className = "cart-remove-ask";
  취소확인.hidden = true;
  const 취소글 = document.createElement("p");
  취소글.textContent = "참가를 취소할까요? 오른쪽 진행 중인 공모전에서 빠져요.";
  const 취소버튼줄 = document.createElement("div");
  취소버튼줄.className = "cart-remove-ask-actions";
  const 취소아니요 = document.createElement("button");
  취소아니요.type = "button";
  취소아니요.className = "ghost-button";
  취소아니요.textContent = "아니요";
  취소아니요.addEventListener("click", 참가취소닫기);
  const 취소함 = document.createElement("button");
  취소함.type = "button";
  취소함.className = "primary-button";
  취소함.textContent = "참가 취소";
  취소함.addEventListener("click", 참가취소확정);
  취소버튼줄.append(취소아니요, 취소함);
  취소확인.append(취소글, 취소버튼줄);

  const 목록 = document.createElement("div");
  목록.className = "cart-list";

  if (!페이지) 패널.appendChild(머리);
  패널.append(확인, 취소확인, 목록);
  if (페이지) {
    페이지.appendChild(패널);
  } else {
    document.body.append(배경, 패널);
  }
  document.body.appendChild(담은학생패널());
}

function 패널열기() {
  if (document.getElementById("cart-view")) {
    if (typeof window.socialNavigate === "function") {
      window.socialNavigate("cart");
    } else {
      window.location.hash = "#cart";
    }
    return;
  }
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
  담은학생닫기();
  참가취소닫기();
  빼기확인닫기();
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
    const 안내 = 장바구니안내(장바구니연결글());
    const 다시시도 = document.createElement("button");
    다시시도.type = "button";
    다시시도.className = "ghost-button";
    다시시도.textContent = "다시 시도";
    다시시도.addEventListener("click", 장바구니불러오기);
    안내.appendChild(다시시도);
    목록칸.appendChild(안내);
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
  버튼.href = document.getElementById("cart-view") ? "#search" : "home.html#search";
  버튼.textContent = "공고 보러 가기";
  상자.append(안내, 버튼);
  return 상자;
}

function 장바구니항목(공모전, 지금) {
  const 상태 = 접수상태(공모전, 지금);
  const 마감 = 상태 === "마감";
  const 참가 = 참가중인지(공모전.id);
  const 줄 = document.createElement("article");
  줄.className = "cart-item" + (마감 ? " is-closed" : "");

  const 윗줄 = document.createElement("div");
  윗줄.className = "cart-item-head";
  const 링크 = document.createElement("a");
  링크.className = "cart-item-name";
  링크.href = "contest.html?id=" + 공모전.id;
  링크.textContent = 공모전.이름;
  const 정보 = document.createElement("p");
  정보.className = "cart-item-meta";
  const 날 = document.createElement("span");
  날.className = "cart-item-dday";
  날.textContent = 마감 ? "마감" : 디데이(new Date(공모전.마감), 지금);
  const 팀 = document.createElement("span");
  팀.textContent = typeof 팀크기글 === "function" ? 팀크기글(공모전, true) : "";
  정보.append(날, 팀);
  윗줄.append(링크, 정보);

  const 참가줄 = document.createElement("div");
  참가줄.className = "cart-join-row";
  참가줄.appendChild(참가상태칸(공모전, 참가, 팀에있나(공모전.id)));

  const 동작 = document.createElement("div");
  동작.className = "cart-item-actions";
  const 매칭 = document.createElement(마감 ? "button" : "a");
  매칭.className = "cart-match" + (마감 ? " is-dim" : "");
  매칭.textContent = "AI로 팀원 찾기";
  if (마감) {
    매칭.type = "button";
    매칭.addEventListener("click", function () {
      알림("마감된 공모전이에요.");
    });
  } else {
    매칭.href = "matching.html?contest=" + encodeURIComponent(공모전.id);
  }
  const 학생보기 = document.createElement("button");
  학생보기.type = "button";
  학생보기.className = "cart-students";
  학생보기.textContent = "담은 학생 보기";
  학생보기.addEventListener("click", function () {
    담은학생열기(공모전);
  });
  동작.append(매칭, 학생보기);

  const 빼기줄 = document.createElement("div");
  빼기줄.className = "cart-remove-row";
  const 빼기 = document.createElement("button");
  빼기.type = "button";
  빼기.className = "cart-remove";
  빼기.textContent = "빼기";
  빼기.addEventListener("click", function () {
    빼기누르기(공모전.id, 빼기);
  });
  빼기줄.appendChild(빼기);

  줄.append(윗줄, 참가줄, 동작, 빼기줄);
  return 줄;
}

// 마감 전이면 참가하기·참가중, 마감 후면 글이나 참여 완료 배지만 둔다.
function 참가상태칸(공모전, 참가, 팀확정) {
  const 상태 = typeof getJoinState === "function"
    ? getJoinState(공모전, 참가, 팀확정)
    : (참가 ? "joined" : "before_join");
  if (상태 === "closed_not_joined") {
    const 글 = document.createElement("p");
    글.className = "cart-closed-note";
    글.textContent = "마감된 공모전";
    return 글;
  }
  if (상태 === "completed_ready") {
    const 묶음 = document.createElement("div");
    묶음.className = "cart-done-block";
    const 배지 = document.createElement("span");
    배지.className = "cart-done-badge";
    배지.textContent = "참여 완료";
    const 안내 = document.createElement("p");
    안내.className = "cart-done-hint";
    안내.textContent = "상호평가는 오른쪽 '진행 중인 공모전'에서 할 수 있어요";
    묶음.append(배지, 안내);
    return 묶음;
  }
  if (상태 === "joined") {
    const 상태버튼 = document.createElement("button");
    상태버튼.type = "button";
    상태버튼.className = "cart-join is-on";
    상태버튼.textContent = "✓ 참가중";
    상태버튼.addEventListener("click", function () {
      참가취소묻기(공모전.id);
    });
    return 상태버튼;
  }
  const 참가버튼 = document.createElement("button");
  참가버튼.type = "button";
  참가버튼.className = "cart-join is-outline";
  참가버튼.textContent = "참가하기";
  참가버튼.addEventListener("click", function () {
    참가바꾸기(공모전.id, true, 참가버튼);
  });
  return 참가버튼;
}

function 팀에있나(아이디) {
  return 내팀공모전.indexOf(아이디) !== -1;
}

let 취소아이디 = "";

function 참가취소묻기(아이디) {
  취소아이디 = 아이디;
  const 창 = document.getElementById("cart-cancel-ask");
  if (창) {
    창.hidden = false;
    창.querySelector("button").focus();
  }
}

function 참가취소닫기() {
  취소아이디 = "";
  const 창 = document.getElementById("cart-cancel-ask");
  if (창) {
    창.hidden = true;
  }
}

function 참가취소확정() {
  const 아이디 = 취소아이디;
  참가취소닫기();
  if (아이디) {
    참가바꾸기(아이디, false, null);
  }
}

let 빼기아이디 = "";

function 빼기누르기(아이디, 버튼) {
  if (참가중인지(아이디)) {
    빼기아이디 = 아이디;
    const 창 = document.getElementById("cart-remove-ask");
    if (창) {
      창.hidden = false;
      창.querySelector("button").focus();
    }
    return;
  }
  담거나빼기(아이디, 버튼, false);
}

function 빼기확인닫기() {
  빼기아이디 = "";
  const 창 = document.getElementById("cart-remove-ask");
  if (창) {
    창.hidden = true;
  }
}

function 빼기확인() {
  const 아이디 = 빼기아이디;
  빼기확인닫기();
  if (아이디) {
    담거나빼기(아이디, null, false);
  }
}

function 참가바꾸기(아이디, 참가, 버튼) {
  if (!내장바구니아이디 || typeof setJoined !== "function") {
    알림(장바구니실패글());
    return;
  }
  if (버튼) {
    버튼.disabled = true;
  }
  setJoined(내장바구니아이디, 아이디, 참가).then(function () {
    담긴아이디.forEach(function (항목) {
      if (항목 && 항목.id === 아이디) {
        항목.joined = !!참가;
      }
    });
    화면갱신();
    장바구니변경알림();
    if (참가) {
      알림("참가했어요. 오른쪽 진행 중인 공모전에서 볼 수 있어요.");
    }
    if (typeof 진행공모전그리기 === "function") {
      진행공모전그리기();
    }
  }).catch(function () {
    if (버튼) {
      버튼.disabled = false;
    }
    알림(장바구니실패글());
  });
}

// 접수 중인 공고는 마감이 가까운 순. 마감된 공고는 맨 아래.
// 이 화면에서 찾을 수 없는 공모전은 빼 둔다.
function 정렬된목록() {
  const 지금 = new Date();
  return (typeof 장바구니아이디만 === "function" ? 장바구니아이디만(담긴아이디) : 담긴아이디)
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
      담긴아이디 = 담긴아이디.filter(function (항목) {
        return !항목 || 항목.id !== 아이디;
      });
    } else if (!담겼는지(아이디)) {
      담긴아이디.unshift({ id: 아이디, joined: false });
    }
    화면갱신();
    장바구니변경알림();
    if (있었음 && typeof 진행공모전그리기 === "function") {
      진행공모전그리기();
    }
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
    버튼.setAttribute("aria-pressed", String(있음));
    버튼.disabled = !장바구니준비됨 || 장바구니오류;
  });
}

function 담겼는지(아이디) {
  return 담긴아이디.some(function (항목) {
    return 항목 && 항목.id === 아이디;
  });
}

function 참가중인지(아이디) {
  return 담긴아이디.some(function (항목) {
    return 항목 && 항목.id === 아이디 && 항목.joined;
  });
}

function 공모전마감담기(아이디) {
  const 공모전 = 공모전찾기(아이디);
  return !!(공모전 && typeof 접수상태 === "function" && 접수상태(공모전, new Date()) === "마감");
}

function 개수표시() {
  const 수 = 장바구니준비됨 && !장바구니오류 ? 정렬된목록().length : 0;
  document.querySelectorAll(".cart-count, [data-cart-count]").forEach(function (숫자) {
    숫자.hidden = 수 === 0;
    숫자.textContent = String(수);
  });
}

function 장바구니변경알림() {
  window.dispatchEvent(new CustomEvent("social:datachange", { detail: { source: "cart" } }));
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

let 담은목록 = [];
let 담은확정 = {};
let 담은공모전 = null;
let 참여만보기 = false;

function 담은학생패널() {
  const 패널 = document.createElement("aside");
  패널.id = "saver-panel";
  패널.className = "saver-panel";
  패널.hidden = true;
  패널.setAttribute("aria-label", "이 공모전에 관심 있는 학생");

  const 머리 = document.createElement("div");
  머리.className = "saver-head";
  const 뒤로 = document.createElement("button");
  뒤로.type = "button";
  뒤로.className = "saver-back";
  뒤로.textContent = "← 장바구니로";
  뒤로.addEventListener("click", 담은학생닫기);
  const 닫기 = document.createElement("button");
  닫기.type = "button";
  닫기.className = "cart-close";
  닫기.setAttribute("aria-label", "닫기");
  닫기.textContent = "닫기";
  닫기.addEventListener("click", 담은학생닫기);
  const 제목줄 = document.createElement("div");
  제목줄.className = "saver-title-row";
  제목줄.append(뒤로, 닫기);

  const 제목 = document.createElement("h2");
  제목.textContent = "이 공모전에 관심 있는 학생";
  const 이름 = document.createElement("p");
  이름.id = "saver-contest";
  이름.className = "saver-contest";
  const 수 = document.createElement("p");
  수.id = "saver-count";
  수.className = "saver-count";

  const 거름 = document.createElement("label");
  거름.className = "saver-filter";
  const 체크 = document.createElement("input");
  체크.id = "saver-open-only";
  체크.type = "checkbox";
  체크.addEventListener("change", function () {
    참여만보기 = 체크.checked;
    담은학생그리기();
  });
  const 체크글 = document.createElement("span");
  체크글.textContent = "팀원 모집 참여 가능한 학생만 보기";
  거름.append(체크, 체크글);

  const 목록 = document.createElement("div");
  목록.id = "saver-list";
  목록.className = "saver-list";

  머리.append(제목줄, 제목, 이름, 수, 거름);
  패널.append(머리, 목록);
  return 패널;
}

function 담은학생주소열기() {
  const 아이디 = new URLSearchParams(window.location.search).get("students");
  if (!아이디) {
    return;
  }
  const 공모전 = 공모전찾기(아이디);
  if (!공모전) {
    return;
  }
  패널열기();
  담은학생열기(공모전);
}

function 담은학생열기(공모전) {
  if (!공모전 || !공모전.id) {
    return;
  }
  담은공모전 = 공모전;
  참여만보기 = false;
  const 체크 = document.getElementById("saver-open-only");
  if (체크) {
    체크.checked = false;
  }
  const 이름 = document.getElementById("saver-contest");
  if (이름) {
    이름.textContent = 공모전.이름 || "";
  }
  const 수 = document.getElementById("saver-count");
  if (수) {
    수.textContent = "";
  }
  담은목록 = [];
  담은확정 = {};
  담은학생안내("불러오는 중이에요");
  const 패널 = document.getElementById("saver-panel");
  if (패널) {
    패널.hidden = false;
  }
  const 공모전아이디 = 공모전.id;
  const 확정일 = typeof 공모전확정아이디 === "function" ? 공모전확정아이디(공모전아이디) : Promise.resolve([]);
  const 차단일 = typeof getBlockedIds === "function"
    ? getBlockedIds(내장바구니아이디)
    : Promise.reject(new Error("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."));
  Promise.all([
    getStudentsByContest(공모전아이디, 내장바구니아이디),
    확정일,
    차단일
  ]).then(function (결과) {
    if (!담은공모전 || 담은공모전.id !== 공모전아이디) {
      return;
    }
    const 차단 = 결과[2];
    const 아이디들 = (결과[0] || []).filter(function (아이디) {
      return 아이디 && 차단 && !차단.has(아이디);
    });
    담은확정 = {};
    (결과[1] || []).forEach(function (아이디) {
      담은확정[아이디] = true;
    });
    if (!아이디들.length || typeof getProfiles !== "function") {
      담은목록 = [];
      담은학생그리기();
      return;
    }
    return getProfiles(아이디들).then(function (맵) {
      if (!담은공모전 || 담은공모전.id !== 공모전아이디) {
        return;
      }
      담은목록 = 아이디들.map(function (아이디) {
        return { id: 아이디, profile: (맵 && 맵[아이디]) || {} };
      });
      담은학생그리기();
    });
  }).catch(function () {
    if (!담은공모전 || 담은공모전.id !== 공모전아이디) {
      return;
    }
    담은목록 = [];
    담은학생안내("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    const 목록 = document.getElementById("saver-list");
    if (!목록) {
      return;
    }
    const 다시 = document.createElement("button");
    다시.type = "button";
    다시.className = "ghost-button block-retry";
    다시.textContent = "다시 시도";
    다시.addEventListener("click", function () {
      if (담은공모전) {
        담은학생열기(담은공모전);
      }
    });
    목록.appendChild(다시);
  });
}

function 담은학생닫기() {
  담은공모전 = null;
  const 패널 = document.getElementById("saver-panel");
  if (패널) {
    패널.hidden = true;
  }
}

function 담은학생안내(문구) {
  const 목록 = document.getElementById("saver-list");
  const 수 = document.getElementById("saver-count");
  if (수 && !담은목록.length) {
    수.textContent = "";
  }
  if (!목록) {
    return;
  }
  목록.textContent = "";
  const 글 = document.createElement("p");
  글.className = "saver-empty";
  글.textContent = 문구;
  목록.appendChild(글);
}

function 담은학생그리기() {
  const 목록칸 = document.getElementById("saver-list");
  const 수 = document.getElementById("saver-count");
  if (!목록칸) {
    return;
  }
  const 보일목록 = 담은목록.filter(function (항목) {
    if (!참여만보기) {
      return true;
    }
    return 항목.profile && 항목.profile.참여상태 === "팀원 모집 참여 가능";
  });
  if (수) {
    수.textContent = 보일목록.length + "명이 담았어요";
  }
  목록칸.textContent = "";
  if (!담은목록.length) {
    const 글 = document.createElement("p");
    글.className = "saver-empty";
    글.textContent = "아직 이 공모전을 담은 학생이 없어요.";
    목록칸.appendChild(글);
    return;
  }
  if (!보일목록.length) {
    const 글 = document.createElement("p");
    글.className = "saver-empty";
    글.textContent = "팀원 모집 참여 가능한 학생이 없어요.";
    목록칸.appendChild(글);
    return;
  }
  보일목록.forEach(function (항목) {
    목록칸.appendChild(담은학생칸(항목));
  });
}

function 담은학생칸(항목) {
  const 프로필 = 항목.profile || {};
  const 칸 = document.createElement("a");
  칸.className = "saver-card";
  칸.href = "profile.html?id=" + encodeURIComponent(항목.id)
    + "&from=cart&contest=" + encodeURIComponent(담은공모전 ? 담은공모전.id : "");
  const 이름 = document.createElement("p");
  이름.className = "saver-name";
  이름.textContent = 프로필.닉네임 || "학생";
  const 소개 = document.createElement("p");
  소개.className = "saver-intro";
  소개.textContent = 프로필.소개 || "소개가 아직 없어요";
  const 칩줄 = document.createElement("div");
  칩줄.className = "saver-chips";
  (프로필.강점 || []).slice(0, 3).forEach(function (강점) {
    const 칩 = document.createElement("span");
    칩.className = "keyword-tag";
    칩.textContent = 강점;
    칩줄.appendChild(칩);
  });
  const 상태 = document.createElement("p");
  상태.className = "saver-status";
  상태.textContent = 프로필.참여상태 || "참여 상태를 아직 고르지 않았어요";
  칸.append(이름, 소개, 칩줄, 상태);
  if (담은확정[항목.id]) {
    const 확정 = document.createElement("p");
    확정.className = "saver-locked";
    확정.textContent = "팀 확정";
    칸.appendChild(확정);
  }
  return 칸;
}

// 예전에는 이 브라우저의 localStorage("행정사_장바구니")에 학번별로 저장했다.
// 시연 목록은 기록이 없을 때 data/carts.js를 그대로 보여 주기도 했다.
// 이제 쓰지 않는다. 어느 기기에서 보든 같게 하려고 Supabase만 쓴다.
// function 장바구니전체() { return JSON.parse(localStorage.getItem("행정사_장바구니") || "{}"); }
// function 담긴공모전(학번) { return 장바구니전체()[학번] || 가짜장바구니[공개아이디]; }
// function 내목록() { return 장바구니전체()[학번] || []; }
// function 내목록저장(목록) { localStorage.setItem("행정사_장바구니", ...); }
