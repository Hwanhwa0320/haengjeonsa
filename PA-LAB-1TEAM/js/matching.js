// 공모전을 담은 뒤 팀원을 추천하는 화면.
// pickWithAI가 Edge Function match-team-recovery에 후보를 보내고, 실패하면 fallbackPick을 쓴다.
// 학번, 이름, 생년월일, 닉네임, 점수, 순위는 서버로 보내지 않는다.

const 매칭기록키 = "행정사_매칭본학생";
const 매칭연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

let 매칭공모전 = "";
let 매칭나 = null;
let 매칭후보맵 = {};
let 고른성격 = [];
let 매칭중 = false;
let 매칭마감 = false;

document.addEventListener("DOMContentLoaded", function () {
  if (typeof 학생화면지키기 === "function" && !학생화면지키기()) {
    return;
  }
  매칭공모전 = new URLSearchParams(window.location.search).get("contest") || "";
  const 화면 = document.getElementById("matching-page");
  if (!화면) {
    return;
  }
  고른성격 = 기록읽기(매칭공모전).성격;
  성격접힘준비();
  성격칩그리기();
  document.getElementById("match-start").addEventListener("click", function () {
    추천시작(false);
  });
  document.getElementById("match-later").addEventListener("click", function () {
    window.location.href = "home.html";
  });
  document.getElementById("match-more").addEventListener("click", function () {
    추천시작(true);
  });
  document.getElementById("match-restart").addEventListener("click", function () {
    기록지우기(매칭공모전);
    시작화면보이기();
  });
  document.getElementById("match-home").addEventListener("click", function () {
    window.location.href = "home.html";
  });
  const 다시 = document.getElementById("match-error-retry");
  if (다시) {
    다시.addEventListener("click", function () {
      window.location.reload();
    });
  }
  화면준비();
});

function 화면준비() {
  const 화면 = document.getElementById("matching-page");
  if (!매칭공모전 || typeof getContest !== "function") {
    오류보이기("찾을 수 없는 공모전이에요.");
    화면.hidden = false;
    return;
  }
  getContest(매칭공모전).then(function (공모전) {
    if (!공모전) {
      오류보이기("찾을 수 없는 공모전이에요.");
      return;
    }
    if (매칭마감인가(공모전)) {
      매칭마감 = true;
      오류보이기("마감된 공모전이에요.");
      return;
    }
    document.getElementById("match-contest-name").textContent = 공모전.이름 || "";
    const 팀글 = document.getElementById("match-team-size");
    if (팀글) {
      팀글.textContent = typeof 팀크기글 === "function" ? 팀크기글(공모전, true) : "";
    }
    document.title = (공모전.이름 || "AI 매칭") + " | 행정사";
    const 기록 = 기록읽기(매칭공모전);
    if (기록.이번 && 기록.이번.length) {
      return 추천에서차단빼기(기록.이번).then(function (남은) {
        if (!남은.length) {
          없음보이기(false);
          return;
        }
        return getProfiles(남은.map(function (항목) {
          return 항목.id;
        })).then(function (맵) {
          매칭후보맵 = 맵 || {};
          결과보이기(남은, 기록.넓힘, false, !!기록.ai);
        });
      });
    }
    시작화면보이기();
  }).catch(function () {
    오류보이기(매칭연결문구);
  }).then(function () {
    화면.hidden = false;
  });
}

function 성격칩그리기() {
  const 칸 = document.getElementById("trait-chips");
  if (!칸 || typeof 내정보선택지 === "undefined") {
    return;
  }
  (내정보선택지.성격 || []).forEach(function (문구) {
    const 칩 = document.createElement("button");
    칩.type = "button";
    칩.className = "filter-chip";
    칩.textContent = 문구;
    칩.setAttribute("aria-pressed", 고른성격.indexOf(문구) === -1 ? "false" : "true");
    칩.addEventListener("click", function () {
      const 켜짐 = 칩.getAttribute("aria-pressed") === "true";
      if (!켜짐 && 고른성격.length >= 2) {
        return;
      }
      칩.setAttribute("aria-pressed", 켜짐 ? "false" : "true");
      고른성격 = 고른성격.filter(function (값) {
        return 값 !== 문구;
      });
      if (!켜짐) {
        고른성격.push(문구);
      }
      성격요약갱신();
    });
    칸.appendChild(칩);
  });
  성격요약갱신();
}

