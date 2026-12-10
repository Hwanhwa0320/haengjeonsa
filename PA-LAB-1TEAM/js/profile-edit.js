// 내 정보 수정 화면
// 선택 문구는 data/options.js에 있고, 저장은 profile-store.js가 맡는다.

let 현재학생 = null;
let 현재공개아이디 = "";
let 수정원본 = {};
// 요일마다 골라 둔 시간. 요일을 잠깐 해제했다가 다시 눌러도 시간을 기억한다.
let 고른시간 = {};

document.addEventListener("DOMContentLoaded", function () {
  if (!학생화면지키기()) {
    return;
  }
  현재학생 = 로그인한학생가져오기();
  현재공개아이디 = 공개아이디확보(현재학생);
  document.getElementById("cancel-edit").addEventListener("click", 취소하기);
  document.getElementById("save-edit").addEventListener("click", 저장하기);

  if (!현재공개아이디) {
    불러오기실패보이기();
    return;
  }

  getProfile(현재공개아이디).then(function (프로필) {
    return getAllContests().then(function (목록) {
      return { 프로필: 프로필, 공모전: 목록 };
    }).catch(function () {
      return { 프로필: 프로필, 공모전: null };
    });
  }).then(function (묶음) {
    수정화면그리기(묶음.프로필, 묶음.공모전);
    document.getElementById("edit-page").hidden = false;
  }).catch(function () {
    불러오기실패보이기();
  });
});

function 불러오기실패보이기() {
  const 영역 = document.getElementById("edit-sections");
  영역.textContent = "";
  const 안내 = document.createElement("p");
  안내.className = "empty-message";
  안내.textContent = 프로필연결문구;
  영역.appendChild(안내);
  document.getElementById("save-edit").disabled = true;
  document.getElementById("edit-page").hidden = false;
}

function 수정화면그리기(프로필, 공모전들) {
  수정원본 = 프로필 || {};
  고른시간 = 프로필.시간 && typeof 프로필.시간 === "object" ? 프로필.시간 : {};
  const 영역 = document.getElementById("edit-sections");
  영역.textContent = "";
  영역.append(
    기본정보카드(프로필),
    복수카드({
      번호: "1",
      제목: "강점",
      설명: "자신이 잘하는 분야와 팀에 기여할 수 있는 역량을 선택해 주세요.",
      목록: 내정보선택지.강점,
      선택됨: 프로필.강점,
      최대: 5
    }),
    복수카드({
      번호: "2",
      제목: "성격 및 협업 스타일",
      설명: "함께 일할 때 드러나는 성격과 협업 스타일을 골라 주세요.",
      목록: 내정보선택지.성격,
      선택됨: 프로필.성격,
      최대: 5
    }),
    시간카드(프로필),
    연락카드(프로필),
    AI카드(프로필),
    관심카드(프로필),
    복수카드({
      번호: "7",
      제목: "활동 목적",
      설명: "이번 활동으로 이루고 싶은 것을 골라 주세요.",
      목록: 내정보선택지.활동목적,
      선택됨: 프로필.활동목적
    }),
    준비공모전카드(프로필, 공모전들)
  );
}

// 지금 준비 중인 공모전. 고르지 않아도 저장할 수 있다.
function 준비공모전카드(프로필, 공모전들) {
  const 카드 = 카드틀(
    "8",
    "지금 준비 중인 공모전",
    "함께 준비 중인 공모전을 골라 주세요. 선택하지 않아도 됩니다."
  );
  const 묶음 = document.createElement("div");
  묶음.id = "preparing-pills";
  묶음.className = "pill-list pill-scope";
  const 고름 = 프로필.준비공모전 || [];
  if (!공모전들) {
    const 안내 = document.createElement("p");
    안내.className = "profile-missing";
    안내.textContent = typeof 공모전연결문구 === "string"
      ? 공모전연결문구
      : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    카드.appendChild(안내);
    return 카드;
  }
  공모전들.forEach(function (공고) {
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "pill";
    버튼.dataset.value = 공고.id;
    버튼.textContent = 공고.이름;
    버튼.setAttribute("aria-pressed", 고름.indexOf(공고.id) !== -1 ? "true" : "false");
    버튼.addEventListener("click", function () {
      const 켜짐 = 버튼.getAttribute("aria-pressed") !== "true";
      버튼.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
    });
    묶음.appendChild(버튼);
  });
  카드.appendChild(묶음);
  return 카드;
}

