// 프로필 카드 한 장을 만든다.
// 내 정보 화면과, 나중에 다른 학생 프로필 화면이 이 함수를 같이 쓴다.
// 학번, 생년월일, 전화번호, 아이디는 카드에 넣지 않는다.

function 프로필카드만들기(자료) {
  const 카드 = document.createElement("article");
  카드.className = "profile-card";
  카드.append(머리부분(자료), 구분선());

  카드.appendChild(태그구역("나의 강점", 자료.강점, "tag-blue"));
  카드.appendChild(태그구역("나의 성격", 자료.성격, "tag-green"));
  카드.appendChild(태그구역("주 활동 시간대", 활동시간태그(자료), "tag-gray"));
  카드.appendChild(태그구역("선호 연락 방법", 연락태그(자료), "tag-gray"));
  카드.appendChild(AI구역(자료.AI));
  카드.appendChild(태그구역("관심 분야", 자료.관심분야, "tag-purple"));
  카드.appendChild(태그구역("활동 목적", 자료.활동목적, "tag-gray"));
  카드.appendChild(태그구역("준비 중인 공모전", 자료.준비공모전, "tag-gray"));
  return 카드;
}

function 머리부분(자료) {
  const 머리 = document.createElement("div");
  머리.className = "profile-head";

  const 아이콘 = document.createElement("div");
  아이콘.className = "profile-avatar";
  아이콘.setAttribute("aria-hidden", "true");
  아이콘.innerHTML =
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"></circle><path d="M6 19.5c.6-3 2.8-4.8 6-4.8s5.4 1.8 6 4.8H6z"></path></svg>';

  const 글 = document.createElement("div");
  글.className = "profile-id";

  const 닉네임 = document.createElement("p");
  닉네임.className = "profile-name";
  닉네임.textContent = 자료.닉네임 || "";

  const 소속 = document.createElement("p");
  소속.className = "profile-meta";
  소속.textContent = (자료.학과 || "행정학과") + " · " + 자료.학년 + "학년";

  const 소개 = document.createElement("p");
  소개.className = 자료.소개 ? "profile-intro" : "profile-missing";
  소개.textContent = 자료.소개 || "아직 선택하지 않았어요";

  글.append(닉네임, 소속, 소개, 참여배지(자료.참여상태));

  const 본문 = document.createElement("div");
  본문.className = "profile-main";
  const 온도자리 = document.createElement("div");
  온도자리.id = "profile-temp";
  온도자리.className = "profile-temp";
  본문.append(온도자리, 글);
  머리.append(아이콘, 본문);
  return 머리;
}

function 참여배지(상태) {
  if (상태 === "팀원 모집 참여 가능") {
    return 배지("팀원 모집 참여 가능", "badge-open");
  }
  if (상태 === "지금은 참여가 어려워요") {
    return 배지("지금은 참여가 어려워요", "badge-closed");
  }
  const 없음 = document.createElement("p");
  없음.className = "profile-missing";
  없음.textContent = "아직 선택하지 않았어요";
  return 없음;
}

function 배지(글, 클래스) {
  const 표시 = document.createElement("span");
  표시.className = "status-badge " + 클래스;
  표시.textContent = 글;
  return 표시;
}

function 구분선() {
  return document.createElement("hr");
}

function 태그구역(제목글, 목록, 색클래스) {
  const 구역 = document.createElement("section");
  구역.className = "profile-block";
  const 제목 = document.createElement("h2");
  제목.textContent = 제목글;
  구역.appendChild(제목);

  if (목록 === null) {
    const 안내 = document.createElement("p");
    안내.className = "profile-missing";
    안내.textContent = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    구역.appendChild(안내);
    return 구역;
  }

  const 항목 = 목록 || [];
  if (항목.length === 0) {
    구역.appendChild(아직없음());
    return 구역;
  }

  const 줄 = document.createElement("div");
  줄.className = "tag-list";
  항목.forEach(function (문구) {
    const 태그 = document.createElement("span");
    태그.className = "tag " + 색클래스;
    태그.textContent = 문구;
    줄.appendChild(태그);
  });
  구역.appendChild(줄);
  return 구역;
}

function AI구역(목록) {
  const 구역 = document.createElement("section");
  구역.className = "profile-block";
  const 제목 = document.createElement("h2");
  제목.textContent = "사용 AI";
  구역.appendChild(제목);

  if (!목록 || 목록.length === 0) {
    구역.appendChild(아직없음());
    return 구역;
  }

  const 줄 = document.createElement("div");
  줄.className = "tag-list";
  목록.forEach(function (항목) {
    const 묶음 = document.createElement("span");
    묶음.className = "ai-view";
    const 이름 = document.createElement("span");
    이름.textContent = 항목.이름 === "기타 AI" && 항목.기타이름 ? 항목.기타이름 : 항목.이름;
    묶음.appendChild(이름);
    if (항목.이용 === "유료" || 항목.이용 === "무료") {
      묶음.appendChild(배지(항목.이용, 항목.이용 === "유료" ? "badge-open" : "badge-closed"));
    }
    줄.appendChild(묶음);
  });
  구역.appendChild(줄);
  return 구역;
}

function 아직없음() {
  const 글 = document.createElement("p");
  글.className = "profile-missing";
  글.textContent = "아직 선택하지 않았어요";
  return 글;
}

// 평일 + 저녁 → "평일 저녁". 시간을 안 고르면 요일만 남긴다.
function 활동시간태그(자료) {
  const 태그 = [];
  (자료.요일 || []).forEach(function (요일) {
    const 앞말 = 요일 === "요일 상관없어요" ? "요일 상관없이" : 요일;
    const 시간들 = (자료.시간 && 자료.시간[요일]) || [];
    if (시간들.length === 0) {
      태그.push(앞말);
      return;
    }
    시간들.forEach(function (시간) {
      태그.push(앞말 + " " + 시간짧은말(시간));
    });
  });
  if (자료.활동방식) {
    태그.push(자료.활동방식);
  }
  return 태그;
}

function 시간짧은말(문구) {
  const 공백 = 문구.indexOf(" ");
  const 본문 = 공백 === -1 ? 문구 : 문구.slice(공백 + 1);
  const 괄호 = 본문.indexOf(" (");
  return 괄호 === -1 ? 본문 : 본문.slice(0, 괄호);
}

function 연락태그(자료) {
  return (자료.연락수단 || []).concat(자료.연락스타일 || []);
}
