// 학생 프로필은 Supabase profiles 표에 둔다.
// 학번, 이름, 생년월일은 이 파일에서 서버로 보내지 않는다.
// 로그인 확인은 data/students.js가 그대로 맡는다.

const 프로필연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

// 이번 화면에서 이미 받아 둔 프로필. 채팅 닉네임처럼 바로 그려야 하는 곳이 읽는다.
// localStorage에는 넣지 않는다.
const 프로필캐시 = {};

function 프로필클라이언트() {
  if (!window.sb) {
    throw new Error(프로필연결문구);
  }
  return window.sb;
}

function 공개아이디로찾기(공개아이디) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  return 명단.find(function (사람) {
    return 사람.공개아이디 === 공개아이디;
  }) || null;
}

// 로그인한 학생 기록에서 공개아이디만 고른다. 학번은 이 브라우저 안에서만 쓴다.
function 공개아이디확보(학생) {
  if (!학생) {
    return "";
  }
  if (학생.공개아이디) {
    return 학생.공개아이디;
  }
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 사람 = 명단.find(function (항목) {
    return 항목.학번 === 학생.학번;
  });
  return 사람 ? 사람.공개아이디 : "";
}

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

// data/students.js에 적어 둔 처음 프로필. 서버에 없는 학생에게 보여 준다.
function 기본프로필(사람) {
  const 프로필 = 빈프로필(사람 && 사람.닉네임);
  if (!사람) {
    return 프로필;
  }
  프로필.소개 = 사람.소개 || "";
  프로필.참여상태 = 사람.참여상태 || "";
  프로필.강점 = 사람.강점 ? 사람.강점.slice() : [];
  프로필.성격 = 사람.성격 ? 사람.성격.slice() : [];
  프로필.요일 = 사람.요일 ? 사람.요일.slice() : [];
  프로필.시간 = 사람.시간 ? Object.assign({}, 사람.시간) : {};
  프로필.활동방식 = 사람.활동방식 || "";
  프로필.연락수단 = 사람.연락수단 ? 사람.연락수단.slice() : [];
  프로필.연락스타일 = 사람.연락스타일 ? 사람.연락스타일.slice() : [];
  프로필.AI = 사람.AI ? 사람.AI.slice() : [];
  프로필.관심분야 = 사람.관심분야 ? 사람.관심분야.slice() : [];
  프로필.활동목적 = 사람.활동목적 ? 사람.활동목적.slice() : [];
  프로필.준비공모전 = 사람.준비공모전 ? 사람.준비공모전.slice() : [];
  return 프로필;
}

function 캐시넣기(공개아이디, 프로필) {
  if (공개아이디) {
    프로필캐시[공개아이디] = 프로필;
  }
}

// 서버에서 받은 줄을 화면이 쓰던 모양으로 되돌린다.
function 행을프로필(행) {
  const 사람 = 공개아이디로찾기(행.user_id);
  const 프로필 = 기본프로필(사람);
  const 데이터 = 행.data && typeof 행.data === "object" && !Array.isArray(행.data) ? 행.data : {};
  Object.keys(데이터).forEach(function (키) {
    if (키 === "학번" || 키 === "이름" || 키 === "생년월일" || 키 === "학년" || 키 === "공개아이디") {
      return;
    }
    프로필[키] = 데이터[키];
  });
  프로필.닉네임 = 행.nickname || 프로필.닉네임;
  프로필.참여상태 = 행.participation || "";
  return 프로필;
}

// nickname, participation 말고 나머지를 data에 넣는다.
function 데이터만(프로필) {
  const 복사 = Object.assign({}, 프로필 || {});
  delete 복사.닉네임;
  delete 복사.참여상태;
  delete 복사.학번;
  delete 복사.이름;
  delete 복사.생년월일;
  delete 복사.학년;
  delete 복사.공개아이디;
  return 복사;
}

function 없는줄인가(오류) {
  if (!오류) {
    return false;
  }
  const 글 = 오류.message || "";
  return 오류.code === "PGRST116" || 글.indexOf("0 rows") !== -1;
}

function 기본넣고(공개아이디) {
  const 프로필 = 기본프로필(공개아이디로찾기(공개아이디));
  캐시넣기(공개아이디, 프로필);
  return 프로필;
}

