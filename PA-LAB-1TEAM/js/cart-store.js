// 담은 공모전은 Supabase cart_items 표에 둔다.
// 공개용 아이디와 공모전 아이디만 보낸다. 학번, 이름, 생년월일은 보내지 않는다.

const 장바구니연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
const 장바구니실패문구 = "처리하지 못했어요. 다시 시도해 주세요.";

function 장바구니클라이언트() {
  if (!window.sb) {
    throw new Error(장바구니연결문구);
  }
  return window.sb;
}

// 내가 담은 공모전. 최근에 담은 것이 앞이고, 참가 여부도 함께 준다.
async function getMyCart(userId) {
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .select("contest_id, created_at, joined")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (결과.error) {
    throw 결과.error;
  }
  return (결과.data || []).map(function (행) {
    return {
      id: 행.contest_id,
      joined: !!행.joined
    };
  }).filter(function (항목) {
    return !!항목.id;
  });
}

// 예전에 아이디만 쓰던 곳과, 참가 여부가 붙은 목록을 같이 받는다.
function 장바구니아이디만(목록) {
  const 아이디들 = [];
  (목록 || []).forEach(function (항목) {
    const 아이디 = typeof 항목 === "string" ? 항목 : (항목 && 항목.id);
    if (아이디 && 아이디들.indexOf(아이디) === -1) {
      아이디들.push(아이디);
    }
  });
  return 아이디들;
}

// 참가하면 지금 시각을 적고, 취소하면 시각을 비운다. 다른 칸은 건드리지 않는다.
async function setJoined(userId, contestId, joined) {
  if (!userId || !contestId) {
    throw new Error(장바구니실패문구);
  }
  const 참가 = !!joined;
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .update({
      joined: 참가,
      joined_at: 참가 ? new Date().toISOString() : null
    })
    .eq("user_id", userId)
    .eq("contest_id", contestId);
  if (결과.error) {
    throw 결과.error;
  }
}

// 내가 팀으로 확정된 공모전. joined가 아니어도 참가한 것으로 본다.
async function getMyTeamContestIds(userId) {
  if (!userId) {
    return [];
  }
  const 결과 = await 장바구니클라이언트()
    .from("team_members")
    .select("contest_id")
    .eq("user_id", userId);
  if (결과.error) {
    throw 결과.error;
  }
  const 아이디들 = [];
  (결과.data || []).forEach(function (행) {
    if (행.contest_id && 아이디들.indexOf(행.contest_id) === -1) {
      아이디들.push(행.contest_id);
    }
  });
  return 아이디들;
}

// 두 학생이 같은 공모전을 담았거나, 같은 팀인지 본다.
async function hasSharedContest(myId, otherId) {
  if (!myId || !otherId) {
    return false;
  }
  if (myId === otherId) {
    return true;
  }
  const 내장 = await getMyCart(myId);
  const 상대장 = await getMyCart(otherId);
  const 상대공모전 = 장바구니아이디만(상대장);
  const 같이담음 = 장바구니아이디만(내장).some(function (아이디) {
    return 상대공모전.indexOf(아이디) !== -1;
  });
  if (같이담음) {
    return true;
  }
  const 결과 = await 장바구니클라이언트()
    .from("team_members")
    .select("team_id, user_id")
    .in("user_id", [myId, otherId]);
  if (결과.error) {
    throw 결과.error;
  }
  const 내팀 = {};
  (결과.data || []).forEach(function (행) {
    if (행.user_id === myId && 행.team_id) {
      내팀[행.team_id] = true;
    }
  });
  return (결과.data || []).some(function (행) {
    return 행.user_id === otherId && 행.team_id && 내팀[행.team_id];
  });
}