function 취소하기() {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }
  window.location.href = "home.html";
}

// ----- 카드 만들기 -----

function 카드틀(번호, 제목, 설명) {
  const 카드 = document.createElement("section");
  카드.className = "edit-card";

  const 머리 = document.createElement("div");
  머리.className = "edit-card-head";

  const 제목글 = document.createElement("h2");
  제목글.textContent = 번호 + ". " + 제목;

  머리.appendChild(제목글);
  카드.append(머리);

  const 설명글 = document.createElement("p");
  설명글.className = "edit-desc";
  설명글.textContent = 설명;
  카드.appendChild(설명글);
  return 카드;
}

function 기본정보카드(프로필) {
  const 카드 = 카드틀(
    "0",
    "기본 정보",
    "다른 학생에게 보일 닉네임과 소개, 지금 참여할 수 있는지를 적어 주세요."
  );
  카드.id = "card-basic";

  const 닉네임묶음 = document.createElement("div");
  닉네임묶음.className = "field";
  const 닉네임라벨 = document.createElement("label");
  닉네임라벨.htmlFor = "nickname-input";
  닉네임라벨.textContent = "닉네임";
  const 닉네임칸 = document.createElement("input");
  닉네임칸.id = "nickname-input";
  닉네임칸.type = "text";
  닉네임칸.maxLength = 10;
  닉네임칸.value = 프로필.닉네임 || "";
  닉네임칸.autocomplete = "off";
  const 닉네임오류 = document.createElement("p");
  닉네임오류.id = "nickname-error";
  닉네임오류.className = "field-error";
  닉네임오류.hidden = true;
  닉네임칸.addEventListener("input", function () {
    닉네임오류.hidden = true;
  });
  닉네임묶음.append(닉네임라벨, 닉네임칸, 닉네임오류);

  const 소개묶음 = document.createElement("div");
  소개묶음.className = "field";
  const 소개라벨 = document.createElement("label");
  소개라벨.htmlFor = "intro-input";
  소개라벨.textContent = "한 줄 소개";
  const 소개칸 = document.createElement("textarea");
  소개칸.id = "intro-input";
  소개칸.maxLength = 50;
  소개칸.rows = 3;
  소개칸.value = 프로필.소개 || "";
  const 글자수 = document.createElement("p");
  글자수.id = "intro-count";
  글자수.className = "char-count";
  글자수.textContent = 소개칸.value.length + "/50";
  소개칸.addEventListener("input", function () {
    if (소개칸.value.length > 50) {
      소개칸.value = 소개칸.value.slice(0, 50);
    }
    글자수.textContent = 소개칸.value.length + "/50";
  });
  소개묶음.append(소개라벨, 소개칸, 글자수);

  const 상태제목 = document.createElement("p");
  상태제목.className = "sub-label";
  상태제목.textContent = "참여 상태";
  const 상태묶음 = document.createElement("div");
  상태묶음.id = "status-pills";
  상태묶음.className = "pill-list";
  내정보선택지.참여상태.forEach(function (문구) {
    const 버튼 = 알약만들기(문구, 프로필.참여상태 === 문구);
    버튼.addEventListener("click", function () {
      하나만토글(버튼, 상태묶음);
    });
    상태묶음.appendChild(버튼);
  });

  카드.append(닉네임묶음, 소개묶음, 상태제목, 상태묶음, 온도공개스위치(프로필.showTemp !== false));
  return 카드;
}

// 값이 없으면 공개로 본다. 저장은 기존 프로필 값과 함께 올린다.
function 온도공개스위치(켜짐) {
  const 묶음 = document.createElement("div");
  묶음.className = "temp-share";

  const 줄 = document.createElement("div");
  줄.className = "temp-share-row";

  const 글 = document.createElement("p");
  글.textContent = "같은 공모전을 담은 학생에게 협업 온도 공개하기";

  const 버튼 = document.createElement("button");
  버튼.id = "temp-share-switch";
  버튼.type = "button";
  버튼.className = "temp-share-switch";
  버튼.setAttribute("role", "switch");
  버튼.setAttribute("aria-checked", 켜짐 ? "true" : "false");
  버튼.setAttribute("aria-label", "같은 공모전을 담은 학생에게 협업 온도 공개하기");
  버튼.addEventListener("click", function () {
    const 다음 = 버튼.getAttribute("aria-checked") !== "true";
    버튼.setAttribute("aria-checked", 다음 ? "true" : "false");
  });

  const 안내 = document.createElement("p");
  안내.className = "temp-share-note";
  안내.textContent = "켜 두면 같은 공모전을 담은 학생이 내 프로필에서 협업 온도와 많이 받은 칭찬을 볼 수 있어요.";

  줄.append(글, 버튼);
  묶음.append(줄, 안내);
  return 묶음;
}