// 한 학생. 표에 없으면 기본 프로필을 돌려준다. 연결이 끊기면 오류를 던진다.
async function getProfile(userId) {
  const 결과 = await 프로필클라이언트()
    .from("profiles")
    .select("user_id, nickname, participation, data")
    .eq("user_id", userId)
    .maybeSingle();
  if (결과.error) {
    if (없는줄인가(결과.error)) {
      return 기본넣고(userId);
    }
    throw 결과.error;
  }
  if (!결과.data) {
    return 기본넣고(userId);
  }
  const 프로필 = 행을프로필(결과.data);
  캐시넣기(userId, 프로필);
  return 프로필;
}

// 안내창용. 학생이 직접 적은 항목만 본다.
// 닉네임, 공개 아이디, 온도 공개(showTemp) 같은 기본값은 작성으로 치지 않는다.
// 행이 없으면 아직 저장하지 않은 학생이다. 연결이 끊기면 미작성으로 보지 않고 오류를 던진다.
const 프로필작성항목 = [
  "소개",
  "강점",
  "성격",
  "요일",
  "시간",
  "활동방식",
  "연락수단",
  "연락스타일",
  "AI",
  "관심분야",
  "활동목적"
];

function 안내값비었나(값) {
  if (값 == null) {
    return true;
  }
  if (typeof 값 === "string") {
    return 값.trim() === "";
  }
  if (Array.isArray(값)) {
    return 값.every(안내값비었나);
  }
  if (typeof 값 === "object") {
    const 키들 = Object.keys(값);
    if (키들.length === 0) {
      return true;
    }
    return 키들.every(function (키) {
      return 안내값비었나(값[키]);
    });
  }
  return false;
}

// true면 강점·소개 등을 이미 적어 둔 학생이다.
async function 프로필작성여부(userId) {
  if (!userId) {
    throw new Error(프로필연결문구);
  }
  const 결과 = await 프로필클라이언트()
    .from("profiles")
    .select("user_id, data")
    .eq("user_id", userId)
    .maybeSingle();
  if (결과.error) {
    if (없는줄인가(결과.error)) {
      return false;
    }
    throw 결과.error;
  }
  if (!결과.data) {
    return false;
  }
  const 데이터 = 결과.data.data;
  if (데이터 == null) {
    return false;
  }
  if (typeof 데이터 !== "object" || Array.isArray(데이터)) {
    throw new Error(프로필연결문구);
  }
  return 프로필작성항목.some(function (키) {
    return !안내값비었나(데이터[키]);
  });
}

// 최초 안내 기록. true면 이번에 처음 보여 주면 된다.
// 미작성인 학생에게, 안내창을 띄우기 직전에만 호출한다.
async function 프로필안내청구(userId) {
  if (!userId) {
    throw new Error(프로필연결문구);
  }
  const 결과 = await 프로필클라이언트().rpc("claim_profile_intro", { p_user: userId });
  if (결과.error || typeof 결과.data !== "boolean") {
    throw 결과.error || new Error(프로필연결문구);
  }
  return 결과.data;
}

// 협업 온도. 계산은 이미 있는 get_temperature가 한다.
// 평가가 없으면 서버가 36.5를 준다. 연결이 실패하면 숫자를 만들지 않는다.
async function getTemperature(userId) {
  if (!userId) {
    throw new Error(프로필연결문구);
  }
  const 결과 = await 프로필클라이언트().rpc("get_temperature", { p_user: userId });
  if (결과.error) {
    throw 결과.error;
  }
  const 값 = typeof 결과.data === "number" ? 결과.data : Number(결과.data);
  if (!Number.isFinite(값)) {
    throw new Error(프로필연결문구);
  }
  return 값;
}

// 많이 받은 칭찬. 코드만 받아 아이콘과 문장으로 바꾼다. 개수와 준 사람은 담지 않는다.
async function getTopPraises(userId) {
  if (!userId) {
    return [];
  }
  const 결과 = await 프로필클라이언트().rpc("get_top_praises", { p_user: userId });
  if (결과.error) {
    throw 결과.error;
  }
  const 원본 = Array.isArray(결과.data) ? 결과.data : [];
  const 목록 = typeof PRAISE_OPTIONS === "undefined" ? [] : PRAISE_OPTIONS;
  const 칭찬 = [];
  원본.forEach(function (값) {
    if (칭찬.length >= 3) {
      return;
    }
    const 코드 = typeof 값 === "string" ? 값 : (값 && (값.code || 값.id)) || "";
    const 찾음 = 목록.find(function (항목) {
      return 항목 && 항목.code === 코드;
    });
    if (!찾음 || !찾음.text) {
      return;
    }
    칭찬.push({
      icon: 찾음.icon || "",
      text: 찾음.text
    });
  });
  return 칭찬;
}