function 성격접힘준비() {
  const 버튼 = document.getElementById("trait-toggle");
  const 패널 = document.getElementById("trait-panel");
  if (!버튼 || !패널 || 버튼.dataset.ready === "yes") {
    return;
  }
  버튼.dataset.ready = "yes";
  버튼.addEventListener("click", function () {
    성격패널열기(버튼.getAttribute("aria-expanded") !== "true");
  });
  성격패널열기(false);
}

function 성격패널열기(열림) {
  const 버튼 = document.getElementById("trait-toggle");
  const 패널 = document.getElementById("trait-panel");
  if (!버튼 || !패널) {
    return;
  }
  버튼.setAttribute("aria-expanded", 열림 ? "true" : "false");
  패널.hidden = !열림;
}

function 성격요약갱신() {
  const 요약 = document.getElementById("trait-summary");
  if (!요약) {
    return;
  }
  요약.textContent = 고른성격.length ? 고른성격.join(", ") : "눌러서 고르기";
}

function 매칭마감인가(공모전) {
  if (!공모전 || !공모전.마감) {
    return false;
  }
  return new Date() > new Date(공모전.마감);
}

function 추천시작(이어서) {
  if (매칭마감) {
    오류보이기("마감된 공모전이에요.");
    return;
  }
  if (매칭중) {
    return;
  }
  매칭중 = true;
  const 원하는성격 = 고른성격.slice();
  버튼잠금(true);
  찾기중보이기();
  const 기다림 = new Promise(function (완료) {
    setTimeout(완료, 700);
  });
  나불러오기().then(function (나) {
    매칭나 = 나;
    const 기록 = 기록읽기(매칭공모전);
    const 빼기 = 이어서 ? (기록.본 || []) : [];
    return filterCandidates(나, 매칭공모전, 원하는성격, 빼기);
  }).then(function (후보) {
    매칭후보맵 = {};
    (후보 || []).forEach(function (사람) {
      매칭후보맵[사람.id] = 사람.profile;
    });
    if (!후보 || !후보.length) {
      return 기다림.then(function () {
        return { 고름: [], 넓힘: false, ai: false };
      });
    }
    return pickWithAI(매칭나, 후보, 원하는성격).then(function (ai답) {
      const 합침 = 추천합치기(매칭나, 후보, ai답, 원하는성격);
      return 기다림.then(function () {
        return 추천에서차단빼기(합침.목록).then(function (고름) {
          return { 고름: 고름, 넓힘: !!(후보 && 후보.넓혀서찾음), ai: 합침.ai };
        });
      });
    });
  }).then(function (결과) {
    const 기록 = 기록읽기(매칭공모전);
    const 이번 = 결과.고름 || [];
    if (이번.length === 0) {
      없음보이기((기록.본 || []).length > 0);
      return;
    }
    이번.forEach(function (항목) {
      if (기록.본.indexOf(항목.id) === -1) {
        기록.본.push(항목.id);
      }
    });
    기록.이번 = 이번;
    기록.넓힘 = 결과.넓힘;
    기록.ai = !!결과.ai;
    기록.성격 = 원하는성격;
    기록저장(매칭공모전, 기록);
    결과보이기(이번, 결과.넓힘, true, !!결과.ai);
  }).catch(function () {
    오류보이기(매칭연결문구);
  }).then(function () {
    매칭중 = false;
    버튼잠금(false);
  });
}

function 나불러오기() {
  const 학생 = 로그인한학생가져오기();
  const 아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!아이디 || typeof getProfile !== "function") {
    return Promise.reject(new Error(매칭연결문구));
  }
  return getProfile(아이디).then(function (프로필) {
    return Object.assign({}, 프로필, { id: 아이디 });
  });
}

function 버튼잠금(잠금) {
  ["match-start", "match-more", "match-restart"].forEach(function (아이디) {
    const 버튼 = document.getElementById(아이디);
    if (버튼) {
      버튼.disabled = 잠금;
    }
  });
}

function 시작화면보이기() {
  구역("match-form", false);
  구역("match-loading", true);
  구역("match-result", true);
  구역("match-empty", true);
  구역("match-error", true);
}

