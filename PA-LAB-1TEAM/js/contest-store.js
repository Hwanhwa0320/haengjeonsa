// 기본 공모전은 data/contests.js에 있고, 관리자가 추가한 공모전은 Supabase contests 표에 있다.
// 학생 화면은 숨긴 공모전을 보여 주지 않는다.

const 공모전연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
const 공모전저장실패문구 = "저장하지 못했어요. 다시 시도해 주세요.";

// getAllContests가 채워 둔 학생용 목록. localStorage에는 넣지 않는다.
let 공모전캐시 = null;

function 공모전클라이언트() {
  if (!window.sb) {
    throw new Error(공모전연결문구);
  }
  return window.sb;
}

function 기본공모전() {
  return (typeof 공모전목록 === "undefined" ? [] : 공모전목록).slice();
}

function 행을공모전(행) {
  const 데이터 = 행.data && typeof 행.data === "object" && !Array.isArray(행.data) ? 행.data : {};
  const 공모전 = Object.assign({}, 데이터);
  공모전.id = 행.id;
  공모전.숨김 = !!행.is_hidden;
  return 공모전;
}

// 기본 6개와, 숨기지 않은 추가 공모전을 합친다.
async function getAllContests() {
  const 결과 = await 공모전클라이언트()
    .from("contests")
    .select("id, data, is_hidden, created_at")
    .eq("is_hidden", false)
    .order("created_at", { ascending: true });
  if (결과.error) {
    throw 결과.error;
  }
  const 추가 = (결과.data || []).map(행을공모전);
  공모전캐시 = 기본공모전().concat(추가);
  return 공모전캐시.slice();
}

// 기본 공모전이거나, 숨기지 않은 Supabase 공모전 하나.
async function getContest(id) {
  if (!id) {
    return null;
  }
  const 기본 = 기본공모전().find(function (공모전) {
    return 공모전.id === id;
  });
  if (기본) {
    return 기본;
  }
  if (공모전캐시) {
    const 캐시 = 공모전캐시.find(function (공모전) {
      return 공모전.id === id;
    });
    if (캐시) {
      return 캐시;
    }
  }
  const 결과 = await 공모전클라이언트()
    .from("contests")
    .select("id, data, is_hidden, created_at")
    .eq("id", id)
    .maybeSingle();
  if (결과.error) {
    throw 결과.error;
  }
  if (!결과.data || 결과.data.is_hidden) {
    return null;
  }
  return 행을공모전(결과.data);
}

// 관리자 목록용. 숨긴 공모전도 포함한다.
async function getContestsForAdmin() {
  const 결과 = await 공모전클라이언트()
    .from("contests")
    .select("id, data, is_hidden, created_at")
    .order("created_at", { ascending: true });
  if (결과.error) {
    throw 결과.error;
  }
  const 추가 = (결과.data || []).map(행을공모전);
  공모전캐시 = 기본공모전().concat(추가.filter(function (공모전) {
    return !공모전.숨김;
  }));
  return 추가;
}

async function saveAdminContest(데이터, 아이디) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(공모전저장실패문구);
  }
  return 관리자함수("admin_save_contest", {
    p_id: 아이디 || null,
    p_data: 데이터
  });
}

async function deleteAdminContest(아이디) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(공모전저장실패문구);
  }
  return 관리자함수("admin_delete_contest", {
    p_id: 아이디
  });
}

async function setContestHidden(id, hidden) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(공모전저장실패문구);
  }
  return 관리자함수("admin_set_contest_hidden", {
    p_id: id,
    p_hidden: !!hidden
  });
}

// 팀 정원. 값이 없거나 2~6이 아니면 2~4명으로 본다.
function getTeamSize(공모전) {
  const 최소 = 팀인원숫자(공모전 && 공모전.minTeam);
  const 최대 = 팀인원숫자(공모전 && 공모전.maxTeam);
  if (최소 === null || 최대 === null || 최소 > 최대) {
    return { min: 2, max: 4 };
  }
  return { min: 최소, max: 최대 };
}

function 팀인원숫자(값) {
  const 숫자 = typeof 값 === "number" ? 값 : Number(값);
  if (!Number.isInteger(숫자) || 숫자 < 2 || 숫자 > 6) {
    return null;
  }
  return 숫자;
}

// 카드와 매칭은 "2~4명 팀", 같으면 "2명 팀". 상세 값은 "2~4명" 또는 "2명".
function 팀크기글(공모전, 팀붙이기) {
  const 크기 = getTeamSize(공모전);
  const 범위 = 크기.min === 크기.max ? 크기.min + "명" : 크기.min + "~" + 크기.max + "명";
  return 팀붙이기 ? 범위 + " 팀" : 범위;
}

// 이미 받아 둔 목록. 아직 받기 전이면 기본 공모전만 돌려준다.
function 보이는공모전목록() {
  if (공모전캐시) {
    return 공모전캐시.slice();
  }
  return 기본공모전();
}

// 예전에는 이 브라우저의 localStorage("행정사_공모전")에 관리자 추가 공모전을 저장했다.
// 이제 쓰지 않는다.
// function 추가공모전가져오기() { return JSON.parse(localStorage.getItem("행정사_공모전") || "[]"); }
// function 추가공모전저장하기(목록) { localStorage.setItem("행정사_공모전", ...); }
