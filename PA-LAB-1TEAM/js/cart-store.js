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