function 찾기중보이기() {
  구역("match-form", true);
  구역("match-result", true);
  구역("match-empty", true);
  구역("match-error", true);
  구역("match-loading", false);
}

function 결과보이기(목록, 넓힘, 스크롤, ai사용) {
  구역("match-form", true);
  구역("match-loading", true);
  구역("match-empty", true);
  구역("match-error", true);
  구역("match-result", false);
  const 안내 = document.getElementById("match-wide");
  안내.hidden = !넓힘;
  const 출처 = document.getElementById("match-source");
  if (출처) {
    출처.hidden = false;
    출처.textContent = ai사용
      ? "AI가 프로필을 분석해 추천했어요. 참고용이에요."
      : "지금은 AI 대신 기본 규칙으로 추천했어요.";
  }
  const 격자 = document.getElementById("match-grid");
  격자.textContent = "";
  목록.forEach(function (항목) {
    격자.appendChild(추천카드(항목));
  });
  document.getElementById("match-more").hidden = false;
  if (스크롤) {
    document.getElementById("match-result").scrollIntoView({ block: "start" });
  }
}

function 없음보이기(이미봤음) {
  구역("match-form", true);
  구역("match-loading", true);
  구역("match-result", true);
  구역("match-error", true);
  구역("match-empty", false);
  const 글 = document.getElementById("match-empty-text");
  글.textContent = "현재 추천할 수 있는 팀원이 없어요.";
  document.getElementById("match-restart").hidden = !이미봤음;
  document.getElementById("match-home").hidden = 이미봤음;
}

function 오류보이기(글) {
  구역("match-form", true);
  구역("match-loading", true);
  구역("match-result", true);
  구역("match-empty", true);
  구역("match-error", false);
  document.getElementById("match-error-text").textContent = 글;
  const 홈 = document.getElementById("match-error-home");
  if (홈) {
    홈.hidden = 글 !== "찾을 수 없는 공모전이에요." && 글 !== "마감된 공모전이에요.";
  }
  const 다시 = document.getElementById("match-error-retry");
  if (다시) {
    다시.hidden = 글 !== 매칭연결문구;
  }
}

function 구역(아이디, 숨김) {
  const 칸 = document.getElementById(아이디);
  if (칸) {
    칸.hidden = 숨김;
  }
}

function 추천카드(항목) {
  const 프로필 = 매칭후보맵[항목.id] || {};
  const 카드 = document.createElement("a");
  카드.className = "match-card";
  카드.href = "profile.html?id=" + encodeURIComponent(항목.id)
    + "&from=matching&contest=" + encodeURIComponent(매칭공모전);
  const 이름 = document.createElement("p");
  이름.className = "match-name";
  이름.textContent = 프로필.닉네임 || "학생";
  const 소개 = document.createElement("p");
  소개.className = "match-intro";
  소개.textContent = 프로필.소개 || "소개가 아직 없어요";
  const 이유제목 = document.createElement("p");
  이유제목.className = "match-reason-label";
  이유제목.textContent = "추천 이유";
  const 이유 = document.createElement("p");
  이유.className = "match-reason";
  이유.textContent = 항목.reason || "";
  카드.append(이름, 소개, 이유제목, 이유);
  return 카드;
}

function 기록항목키(공모전) {
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  const 아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  return 아이디 ? JSON.stringify([아이디, 공모전]) : "";
}

function 기록읽기(공모전) {
  const 빈값 = { 본: [], 이번: [], 넓힘: false, 성격: [] };
  const 키 = 기록항목키(공모전);
  if (!키) {
    return 빈값;
  }
  try {
    const 전체 = JSON.parse(sessionStorage.getItem(매칭기록키) || "{}");
    const 값 = 전체[키];
    if (!값 || typeof 값 !== "object") {
      return 빈값;
    }
    return {
      본: Array.isArray(값.본) ? 값.본.filter(function (아이디) { return typeof 아이디 === "string"; }) : [],
      이번: Array.isArray(값.이번) ? 값.이번 : [],
      넓힘: !!값.넓힘,
      ai: !!값.ai,
      성격: Array.isArray(값.성격) ? 글자만(값.성격).slice(0, 2) : []
    };
  } catch (오류) {
    return 빈값;
  }
}

