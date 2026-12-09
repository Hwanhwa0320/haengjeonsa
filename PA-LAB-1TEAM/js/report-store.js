// 신고와 이용 정지.
// 학생은 공개아이디로만 구분한다. 학번과 생년월일은 저장하지 않는다.
// 신고 내용과 정지 사유는 관리자 화면에서만 읽는다.

const 신고저장키 = "행정사_신고";
const 정지저장키 = "행정사_정지";

const 신고사유목록 = [
  "연락 없이 활동에 빠져요",
  "불쾌한 말이나 행동을 했어요",
  "프로필이 거짓이에요",
  "홍보·스팸이에요",
  "기타"
];

function 신고목록() {
  try {
    const 값 = JSON.parse(localStorage.getItem(신고저장키) || "[]");
    if (!Array.isArray(값)) {
      return [];
    }
    return 값.filter(function (항목) {
      return 항목 && 항목.id && 항목.신고자 && 항목.대상;
    });
  } catch (오류) {
    return [];
  }
}

function 신고저장(목록) {
  localStorage.setItem(신고저장키, JSON.stringify(목록));
}

function 정지원본() {
  try {
    const 값 = JSON.parse(localStorage.getItem(정지저장키) || "[]");
    if (!Array.isArray(값)) {
      return [];
    }
    return 값.filter(function (항목) {
      return 항목 && 항목.대상;
    });
  } catch (오류) {
    return [];
  }
}

function 정지저장(목록) {
  localStorage.setItem(정지저장키, JSON.stringify(목록));
}

// 끝난 정지는 목록에서 빼서, 그 학생은 다시 로그인할 수 있게 한다.
function 정지목록() {
  const 지금 = new Date();
  const 원본 = 정지원본();
  const 유효 = 원본.filter(function (항목) {
    if (!항목.종료) {
      return true;
    }
    const 끝 = new Date(항목.종료);
    return !isNaN(끝.getTime()) && 끝 > 지금;
  });
  if (유효.length !== 원본.length) {
    정지저장(유효);
  }
  return 유효;
}

function 정지정보(공개아이디) {
  if (!공개아이디) {
    return null;
  }
  return 정지목록().find(function (항목) {
    return 항목.대상 === 공개아이디;
  }) || null;
}

function 정지중인가(공개아이디) {
  return !!정지정보(공개아이디);
}

// 같은 학생을 신고했고 아직 처리 전이면 참이다.
function 처리전신고있나(신고자, 대상) {
  return 신고목록().some(function (항목) {
    return 항목.신고자 === 신고자 && 항목.대상 === 대상 && 항목.상태 === "처리 전";
  });
}

function 신고추가(신고자, 대상, 사유, 설명) {
  const 목록 = 신고목록();
  const 항목 = {
    id: "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    신고자: 신고자,
    대상: 대상,
    사유: 사유,
    설명: 설명 || "",
    시간: 지금시각글(),
    상태: "처리 전"
  };
  목록.unshift(항목);
  신고저장(목록);
  return 항목;
}

function 신고상태바꾸기(아이디, 상태) {
  const 목록 = 신고목록().map(function (항목) {
    if (항목.id !== 아이디) {
      return 항목;
    }
    return Object.assign({}, 항목, { 상태: 상태 });
  });
  신고저장(목록);
}

// 기간은 "7일", "30일", "무기한". 이미 정지 중이면 이번 기간으로 다시 적는다.
function 이용정지하기(공개아이디, 사유, 기간) {
  const 목록 = 정지목록().filter(function (항목) {
    return 항목.대상 !== 공개아이디;
  });
  목록.unshift({
    대상: 공개아이디,
    사유: 사유 || "",
    시작: 지금시각글(),
    종료: 정지종료시각(기간)
  });
  정지저장(목록);
}

function 정지해제(공개아이디) {
  정지저장(정지목록().filter(function (항목) {
    return 항목.대상 !== 공개아이디;
  }));
}

function 정지종료시각(기간) {
  if (기간 === "무기한") {
    return "";
  }
  const 날 = 기간 === "30일" ? 30 : 7;
  const 끝 = new Date();
  끝.setDate(끝.getDate() + 날);
  return 시각글(끝);
}

function 지금시각글() {
  return 시각글(new Date());
}

function 시각글(시각) {
  const 월 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  const 시 = String(시각.getHours()).padStart(2, "0");
  const 분 = String(시각.getMinutes()).padStart(2, "0");
  const 초 = String(시각.getSeconds()).padStart(2, "0");
  return 시각.getFullYear() + "-" + 월 + "-" + 일 + "T" + 시 + ":" + 분 + ":" + 초;
}

function 보일시각(값) {
  if (!값) {
    return "무기한";
  }
  const 시각 = new Date(값);
  if (isNaN(시각.getTime())) {
    return "";
  }
  const 월 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  const 시 = String(시각.getHours()).padStart(2, "0");
  const 분 = String(시각.getMinutes()).padStart(2, "0");
  return 시각.getFullYear() + "." + 월 + "." + 일 + " " + 시 + ":" + 분;
}

// 로그인 화면에만 보여 주는 안내. 사유는 적지 않는다.
function 정지로그인안내(정지) {
  const 끝 = 정지 && 정지.종료 ? 보일시각(정지.종료) : "무기한";
  return "이용이 제한된 계정이에요. 학생회에 문의해 주세요. 제한 종료: " + 끝;
}