// 여러 학생을 한 번에 읽는다. 없는 학생은 기본 프로필로 채운다.
async function getProfiles(userIds) {
  const 아이디들 = [];
  (userIds || []).forEach(function (아이디) {
    if (아이디 && 아이디들.indexOf(아이디) === -1) {
      아이디들.push(아이디);
    }
  });
  const 맵 = {};
  if (아이디들.length === 0) {
    return 맵;
  }
  const 결과 = await 프로필클라이언트()
    .from("profiles")
    .select("user_id, nickname, participation, data")
    .in("user_id", 아이디들);
  if (결과.error) {
    throw 결과.error;
  }
  (결과.data || []).forEach(function (행) {
    const 프로필 = 행을프로필(행);
    맵[행.user_id] = 프로필;
    캐시넣기(행.user_id, 프로필);
  });
  아이디들.forEach(function (아이디) {
    if (!맵[아이디]) {
      맵[아이디] = 기본넣고(아이디);
    }
  });
  return 맵;
}

// 닉네임, 참여 상태, 나머지 JSON만 올린다. 같은 user_id가 있으면 그 줄을 고친다.
async function saveProfile(userId, profile) {
  const 닉네임 = String((profile && profile.닉네임) || "").trim();
  if (!userId || 닉네임.length < 1 || 닉네임.length > 30) {
    throw new Error("저장하지 못했어요. 다시 시도해 주세요.");
  }
  const 행 = {
    user_id: userId,
    nickname: 닉네임,
    participation: String((profile && profile.참여상태) || ""),
    data: 데이터만(profile)
  };
  const 결과 = await 프로필클라이언트()
    .from("profiles")
    .upsert(행, { onConflict: "user_id" });
  if (결과.error) {
    throw 결과.error;
  }
  캐시넣기(userId, 행을프로필(행));
}

// 명단에 있는 기본 프로필을 올린다. 이미 있는 학생은 건드리지 않는다.
async function seedDefaultProfiles() {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 아이디들 = 명단.map(function (사람) {
    return 사람.공개아이디;
  });
  const 있음 = await 프로필클라이언트()
    .from("profiles")
    .select("user_id")
    .in("user_id", 아이디들);
  if (있음.error) {
    throw 있음.error;
  }
  const 있는아이디 = {};
  (있음.data || []).forEach(function (행) {
    있는아이디[행.user_id] = true;
  });
  const 새행 = 명단.filter(function (사람) {
    return !있는아이디[사람.공개아이디];
  }).map(function (사람) {
    const 프로필 = 기본프로필(사람);
    return {
      user_id: 사람.공개아이디,
      nickname: String(프로필.닉네임 || "").slice(0, 30),
      participation: 프로필.참여상태 || "",
      data: 데이터만(프로필)
    };
  });
  if (새행.length === 0) {
    return 0;
  }
  const 결과 = await 프로필클라이언트()
    .from("profiles")
    .upsert(새행, { onConflict: "user_id", ignoreDuplicates: true });
  if (결과.error) {
    throw 결과.error;
  }
  return 새행.length;
}

// 다른 학생의 저장 닉네임과 겹치는지 본다. 학번은 서버로 보내지 않는다.
async function 닉네임사용중(닉네임, 내공개아이디) {
  const 목표 = String(닉네임 || "").trim();
  if (!목표) {
    return false;
  }
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 맵 = await getProfiles(명단.map(function (사람) {
    return 사람.공개아이디;
  }));
  return 명단.some(function (사람) {
    const 프로필 = 맵[사람.공개아이디];
    return 사람.공개아이디 !== 내공개아이디 && 프로필 && 프로필.닉네임 === 목표;
  });
}

// 받아 둔 프로필이 있으면 그것을, 없으면 기본 프로필을 쓴다.
function 프로필원본(사람) {
  if (사람 && 사람.공개아이디 && 프로필캐시[사람.공개아이디]) {
    return 프로필캐시[사람.공개아이디];
  }
  return 기본프로필(사람);
}

// 예전에는 이 브라우저의 localStorage("행정사_프로필")에 학번별로 저장했다.
// 이제 쓰지 않는다. 어느 기기에서 보든 같게 하려고 Supabase만 쓴다.
// function 전체프로필() { return JSON.parse(localStorage.getItem("행정사_프로필") || "{}"); }
// function 내프로필(학번) { return 전체프로필()[학번] || null; }
// function 프로필저장하기(학번, 프로필) { localStorage.setItem("행정사_프로필", ...); }