function 기록저장(공모전, 값) {
  const 키 = 기록항목키(공모전);
  if (!키) {
    return;
  }
  let 전체 = {};
  try {
    전체 = JSON.parse(sessionStorage.getItem(매칭기록키) || "{}");
  } catch (오류) {
    전체 = {};
  }
  전체[키] = 값;
  sessionStorage.setItem(매칭기록키, JSON.stringify(전체));
}

function 기록지우기(공모전) {
  const 키 = 기록항목키(공모전);
  if (!키) {
    return;
  }
  let 전체 = {};
  try {
    전체 = JSON.parse(sessionStorage.getItem(매칭기록키) || "{}");
  } catch (오류) {
    전체 = {};
  }
  delete 전체[키];
  sessionStorage.setItem(매칭기록키, JSON.stringify(전체));
}

// 보여 주기 직전에 차단 관계를 한 번 더 확인한다. 막힌 학생으로 빈자리를 채우지 않는다.
function 추천에서차단빼기(목록) {
  const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
  const 나 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
  if (!나 || typeof getBlockedIds !== "function") {
    return Promise.reject(new Error(매칭연결문구));
  }
  return getBlockedIds(나, true).then(function (집합) {
    return (목록 || []).filter(function (항목) {
      return 항목 && 항목.id && !집합.has(항목.id);
    });
  });
}

// 같은 공모전을 담은 학생 가운데 같이 활동할 수 있는 사람만 남긴다.
// 통과한 사람이 3명보다 적으면 연락 방법과 원하는 성격을 풀고 다시 거른다.
// 그때 결과 배열에 넓혀서찾음 표시를 붙인다.
async function filterCandidates(me, contestId, wantedTraits, excludeIds) {
  const 전체아이디 = await getStudentsByContest(contestId, me && me.id);
  if (typeof getBlockedIds !== "function") {
    throw new Error(매칭연결문구);
  }
  const 차단 = await getBlockedIds(me && me.id, true);
  const 아이디들 = 전체아이디.filter(function (아이디) {
    return 아이디 && !차단.has(아이디);
  });
  const 맵 = await getProfiles(아이디들);
  const 빼기 = {};
  (excludeIds || []).forEach(function (아이디) {
    빼기[아이디] = true;
  });
  if (me && me.id) {
    빼기[me.id] = true;
  }
  차단.forEach(function (아이디) {
    빼기[아이디] = true;
  });

  function 거르기(연락씀, 성격씀) {
    return 아이디들.filter(function (아이디) {
      if (빼기[아이디]) {
        return false;
      }
      const 프로필 = 맵[아이디];
      if (!프로필 || 프로필.참여상태 !== "팀원 모집 참여 가능") {
        return false;
      }
      if (겹치는시간(me, 프로필).length === 0) {
        return false;
      }
      if (연락씀 && 겹치는연락(me, 프로필).length === 0) {
        return false;
      }
      if (성격씀 && wantedTraits && wantedTraits.length && !성격있음(프로필, wantedTraits)) {
        return false;
      }
      return true;
    }).map(function (아이디) {
      return { id: 아이디, profile: 맵[아이디] };
    });
  }

  const 엄격 = 거르기(true, true);
  if (엄격.length >= 3) {
    return 엄격;
  }
  const 넓힘 = 거르기(false, false);
  넓힘.넓혀서찾음 = true;
  return 넓힘;
}

// match-team-recovery에 후보만 보낸다. 키는 이 파일에 두지 않는다.
// 15초 안에 성공 답이 없으면 null. 화면 오류는 띄우지 않고, 코드만 남긴다.
async function pickWithAI(me, candidates, wantedTraits) {
  if (!window.sb || !window.sb.functions || typeof window.sb.functions.invoke !== "function") {
    console.warn("AI_FAIL");
    return null;
  }
  const 원하는성격 = 글자만(wantedTraits).slice(0, 2);
  const 후보 = (candidates || []).filter(function (사람) {
    return 사람 && 사람.id;
  }).sort(function (가, 나) {
    return 성격우선순서(가, 나, 원하는성격);
  }).slice(0, 30);
  const body = {
    me: 매칭본문(me),
    candidates: 후보.map(function (사람) {
      const 항목 = 매칭본문(사람.profile);
      항목.id = 사람.id;
      return 항목;
    }),
    wantedTraits: 원하는성격
  };
  try {
    const 결과 = await 시간안에(
      window.sb.functions.invoke("match-team-recovery", { body: body }),
      15000
    );
    if (결과 && 결과.error) {
      console.warn(함수오류코드(결과.error));
      return null;
    }
    const 데이터 = 결과 && 결과.data;
    if (데이터 && 데이터.ok === true && Array.isArray(데이터.picks) && 데이터.picks.length) {
      return checkAIResult(데이터.picks, 후보);
    }
    console.warn(데이터 && 데이터.ok === false ? 안전한코드(데이터.error) : "AI_FAIL");
    return null;
  } catch (오류) {
    console.warn(오류 && 오류.message === "TIMEOUT" ? "TIMEOUT" : 함수오류코드(오류));
    return null;
  }
}