function 복수카드(설정) {
  const 카드 = 카드틀(설정.번호, 설정.제목, 설정.설명);
  if (설정.최대) {
    const 개수 = document.createElement("p");
    개수.className = "pick-count";
    카드.querySelector(".edit-card-head").appendChild(개수);
  }

  const 범위 = document.createElement("div");
  범위.className = "pill-scope";
  const 안내 = document.createElement("p");
  안내.className = "field-error";
  안내.hidden = true;
  안내.textContent = "최대 5개까지 고를 수 있어요";

  선택목록그리기(범위, 설정.목록, 설정.선택됨 || [], function (버튼) {
    여러개토글(버튼, 범위, 설정);
  });

  카드.append(범위, 안내);
  개수갱신(카드, 설정.최대);
  return 카드;
}

function 시간카드(프로필) {
  const 카드 = 카드틀(
    "3",
    "주 활동 시간대",
    "활동할 수 있는 요일과 시간, 선호하는 만남 방식을 골라 주세요."
  );

  카드.appendChild(소제목("활동 가능 요일"));
  const 요일묶음 = document.createElement("div");
  요일묶음.id = "day-pills";
  요일묶음.className = "pill-list pill-scope";
  내정보선택지.요일.forEach(function (문구) {
    const 버튼 = 알약만들기(문구, (프로필.요일 || []).indexOf(문구) !== -1);
    버튼.addEventListener("click", function () {
      여러개토글(버튼, 요일묶음, { 단독문구: 단독선택문구.요일 });
      시간줄그리기();
    });
    요일묶음.appendChild(버튼);
  });

  const 시간영역 = document.createElement("div");
  시간영역.id = "time-rows";

  카드.appendChild(요일묶음);
  카드.appendChild(시간영역);
  카드.appendChild(소제목("선호 활동 방식"));

  const 방식묶음 = document.createElement("div");
  방식묶음.id = "meet-pills";
  방식묶음.className = "pill-list";
  내정보선택지.활동방식.forEach(function (문구) {
    const 버튼 = 알약만들기(문구, 프로필.활동방식 === 문구);
    버튼.addEventListener("click", function () {
      하나만토글(버튼, 방식묶음);
    });
    방식묶음.appendChild(버튼);
  });
  카드.appendChild(방식묶음);

  window.setTimeout(시간줄그리기, 0);
  return 카드;
}

function 연락카드(프로필) {
  const 카드 = 카드틀(
    "4",
    "연락 방법",
    "선호하는 연락 수단과 소통 스타일을 골라 주세요. 전화번호나 아이디는 받지 않아요."
  );

  카드.appendChild(소제목("선호 연락 수단"));
  const 수단 = document.createElement("div");
  수단.className = "pill-list pill-scope";
  내정보선택지.연락수단.forEach(function (문구) {
    const 버튼 = 알약만들기(문구, (프로필.연락수단 || []).indexOf(문구) !== -1);
    버튼.addEventListener("click", function () {
      여러개토글(버튼, 수단, { 단독문구: 단독선택문구.연락수단 });
    });
    수단.appendChild(버튼);
  });

  카드.appendChild(수단);
  카드.appendChild(소제목("연락 스타일"));
  const 스타일 = document.createElement("div");
  스타일.id = "contact-style-pills";
  스타일.className = "pill-list pill-scope";
  내정보선택지.연락스타일.forEach(function (문구) {
    const 버튼 = 알약만들기(문구, (프로필.연락스타일 || []).indexOf(문구) !== -1);
    버튼.addEventListener("click", function () {
      여러개토글(버튼, 스타일, {});
    });
    스타일.appendChild(버튼);
  });
  카드.appendChild(스타일);
  return 카드;
}

