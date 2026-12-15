// 학생끼리 차단한 목록. Supabase 함수만 부른다.
// 학번, 이름, 생년월일은 보내지 않는다. 공개아이디만 보낸다.
// 연결이 끊기면 이 브라우저에 저장하지 않고 오류를 던진다.

const 차단연결문구 = "차단하지 못했어요. 잠시 후 다시 시도해 주세요.";
const 해제연결문구 = "차단을 해제하지 못했어요. 잠시 후 다시 시도해 주세요.";
const 차단조회문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

// 내가 직접 차단한 목록. 차단 관리 창만 쓴다.
let 내차단목록 = [];
// 나와 상대가 서로를 막은 공개아이디. 비어 있는 것과 아직 못 받은 것은 다르다.
let 양방향아이디 = null;
let 양방향주인 = "";

function 차단클라이언트() {
  if (!window.sb) {
    throw new Error(차단연결문구);
  }
  return window.sb;
}

function 차단코드(값) {
  const 글 = String(값 == null ? "" : 값).trim().toUpperCase();
  if (글 === "OK" || 글 === "SELF" || 글 === "BAD") {
    return 글;
  }
  return "";
}

function 차단행정리(값) {
  const 원본 = Array.isArray(값) ? 값 : [];
  const 목록 = [];
  원본.forEach(function (행) {
    if (!행 || !행.target_id) {
      return;
    }
    목록.push({
      target_id: String(행.target_id),
      blocked_at: 행.blocked_at || ""
    });
  });
  목록.sort(function (가, 나) {
    return String(나.blocked_at).localeCompare(String(가.blocked_at));
  });
  return 목록;
}

// 내가 차단한 학생만 받는다. 상대가 나를 차단한 줄은 이 함수에 없다.
async function getMyBlocks(userId) {
  if (!userId) {
    throw new Error(차단연결문구);
  }
  const 결과 = await 차단클라이언트().rpc("get_my_blocks", { p_user: userId });
  if (결과.error) {
    throw 결과.error;
  }
  내차단목록 = 차단행정리(결과.data);
  return 내차단목록.slice();
}

async function blockUser(userId, targetId) {
  if (!userId || !targetId) {
    throw new Error(차단연결문구);
  }
  const 결과 = await 차단클라이언트().rpc("block_user", {
    p_user: userId,
    p_target: targetId
  });
  if (결과.error) {
    throw 결과.error;
  }
  const 코드 = 차단코드(결과.data);
  if (!코드) {
    throw new Error(차단연결문구);
  }
  if (코드 === "OK") {
    양방향기억(userId, targetId, true);
    차단변경알리기(userId, targetId, true);
    getMyBlocks(userId).catch(function () {
      // 차단은 끝났고, 목록 창을 열 때 다시 받는다.
    });
    getBlockedIds(userId, true).catch(function () {
      // 다시 받지 못하면 방금 막은 아이디는 남기고, 빈 목록으로 되돌리지 않는다.
    });
  }
  return 코드;
}

async function unblockUser(userId, targetId) {
  if (!userId || !targetId) {
    throw new Error(해제연결문구);
  }
  const 결과 = await 차단클라이언트().rpc("unblock_user", {
    p_user: userId,
    p_target: targetId
  });
  if (결과.error) {
    throw 결과.error;
  }
  const 코드 = 차단코드(결과.data);
  if (!코드) {
    throw new Error(해제연결문구);
  }
  if (코드 === "OK") {
    내차단목록 = 내차단목록.filter(function (행) {
      return 행.target_id !== targetId;
    });
    getBlockedIds(userId, true).then(function (집합) {
      차단변경알리기(userId, targetId, !!(집합 && 집합.has && 집합.has(targetId)));
    }).catch(function () {
      // 상대가 아직 나를 막았을 수 있어, 확인 전에는 숨김을 풀지 않는다.
    });
  }
  return 코드;
}

// 채팅과 매칭 화면이 같은 페이지에 있으면 바로 목록을 다시 맞춘다.
function 차단변경알리기(userId, targetId, 막음) {
  window.dispatchEvent(new CustomEvent("social:blockchange", {
    detail: {
      userId: userId,
      targetId: targetId,
      blocked: !!막음
    }
  }));
}

// 서버가 막은 작업인지 가린다. 연결 실패는 차단으로 보지 않는다.
function 차단서버코드(오류) {
  if (!오류) {
    return "";
  }
  const 조각 = [
    오류.message,
    오류.details,
    오류.hint,
    오류.code
  ];
  const 글 = 조각.map(function (값) {
    return 값 == null ? "" : String(값);
  }).join(" ");
  if (글.indexOf("TEAM_MEMBER_BLOCKED") !== -1) {
    return "TEAM_MEMBER_BLOCKED";
  }
  if (글.indexOf("USER_BLOCKED") !== -1) {
    return "USER_BLOCKED";
  }
  return "";
}

// 로그아웃이나 계정이 바뀌면 이전 학생의 차단 정보를 쓰지 않는다.
function 차단캐시비우기() {
  내차단목록 = [];
  양방향아이디 = null;
  양방향주인 = "";
}

function 양방향기억(주인, 대상, 막을까) {
  if (!양방향아이디 || 양방향주인 !== 주인 || !대상) {
    return;
  }
  if (막을까) {
    양방향아이디.add(대상);
  }
}

function 차단아이디모음(값) {
  const 집합 = new Set();
  const 원본 = Array.isArray(값) ? 값 : (값 && 값.target_id ? [값] : []);
  원본.forEach(function (항목) {
    if (typeof 항목 === "string" && 항목) {
      집합.add(항목);
      return;
    }
    if (항목 && 항목.target_id) {
      집합.add(String(항목.target_id));
    }
  });
  return 집합;
}

// 내가 막은 학생과 나를 막은 학생을 한 번에 받는다. 학생마다 다시 부르지 않는다.
async function getBlockedIds(userId, 다시받기) {
  if (!userId || !window.sb) {
    throw new Error(차단조회문구);
  }
  if (!다시받기 && 양방향아이디 && 양방향주인 === userId) {
    return 양방향아이디;
  }
  const 결과 = await 차단클라이언트().rpc("get_blocked_ids", { p_user: userId });
  if (결과.error) {
    throw 결과.error;
  }
  양방향아이디 = 차단아이디모음(결과.data);
  양방향주인 = userId;
  return 양방향아이디;
}

// 한쪽이라도 막았으면 true. 확인이 안 되면 빈 관계가 아니라고 보고 오류를 던진다.
async function isBlockedBetween(userId, targetId) {
  if (!userId || !targetId || !window.sb) {
    throw new Error(차단조회문구);
  }
  if (userId === targetId) {
    return false;
  }
  const 결과 = await 차단클라이언트().rpc("is_blocked_between", {
    p_user: userId,
    p_target: targetId
  });
  if (결과.error) {
    throw 결과.error;
  }
  return 결과.data === true || 결과.data === "true" || 결과.data === "t";
}

function 차단된학생빼기(아이디들, 집합) {
  if (!집합 || typeof 집합.has !== "function") {
    throw new Error(차단조회문구);
  }
  return (아이디들 || []).filter(function (아이디) {
    return !!아이디 && !집합.has(아이디);
  });
}