function 함수오류코드(오류) {
  const 종류 = 오류 && 오류.name;
  if (종류 === "FunctionsHttpError") {
    const 상태 = 오류.context && 오류.context.status;
    return Number.isInteger(상태) && 상태 >= 100 && 상태 <= 599 ? 종류 + " " + 상태 : 종류;
  }
  if (종류 === "FunctionsFetchError" || 종류 === "FunctionsRelayError") {
    return 종류;
  }
  return "AI_FAIL";
}

function 매칭본문(프로필) {
  const 연락 = ((프로필 && 프로필.연락수단) || []).filter(function (값) {
    return typeof 값 === "string" && 값;
  });
  return {
    strengths: 글자만(프로필 && 프로필.강점),
    times: 시간목록(프로필),
    traits: 글자만(프로필 && 프로필.성격),
    contact: 연락.join(", "),
    intro: typeof (프로필 && 프로필.소개) === "string" ? 프로필.소개.trim() : ""
  };
}

function 글자만(목록) {
  return (목록 || []).filter(function (값) {
    return typeof 값 === "string" && 값;
  });
}

function 안전한코드(값) {
  const 코드 = ["NO_KEY", "AI_LIMIT", "AI_ERROR", "AI_EMPTY", "AI_TIMEOUT"];
  if (코드.includes(값)) {
    return 값;
  }
  return "AI_FAIL";
}

function 시간안에(작업, 밀리초) {
  return new Promise(function (성공, 실패) {
    let 끝 = false;
    const 타이머 = setTimeout(function () {
      if (끝) {
        return;
      }
      끝 = true;
      실패(new Error("TIMEOUT"));
    }, 밀리초);
    Promise.resolve(작업).then(function (값) {
      if (끝) {
        return;
      }
      끝 = true;
      clearTimeout(타이머);
      성공(값);
    }).catch(function (오류) {
      if (끝) {
        return;
      }
      끝 = true;
      clearTimeout(타이머);
      실패(오류);
    });
  });
}

// AI가 4명보다 적게 골랐고 남은 후보가 있으면 규칙 추천으로 5명까지 채운다.
// 강점 이름을 나열한 이유는 누가 골랐든 한 문장으로 바꾼다.
function 추천합치기(나, 후보, 검사, 원하는성격) {
  let 목록;
  let ai;
  if (!검사 || !검사.length) {
    목록 = fallbackPick(나, 후보, 원하는성격);
    ai = false;
  } else if (검사.length >= 4) {
    목록 = 검사.slice(0, 5);
    ai = true;
  } else {
    const 골랐음 = {};
    검사.forEach(function (항목) {
      골랐음[항목.id] = true;
    });
    const 남은 = (후보 || []).filter(function (사람) {
      return 사람 && !골랐음[사람.id];
    });
    목록 = 검사.slice(0, 5);
    if (남은.length) {
      fallbackPick(나, 남은, 원하는성격).forEach(function (항목) {
        if (목록.length >= 5 || 골랐음[항목.id]) {
          return;
        }
        목록.push(항목);
        골랐음[항목.id] = true;
      });
    }
    ai = true;
  }
  return { 목록: 이유정리(나, 후보, 목록), ai: ai };
}

