// 찜은 Supabase likes 표에 둔다.
// 찜한 학생과 찜 받은 학생의 공개용 아이디만 보낸다.
// 학번, 이름, 생년월일은 보내지 않고, 누가 나를 찜했는지는 화면에 꺼내지 않는다.

const 찜연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
const 찜실패문구 = "처리하지 못했어요. 다시 시도해 주세요.";

function 찜클라이언트() {
  if (!window.sb) {
    throw new Error(찜연결문구);
  }
  return window.sb;
}

// 내가 찜한 학생. 최근에 찜한 사람이 앞이다.
async function getMyLikes(userId) {
  const 결과 = await 찜클라이언트()
    .from("likes")
    .select("target_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (결과.error) {
    throw 결과.error;
  }
  return (결과.data || []).map(function (행) {
    return 행.target_id;
  }).filter(function (아이디) {
    return !!아이디;
  });
}

async function like(userId, targetId) {
  if (!userId || !targetId || userId === targetId) {
    throw new Error(찜실패문구);
  }
  const 결과 = await 찜클라이언트()
    .from("likes")
    .upsert(
      { user_id: userId, target_id: targetId },
      { onConflict: "user_id,target_id", ignoreDuplicates: true }
    );
  if (결과.error) {
    throw 결과.error;
  }
}

async function unlike(userId, targetId) {
  if (!userId || !targetId) {
    throw new Error(찜실패문구);
  }
  const 결과 = await 찜클라이언트()
    .from("likes")
    .delete()
    .eq("user_id", userId)
    .eq("target_id", targetId);
  if (결과.error) {
    throw 결과.error;
  }
  const 확인 = await 찜클라이언트()
    .from("likes")
    .select("target_id")
    .eq("user_id", userId)
    .eq("target_id", targetId)
    .maybeSingle();
  if (확인.error) {
    throw 확인.error;
  }
  if (확인.data) {
    throw new Error(찜실패문구);
  }
}

async function isLiked(userId, targetId) {
  if (!userId || !targetId || userId === targetId) {
    return false;
  }
  const 결과 = await 찜클라이언트()
    .from("likes")
    .select("target_id")
    .eq("user_id", userId)
    .eq("target_id", targetId)
    .maybeSingle();
  if (결과.error) {
    throw 결과.error;
  }
  return !!결과.data;
}