function AI카드(프로필) {
  const 카드 = 카드틀(
    "5",
    "사용 AI",
    "자주 쓰는 AI를 고르고, 유료인지 무료인지 표시해 주세요."
  );
  카드.id = "card-ai";
  const 목록 = document.createElement("div");
  목록.className = "ai-list";

  내정보선택지.AI.forEach(function (이름) {
    const 저장 = (프로필.AI || []).find(function (항목) {
      return 항목 && 항목.이름 === 이름;
    });
    목록.appendChild(AI줄만들기(이름, 저장));
  });

  카드.appendChild(목록);
  return 카드;
}

function AI줄만들기(이름, 저장) {
  const 줄 = document.createElement("div");
  줄.className = "ai-row";
  줄.dataset.ai = 이름;

  const 버튼 = 알약만들기(이름, Boolean(저장));
  버튼.classList.add("ai-pill");
  버튼.addEventListener("click", function () {
    const 켤까 = 버튼.getAttribute("aria-pressed") !== "true";
    버튼.setAttribute("aria-pressed", 켤까 ? "true" : "false");
    요금묶음.hidden = !켤까;
    if (기타칸) {
      기타칸.hidden = !켤까;
    }
    if (!켤까) {
      요금묶음.querySelectorAll(".pill").forEach(function (요금) {
        요금.setAttribute("aria-pressed", "false");
      });
      오류.hidden = true;
    }
  });

  const 요금묶음 = document.createElement("div");
  요금묶음.className = "pill-list fee-pills";
  요금묶음.hidden = !저장;
  ["유료", "무료"].forEach(function (문구) {
    const 요금 = 알약만들기(문구, 저장 && 저장.이용 === 문구);
    요금.addEventListener("click", function () {
      하나만토글(요금, 요금묶음);
      오류.hidden = true;
    });
    요금묶음.appendChild(요금);
  });

  let 기타칸 = null;
  if (이름 === "기타 AI") {
    기타칸 = document.createElement("input");
    기타칸.className = "ai-extra";
    기타칸.type = "text";
    기타칸.maxLength = 15;
    기타칸.placeholder = "AI 이름";
    기타칸.value = 저장 && 저장.기타이름 ? 저장.기타이름 : "";
    기타칸.hidden = !저장;
  }

  const 오류 = document.createElement("p");
  오류.className = "field-error";
  오류.hidden = true;
  오류.textContent = "유료인지 무료인지 골라 주세요.";

  줄.append(버튼, 요금묶음);
  if (기타칸) {
    줄.appendChild(기타칸);
  }
  줄.appendChild(오류);
  return 줄;
}

function 관심카드(프로필) {
  const 카드 = 카드틀("6", "관심 분야", "관심 있는 분야를 골라 주세요.");
  const 범위 = document.createElement("div");
  범위.className = "pill-scope";
  선택목록그리기(범위, 내정보선택지.관심분야, 프로필.관심분야 || [], function (버튼) {
    여러개토글(버튼, 범위, { 단독문구: 단독선택문구.관심분야 });
  });
  카드.appendChild(범위);
  return 카드;
}

function 소제목(글) {
  const 제목 = document.createElement("p");
  제목.className = "sub-label";
  제목.textContent = 글;
  return 제목;
}

function 선택목록그리기(범위, 목록, 선택됨, 누를때) {
  const 묶음인가 = 목록.length > 0 && typeof 목록[0] === "object";
  if (!묶음인가) {
    const 줄 = document.createElement("div");
    줄.className = "pill-list";
    목록.forEach(function (문구) {
      줄.appendChild(선택알약(문구, 선택됨, 누를때));
    });
    범위.appendChild(줄);
    return;
  }

  목록.forEach(function (묶음) {
    const 제목 = document.createElement("p");
    제목.className = "sub-label";
    제목.textContent = 묶음.제목;
    const 줄 = document.createElement("div");
    줄.className = "pill-list";
    묶음.항목.forEach(function (문구) {
      줄.appendChild(선택알약(문구, 선택됨, 누를때));
    });
    범위.append(제목, 줄);
  });
}

function 선택알약(문구, 선택됨, 누를때) {
  const 버튼 = 알약만들기(문구, 선택됨.indexOf(문구) !== -1);
  버튼.addEventListener("click", function () {
    누를때(버튼);
  });
  return 버튼;
}

function 알약만들기(문구, 선택됨) {
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "pill";
  버튼.textContent = 문구;
  버튼.dataset.value = 문구;
  버튼.setAttribute("aria-pressed", 선택됨 ? "true" : "false");
  return 버튼;
}