// 후보에 있는 아이디만 남긴다. 이유 문장은 이유정리에서 다듬는다.
function checkAIResult(result, candidates) {
  if (!Array.isArray(result)) {
    return null;
  }
  const 있는아이디 = new Set();
  (candidates || []).forEach(function (사람) {
    if (사람 && 사람.id) {
      있는아이디.add(사람.id);
    }
  });
  const 고름 = [];
  result.forEach(function (항목) {
    if (!항목 || !있는아이디.has(항목.id) || 고름.length >= 5) {
      return;
    }
    if (고름.some(function (값) { return 값.id === 항목.id; })) {
      return;
    }
    const 이유 = typeof 항목.reason === "string" ? 항목.reason.trim() : "";
    고름.push({ id: 항목.id, reason: 이유 });
  });
  return 고름.length ? 고름 : null;
}

// 설명 문장은 그대로 두고, 강점 나열이나 빈 이유만 한 문장으로 바꾼다.
function 이유정리(나, 후보, 목록) {
  const 프로필 = {};
  (후보 || []).forEach(function (사람) {
    if (사람 && 사람.id) {
      프로필[사람.id] = 사람.profile;
    }
  });
  return (목록 || []).map(function (항목) {
    if (!항목 || !항목.id) {
      return 항목;
    }
    const 이유 = typeof 항목.reason === "string" ? 항목.reason.trim() : "";
    if (!목록같은이유(이유)) {
      return { id: 항목.id, reason: 이유 };
    }
    return { id: 항목.id, reason: 추천이유문장(나, 프로필[항목.id]) };
  });
}

// 강점 문구를 그대로 붙인 이유인지 본다.
function 목록같은이유(이유) {
  if (!이유 || 이유.length > 80) {
    return true;
  }
  if (이유.indexOf("맡으실 수 있으니") !== -1 || 이유.indexOf("강점을 가진") !== -1) {
    return true;
  }
  if (그림문자인가(이유)) {
    return true;
  }
  const 능력 = (이유.match(/잘해요|잘 내요|능숙해요|자신 있어요|습득해요/g) || []).length;
  if (능력 >= 2) {
    return true;
  }
  return 능력 === 1 && 이유.length < 25;
}

function 그림문자인가(글) {
  for (let 번호 = 0; 번호 < 글.length; 번호 += 1) {
    const 코드 = 글.charCodeAt(번호);
    if (코드 >= 0xD800 && 코드 <= 0xDBFF) {
      return true;
    }
    if (코드 >= 0x2600 && 코드 <= 0x27BF) {
      return true;
    }
  }
  return false;
}

// 원하는 성격이 있으면 우선하고, 그다음 나에게 없는 강점을 많이 채워 주는 순. 최대 5명.
// 몇 개인지 세는 숫자는 문장에 넣지 않는다.
function fallbackPick(me, candidates, wantedTraits) {
  const 원하는성격 = wantedTraits || [];
  const 섞음 = 배열섞기((candidates || []).slice());
  섞음.sort(function (가, 나) {
    return 성격우선순서(가, 나, 원하는성격)
      || 채워줄강점(me, 나.profile).length - 채워줄강점(me, 가.profile).length;
  });
  return 섞음.slice(0, 5).map(function (사람) {
    return { id: 사람.id, reason: 추천이유문장(me, 사람.profile) };
  });
}

// 상대에게만 있는 역할 한두 개를 한 문장으로 말한다. 강점 이름 전체는 붙이지 않는다.
function 추천이유문장(나, 상대) {
  const 역할 = 채워줄강점(나, 상대).slice(0, 2).map(역할이름).filter(Boolean);
  const 시간 = 같이할시간(나, 상대);
  if (!역할.length) {
    return 시간
      ? 시간.replace("같이할 수 있어요.", "같이할 수 있는 분이에요.")
      : "일정과 연락을 맞출 수 있는 분이에요.";
  }
  const 앞 = 역할[0];
  const 몸 = 역할.length === 1
    ? 앞 + 을를(앞) + " 맡아 줄 수 있는 분이에요."
    : 앞 + 와과(앞) + " " + 역할[1] + 을를(역할[1]) + " 맡아 줄 수 있는 분이에요.";
  return 시간 ? 몸 + " " + 시간 : 몸;
}

// "💻 PPT 제작을 잘해요"처럼 고른 문구에서 역할 이름만 남긴다.
function 역할이름(강점) {
  const 글 = String(강점 || "").replace(/^[^0-9A-Za-z가-힣]+/, "").trim();
  const 짧은말 = {
    "아이디어를 잘 내요": "아이디어",
    "외국어에 능숙해요": "외국어",
    "팀을 이끄는 데 자신 있어요": "팀을 이끄는 일",
    "새로운 정보를 빠르게 습득해요": "새 정보 습득"
  };
  if (짧은말[글]) {
    return 짧은말[글];
  }
  return 글.replace(/(을|를)\s*잘해요$/, "").trim() || 글;
}

