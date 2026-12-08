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
    활동목적: []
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