// ----- 선택 동작 -----

function 하나만토글(버튼, 묶음) {
  const 이미선택 = 버튼.getAttribute("aria-pressed") === "true";
  묶음.querySelectorAll(".pill").forEach(function (다른버튼) {
    다른버튼.setAttribute("aria-pressed", "false");
  });
  if (!이미선택) {
    버튼.setAttribute("aria-pressed", "true");
  }
}

function 여러개토글(버튼, 범위, 설정) {
  const 이미선택 = 버튼.getAttribute("aria-pressed") === "true";
  const 카드 = 버튼.closest(".edit-card");
  const 안내 = 카드 ? 카드.querySelector(".field-error") : null;

  if (이미선택) {
    버튼.setAttribute("aria-pressed", "false");
    if (안내) {
      안내.hidden = true;
    }
    개수갱신(카드, 설정.최대);
    return;
  }

  const 선택수 = 범위.querySelectorAll('.pill[aria-pressed="true"]').length;
  if (설정.최대 && 선택수 >= 설정.최대) {
    if (안내) {
      안내.hidden = false;
    }
    return;
  }

  if (설정.단독문구) {
    if (버튼.dataset.value === 설정.단독문구) {
      범위.querySelectorAll('.pill[aria-pressed="true"]').forEach(function (다른버튼) {
        다른버튼.setAttribute("aria-pressed", "false");
      });
    } else {
      범위.querySelectorAll(".pill").forEach(function (다른버튼) {
        if (다른버튼.dataset.value === 설정.단독문구) {
          다른버튼.setAttribute("aria-pressed", "false");
        }
      });
    }
  }

  버튼.setAttribute("aria-pressed", "true");
  if (안내) {
    안내.hidden = true;
  }
  개수갱신(카드, 설정.최대);
}

function 개수갱신(카드, 최대) {
  if (!카드 || !최대) {
    return;
  }
  const 개수칸 = 카드.querySelector(".pick-count");
  if (!개수칸) {
    return;
  }
  const 선택수 = 카드.querySelectorAll('.pill-scope .pill[aria-pressed="true"]').length;
  개수칸.textContent = 선택수 + "/" + 최대 + "개 선택";
}

function 시간줄그리기() {
  const 영역 = document.getElementById("time-rows");
  if (!영역) {
    return;
  }
  const 요일목록 = 눌린값(document.getElementById("day-pills"));
  영역.replaceChildren();

  요일목록.forEach(function (요일) {
    const 상자 = document.createElement("div");
    상자.className = "time-block";
    const 제목 = document.createElement("p");
    제목.className = "sub-label";
    제목.textContent = 시간줄제목(요일);

    const 줄 = document.createElement("div");
    줄.className = "pill-list pill-scope";
    const 기억 = 고른시간[요일] || [];
    내정보선택지.시간.forEach(function (문구) {
      const 버튼 = 알약만들기(문구, 기억.indexOf(문구) !== -1);
      버튼.addEventListener("click", function () {
        여러개토글(버튼, 줄, { 단독문구: 단독선택문구.시간 });
        고른시간[요일] = 눌린값(줄);
      });
      줄.appendChild(버튼);
    });

    상자.append(제목, 줄);
    영역.appendChild(상자);
  });
}

function 시간줄제목(요일) {
  if (요일 === "요일 상관없어요") {
    return "요일 상관없이 가능한 시간";
  }
  return 요일 + "에 가능한 시간";
}

function 눌린값(범위) {
  if (!범위) {
    return [];
  }
  return Array.from(범위.querySelectorAll('.pill[aria-pressed="true"]')).map(function (버튼) {
    return 버튼.dataset.value;
  });
}

function 하나값(범위) {
  const 목록 = 눌린값(범위);
  return 목록.length > 0 ? 목록[0] : "";
}

// ----- 저장 -----