function 을를(단어) {
  return 받침있나(단어) ? "을" : "를";
}

function 와과(단어) {
  return 받침있나(단어) ? "과" : "와";
}

function 받침있나(단어) {
  const 끝 = String(단어 || "").charCodeAt(String(단어 || "").length - 1);
  if (!(끝 >= 0xAC00 && 끝 <= 0xD7A3)) {
    return false;
  }
  return (끝 - 0xAC00) % 28 !== 0;
}

// "시간 조율 가능해요"만 겹치면 이유에 넣지 않는다. 카드마다 같은 말이 반복된다.
function 같이할시간(나, 상대) {
  const 무관 = 단독선택문구.시간;
  const 칸 = 겹치는시간(나, 상대).filter(function (값) {
    return 값 && 값 !== 무관;
  })[0];
  if (!칸) {
    return "";
  }
  const 글 = String(칸).replace(/^[^0-9A-Za-z가-힣]+/, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (!글 || 글.indexOf("조율") !== -1) {
    return "";
  }
  return 글 + "에 같이할 수 있어요.";
}

function 채워줄강점(나, 상대) {
  const 내것 = {};
  ((나 && 나.강점) || []).forEach(function (강점) {
    내것[강점] = true;
  });
  return ((상대 && 상대.강점) || []).filter(function (강점) {
    return 강점 && !내것[강점];
  });
}

function 시간목록(프로필) {
  const 목록 = [];
  const 시간 = 프로필 && 프로필.시간;
  if (!시간 || typeof 시간 !== "object") {
    return 목록;
  }
  Object.keys(시간).forEach(function (요일) {
    (시간[요일] || []).forEach(function (칸) {
      if (칸 && 목록.indexOf(칸) === -1) {
        목록.push(칸);
      }
    });
  });
  return 목록;
}

function 겹치는시간(가, 나) {
  const 요일무관 = 단독선택문구.요일;
  const 시간무관 = 단독선택문구.시간;
  const 내시간 = (가 && 가.시간) || {};
  const 상대시간 = (나 && 나.시간) || {};
  const 공통시간 = new Set();
  Object.keys(내시간).forEach(function (요일) {
    Object.keys(상대시간).forEach(function (상대요일) {
      if (요일 !== 상대요일 && 요일 !== 요일무관 && 상대요일 !== 요일무관) {
        return;
      }
      글자만(내시간[요일]).forEach(function (칸) {
        글자만(상대시간[상대요일]).forEach(function (상대칸) {
          if (칸 === 상대칸 || 칸 === 시간무관 || 상대칸 === 시간무관) {
            공통시간.add(칸 === 시간무관 ? 상대칸 : 칸);
          }
        });
      });
    });
  });
  return Array.from(공통시간);
}

function 겹치는연락(가, 나) {
  const 무관 = 단독선택문구.연락수단;
  const 내수단 = 글자만(가 && 가.연락수단);
  const 상대수단 = 글자만(나 && 나.연락수단);
  if (내수단.includes(무관)) {
    return 상대수단;
  }
  if (상대수단.includes(무관)) {
    return 내수단;
  }
  return 내수단.filter(function (수단) {
    return 상대수단.includes(수단);
  });
}

function 성격있음(프로필, 원하는것) {
  const 성격 = (프로필 && 프로필.성격) || [];
  return 원하는것.some(function (문구) {
    return 성격.indexOf(문구) !== -1;
  });
}

function 성격우선순서(가, 나, 원하는성격) {
  return Number(성격있음(나.profile, 원하는성격)) - Number(성격있음(가.profile, 원하는성격));
}

function 배열섞기(목록) {
  const 복사 = 목록.slice();
  for (let 번호 = 복사.length - 1; 번호 > 0; 번호 -= 1) {
    const 바꿀곳 = Math.floor(Math.random() * (번호 + 1));
    const 임시 = 복사[번호];
    복사[번호] = 복사[바꿀곳];
    복사[바꿀곳] = 임시;
  }
  return 복사;
}
