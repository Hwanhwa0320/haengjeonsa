// 학생별 내 정보를 이 브라우저에 저장한다.
// 키는 학번이지만, 화면에는 학번을 보여 주지 않는다.

const 프로필저장키 = "행정사_프로필";

function 빈프로필(닉네임) {
  return {
    닉네임: 닉네임 || "",
    소개: "",
    참여상태: "",
    강점: [],
    성격: [],
    요일: [],
    시간: {},
    활동방식: "",
    연락수단: [],
    연락스타일: [],
    AI: [],
    관심분야: [],
    활동목적: [],
    준비공모전: []
  };
}

function 전체프로필() {
  try {
    const 값 = JSON.parse(localStorage.getItem(프로필저장키) || "{}");
    if (!값 || typeof 값 !== "object" || Array.isArray(값)) {
      return {};
    }
    return 값;
  } catch (오류) {
    return {};
  }
}

function 내프로필(학번) {
  const 저장 = 전체프로필()[학번];
  if (!저장 || typeof 저장 !== "object") {
    return null;
  }
  return 저장;
}

function 공개아이디로찾기(공개아이디) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  return 명단.find(function (사람) {
    return 사람.공개아이디 === 공개아이디;
  }) || null;
}

// 저장한 프로필이 있으면 그걸, 없으면 명단의 가짜 프로필을 쓴다.
function 프로필원본(사람) {
  const 저장 = 내프로필(사람.학번);
  if (저장) {
    return Object.assign(빈프로필(사람.닉네임), 저장);
  }
  return Object.assign(빈프로필(사람.닉네임), {
    닉네임: 사람.닉네임,
    소개: 사람.소개 || "",
    참여상태: 사람.참여상태 || "",
    강점: 사람.강점 || [],
    성격: 사람.성격 || [],
    요일: 사람.요일 || [],
    시간: 사람.시간 || {},
    활동방식: 사람.활동방식 || "",
    연락수단: 사람.연락수단 || [],
    연락스타일: 사람.연락스타일 || [],
    AI: 사람.AI || [],
    관심분야: 사람.관심분야 || [],
    활동목적: 사람.활동목적 || [],
    준비공모전: 사람.준비공모전 || []
  });
}

function 프로필저장하기(학번, 프로필) {
  const 전체 = 전체프로필();
  전체[학번] = 프로필;
  localStorage.setItem(프로필저장키, JSON.stringify(전체));
}

// 다른 학생의 명단 닉네임, 또는 다른 학생이 저장한 닉네임과 같으면 참이다.
function 닉네임사용중(닉네임, 내학번) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 명단과같음 = 명단.some(function (학생) {
    return 학생.학번 !== 내학번 && 학생.닉네임 === 닉네임;
  });
  if (명단과같음) {
    return true;
  }

  const 전체 = 전체프로필();
  return Object.keys(전체).some(function (학번) {
    return 학번 !== 내학번 && 전체[학번] && 전체[학번].닉네임 === 닉네임;
  });
}