function 저장하기() {
  const 닉네임칸 = document.getElementById("nickname-input");
  const 닉네임 = 닉네임칸.value.trim();
  const 닉네임오류 = document.getElementById("nickname-error");

  if (닉네임.length < 2 || 닉네임.length > 10) {
    닉네임오류.textContent = "닉네임은 2~10자로 입력해 주세요.";
    닉네임오류.hidden = false;
    문제로이동(document.getElementById("card-basic"));
    닉네임칸.focus();
    return;
  }

  닉네임오류.hidden = true;
  const 버튼 = document.getElementById("save-edit");
  const 상태 = document.getElementById("save-status");
  버튼.disabled = true;
  if (상태) {
    상태.hidden = true;
  }

  닉네임사용중(닉네임, 현재공개아이디).then(function (사용중) {
    if (사용중) {
      닉네임오류.textContent = "이미 쓰고 있는 닉네임이에요";
      닉네임오류.hidden = false;
      문제로이동(document.getElementById("card-basic"));
      닉네임칸.focus();
      return;
    }

    const AI목록 = 고른AI();
    const 요금빠짐 = AI목록.find(function (항목) {
      return !항목.이용;
    });
    if (요금빠짐) {
      const 줄 = document.querySelector('.ai-row[data-ai="' + 요금빠짐.이름 + '"]');
      줄.querySelector(".field-error").hidden = false;
      문제로이동(줄);
      return;
    }

    const 요일 = 눌린값(document.getElementById("day-pills"));
    const 시간 = {};
    요일.forEach(function (요일명) {
      시간[요일명] = 고른시간[요일명] || [];
    });

    const 공개스위치 = document.getElementById("temp-share-switch");
    const 프로필 = Object.assign({}, 수정원본, {
      닉네임: 닉네임,
      소개: document.getElementById("intro-input").value.trim().slice(0, 50),
      참여상태: 하나값(document.getElementById("status-pills")),
      강점: 카드안선택("1. 강점"),
      성격: 카드안선택("2. 성격 및 협업 스타일"),
      요일: 요일,
      시간: 시간,
      활동방식: 하나값(document.getElementById("meet-pills")),
      연락수단: 카드안선택("4. 연락 방법", 0),
      연락스타일: 눌린값(document.getElementById("contact-style-pills")),
      AI: AI목록,
      관심분야: 카드안선택("6. 관심 분야"),
      활동목적: 카드안선택("7. 활동 목적"),
      준비공모전: 눌린값(document.getElementById("preparing-pills")),
      showTemp: !공개스위치 || 공개스위치.getAttribute("aria-checked") === "true"
    });

    return saveProfile(현재공개아이디, 프로필).then(function () {
      세션닉네임바꾸기(닉네임);
      if (상태) {
        상태.textContent = "저장했어요";
        상태.hidden = false;
      }
    });
  }).catch(function () {
    if (상태) {
      상태.textContent = "저장하지 못했어요. 다시 시도해 주세요.";
      상태.hidden = false;
    }
  }).then(function () {
    버튼.disabled = false;
  });
}

function 카드안선택(제목글, 묶음순서) {
  const 카드 = 제목으로카드찾기(제목글);
  if (!카드) {
    return [];
  }
  const 범위목록 = 카드.querySelectorAll(".pill-scope");
  if (typeof 묶음순서 === "number") {
    return 눌린값(범위목록[묶음순서]);
  }
  const 값 = [];
  범위목록.forEach(function (범위) {
    눌린값(범위).forEach(function (문구) {
      값.push(문구);
    });
  });
  return 값;
}

function 제목으로카드찾기(제목글) {
  return Array.from(document.querySelectorAll(".edit-card")).find(function (카드) {
    const 제목 = 카드.querySelector("h2");
    return 제목 && 제목.textContent === 제목글;
  });
}

function 고른AI() {
  const 목록 = [];
  document.querySelectorAll(".ai-row").forEach(function (줄) {
    const 버튼 = 줄.querySelector(".ai-pill");
    if (버튼.getAttribute("aria-pressed") !== "true") {
      return;
    }
    const 요금 = 줄.querySelector('.fee-pills .pill[aria-pressed="true"]');
    const 기타 = 줄.querySelector(".ai-extra");
    목록.push({
      이름: 줄.dataset.ai,
      이용: 요금 ? 요금.dataset.value : "",
      기타이름: 기타 ? 기타.value.trim().slice(0, 15) : ""
    });
  });
  return 목록;
}

function 문제로이동(요소) {
  요소.scrollIntoView({ behavior: "smooth", block: "center" });
}

function 세션닉네임바꾸기(닉네임) {
  if (typeof 상단닉네임표시 === "function") {
    상단닉네임표시(닉네임);
    return;
  }
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    return;
  }
  학생.닉네임 = 닉네임;
  sessionStorage.setItem(로그인저장키, JSON.stringify(학생));
}