// 참가 버튼에 쓸 상태 네 가지.
// before_join: 마감 전이고, 아직 참가하지 않음. [참가하기]
// joined: 마감 전이고, 참가함(장바구니 joined 또는 팀 확정). [참가중]
// closed_not_joined: 마감 후이고, 참가하지 않음. 버튼 없이 "마감된 공모전"
// completed_ready: 마감 후이고, 참가함. [참여완료]로 증명·상호평가에 들어간다
function getJoinState(contest, joined, inTeam) {
  const 마감후 = 참가마감후(contest);
  const 참가함 = !!joined || !!inTeam;
  if (마감후 && 참가함) {
    return "completed_ready";
  }
  if (마감후) {
    return "closed_not_joined";
  }
  if (참가함) {
    return "joined";
  }
  return "before_join";
}

// 마감 공모전 차단과 같은 판단이다. 마감 시각을 넘기 전에는 마감 전이다.
function 참가마감후(contest) {
  if (!contest) {
    return false;
  }
  if (typeof 접수상태 === "function") {
    return 접수상태(contest, new Date()) === "마감";
  }
  if (!contest.마감) {
    return false;
  }
  return new Date() > new Date(contest.마감);
}

// 이미 담겨 있으면 그냥 넘어간다.
async function addToCart(userId, contestId) {
  if (!userId || !contestId) {
    throw new Error(장바구니실패문구);
  }
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .upsert(
      { user_id: userId, contest_id: contestId },
      { onConflict: "user_id,contest_id", ignoreDuplicates: true }
    );
  if (결과.error) {
    throw 결과.error;
  }
}

async function removeFromCart(userId, contestId) {
  if (!userId || !contestId) {
    throw new Error(장바구니실패문구);
  }
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .delete()
    .eq("user_id", userId)
    .eq("contest_id", contestId);
  if (결과.error) {
    throw 결과.error;
  }
  const 확인 = await 장바구니클라이언트()
    .from("cart_items")
    .select("contest_id")
    .eq("user_id", userId)
    .eq("contest_id", contestId)
    .maybeSingle();
  if (확인.error) {
    throw 확인.error;
  }
  if (확인.data) {
    throw new Error(장바구니실패문구);
  }
}

// 그 공모전을 담은 학생. 나는 빼 두고, 최근에 담은 사람이 앞이다.
async function getStudentsByContest(contestId, myId) {
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .select("user_id, created_at")
    .eq("contest_id", contestId)
    .order("created_at", { ascending: false });
  if (결과.error) {
    throw 결과.error;
  }
  const 아이디들 = [];
  (결과.data || []).forEach(function (행) {
    if (행.user_id && 행.user_id !== myId && 아이디들.indexOf(행.user_id) === -1) {
      아이디들.push(행.user_id);
    }
  });
  return 아이디들;
}

// data/carts.js의 기본 장바구니를 올린다. 이미 있는 줄은 그대로 둔다.
async function seedDefaultCarts() {
  const 원본 = typeof 가짜장바구니 === "undefined" ? {} : 가짜장바구니;
  const 행들 = [];
  Object.keys(원본).forEach(function (아이디) {
    (원본[아이디] || []).forEach(function (공모전아이디) {
      if (아이디 && 공모전아이디) {
        행들.push({ user_id: 아이디, contest_id: 공모전아이디 });
      }
    });
  });
  if (행들.length === 0) {
    return;
  }
  const 있음 = await 장바구니클라이언트()
    .from("cart_items")
    .select("user_id, contest_id");
  if (있음.error) {
    throw 있음.error;
  }
  const 있는줄 = {};
  (있음.data || []).forEach(function (행) {
    있는줄[행.user_id + "|" + 행.contest_id] = true;
  });
  const 새행 = 행들.filter(function (행) {
    return !있는줄[행.user_id + "|" + 행.contest_id];
  });
  if (새행.length === 0) {
    return;
  }
  const 결과 = await 장바구니클라이언트()
    .from("cart_items")
    .upsert(새행, { onConflict: "user_id,contest_id", ignoreDuplicates: true });
  if (결과.error) {
    throw 결과.error;
  }
}
