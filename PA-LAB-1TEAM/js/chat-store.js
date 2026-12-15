// 채팅 저장. 이 브라우저가 아니라 Supabase에 둔다.
// user_id, sender_id, created_by에는 공개용 아이디(u01, u02 …)만 넣는다.
// 학번, 이름, 생년월일은 보내지 않는다. 표는 이미 있는 것을 쓰고, 여기서 만들거나 바꾸지 않는다.

// 두 공개용 아이디를 정렬해 1:1 방의 고유 키를 만든다. 예: u01_u03
function 디엠키(아이디가, 아이디나) {
  return [아이디가, 아이디나].slice().sort().join("_");
}

// 매칭 요청은 아이디가 작은 쪽이 a, 큰 쪽이 b다.
function 매칭쌍(아이디가, 아이디나) {
  const 정렬 = [아이디가, 아이디나].slice().sort();
  return { a: 정렬[0], b: 정렬[1] };
}

function 채팅클라이언트() {
  if (!window.sb) {
    throw new Error("채팅 서버에 연결하지 못했어요");
  }
  return window.sb;
}

function 중복오류인가(오류) {
  return !!(오류 && String(오류.code) === "23505");
}

function 안내문장인가(글) {
  const 본문 = String(글 || "");
  return 본문.indexOf("님이 단톡방을 만들었어요") !== -1
    || 본문.indexOf("을 초대했어요") !== -1
    || 본문.indexOf("님이 나갔어요") !== -1
    || 본문.indexOf("님이 나갔습니다") !== -1;
}

function 메시지모양(행) {
  if (!행) {
    return null;
  }
  const 본문 = 행.body || "";
  return {
    id: 행.id,
    roomId: 행.room_id,
    senderId: 행.sender_id,
    body: 본문,
    createdAt: 행.created_at,
    kind: 행.kind === "system" || (!행.kind && 안내문장인가(본문)) ? "system" : (행.kind || "text")
  };
}

function 종류열이없나(오류) {
  return !!(오류 && String(오류.message || "").indexOf("kind") !== -1);
}

function 정원오류인가(오류) {
  const 글 = 오류 ? String(오류.message || "") + String(오류.details || "") : "";
  return 글.indexOf("ROOM_FULL") !== -1;
}

// kind 열이 생기기 전에도 메시지를 읽을 수 있게, 없으면 그 열을 빼서 다시 묻는다.
function 메시지조회(구성) {
  return 구성("id, room_id, sender_id, body, created_at, kind").then(function (결과) {
    if (결과.error && 종류열이없나(결과.error)) {
      return 구성("id, room_id, sender_id, body, created_at");
    }
    return 결과;
  });
}

// 공개용 아이디의 닉네임. getProfiles가 받아 둔 값을 쓰고, 없으면 명단의 기본 닉네임이다.
function 공개아이디닉네임(공개아이디) {
  if (!공개아이디 || typeof 공개아이디로찾기 !== "function") {
    return "";
  }
  const 사람 = 공개아이디로찾기(공개아이디);
  if (!사람) {
    return "";
  }
  const 원본 = typeof 프로필원본 === "function" ? 프로필원본(사람) : 사람;
  return 원본.닉네임 || 사람.닉네임 || "";
}

async function 디엠방찾기(키) {
  const 결과 = await 채팅클라이언트()
    .from("rooms")
    .select("id, type, title, contest_id, dm_key, created_by, created_at")
    .eq("dm_key", 키)
    .maybeSingle();
  if (결과.error) {
    throw 결과.error;
  }
  return 결과.data || null;
}

// 이미 있는 사람은 다시 넣지 않는다. 정원이 찬 방에 한 번 더 넣으면 ROOM_FULL이 난다.
async function 멤버보장(방아이디, 아이디들) {
  const 클라이언트 = 채팅클라이언트();
  const 현재 = await 클라이언트.from("room_members").select("user_id").eq("room_id", 방아이디);
  if (현재.error) {
    throw 현재.error;
  }
  const 있는사람 = {};
  (현재.data || []).forEach(function (행) {
    있는사람[행.user_id] = true;
  });
  for (let i = 0; i < 아이디들.length; i += 1) {
    if (있는사람[아이디들[i]]) {
      continue;
    }
    const 결과 = await 클라이언트.from("room_members").insert({
      room_id: 방아이디,
      user_id: 아이디들[i]
    });
    if (결과.error && !중복오류인가(결과.error)) {
      if (정원오류인가(결과.error)) {
        throw new Error("대화방 정원이 가득 찼어요");
      }
      throw 결과.error;
    }
    있는사람[아이디들[i]] = true;
  }
}

function 대화시작막힘오류() {
  const 오류 = new Error("현재 대화를 시작할 수 없어요.");
  오류.code = "CHAT_BLOCKED";
  return 오류;
}

function 차단조회실패오류() {
  const 오류 = new Error(typeof 차단조회문구 === "string" ? 차단조회문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  오류.code = "BLOCK_LOOKUP";
  return 오류;
}

// 방을 만들거나 멤버를 넣기 전에 양쪽 차단을 확인한다.
async function 대화전차단확인(myId, otherId) {
  if (typeof isBlockedBetween !== "function") {
    throw 차단조회실패오류();
  }
  let 막힘 = false;
  try {
    막힘 = await isBlockedBetween(myId, otherId);
  } catch (오류) {
    throw 차단조회실패오류();
  }
  if (막힘) {
    throw 대화시작막힘오류();
  }
}

async function getOrCreateDmRoom(myId, otherId) {
  if (!myId || !otherId || myId === otherId) {
    throw new Error("대화 상대가 없어요");
  }
  await 대화전차단확인(myId, otherId);
  const 키 = 디엠키(myId, otherId);
  let 방 = await 디엠방찾기(키);
  if (!방) {
    const 결과 = await 채팅클라이언트()
      .from("rooms")
      .insert({
        type: "dm",
        dm_key: 키,
        created_by: myId
      })
      .select("id, type, title, contest_id, dm_key, created_by, created_at")
      .single();
    if (결과.error) {
      if (차단서버코드(결과.error) === "USER_BLOCKED") {
        throw 대화시작막힘오류();
      }
      if (!중복오류인가(결과.error)) {
        throw 결과.error;
      }
      방 = await 디엠방찾기(키);
    } else {
      방 = 결과.data;
    }
  }
  if (!방) {
    throw new Error("대화방을 열지 못했어요");
  }
  try {
    await 멤버보장(방.id, [myId, otherId]);
  } catch (오류) {
    if (차단서버코드(오류) === "USER_BLOCKED") {
      throw 대화시작막힘오류();
    }
    throw 오류;
  }
  return 방;
}

async function listMyRooms(myId) {
  const 클라이언트 = 채팅클라이언트();
  const 참여 = await 클라이언트
    .from("room_members")
    .select("room_id, last_read_at")
    .eq("user_id", myId);
  if (참여.error) {
    throw 참여.error;
  }
  const 내참여 = 참여.data || [];
  if (내참여.length === 0) {
    return [];
  }
  const 방아이디들 = 내참여.map(function (항목) {
    return 항목.room_id;
  });
  const 방결과 = await 클라이언트
    .from("rooms")
    .select("id, type, title, contest_id, dm_key, created_by, created_at")
    .in("id", 방아이디들);
  if (방결과.error) {
    throw 방결과.error;
  }
  const 멤버결과 = await 클라이언트
    .from("room_members")
    .select("room_id, user_id")
    .in("room_id", 방아이디들);
  if (멤버결과.error) {
    throw 멤버결과.error;
  }
  const 메시지결과 = await 메시지조회(function (열) {
    return 클라이언트
      .from("messages")
      .select(열)
      .in("room_id", 방아이디들)
      .order("created_at", { ascending: false })
      .limit(1000);
  });
  if (메시지결과.error) {
    throw 메시지결과.error;
  }

  const 읽은시각 = {};
  내참여.forEach(function (항목) {
    읽은시각[항목.room_id] = 항목.last_read_at || "";
  });
  const 상대아이디 = {};
  const 인원수 = {};
  (멤버결과.data || []).forEach(function (항목) {
    인원수[항목.room_id] = (인원수[항목.room_id] || 0) + 1;
    if (항목.user_id === myId) {
      return;
    }
    if (!상대아이디[항목.room_id]) {
      상대아이디[항목.room_id] = 항목.user_id;
    }
  });
  const 마지막 = {};
  const 안읽음 = {};
  const 글있음 = {};
  (메시지결과.data || []).forEach(function (행) {
    const 모양 = 메시지모양(행);
    if (모양 && 모양.kind === "text") {
      글있음[행.room_id] = true;
    }
    if (!마지막[행.room_id]) {
      마지막[행.room_id] = 모양;
    }
    const 기준 = 읽은시각[행.room_id];
    const 남이보냄 = 행.sender_id !== myId;
    const 안내 = 행.kind === "system";
    const 이후 = !기준 || new Date(행.created_at).getTime() > new Date(기준).getTime();
    if (남이보냄 && 이후 && !안내) {
      안읽음[행.room_id] = (안읽음[행.room_id] || 0) + 1;
    }
  });

  let 막힌목록;
  try {
    if (typeof getBlockedIds !== "function") {
      throw 차단조회실패오류();
    }
    막힌목록 = await getBlockedIds(myId, true);
  } catch (오류) {
    if (오류 && 오류.code === "BLOCK_LOOKUP") {
      throw 오류;
    }
    throw 차단조회실패오류();
  }
  if (!막힌목록 || typeof 막힌목록.has !== "function") {
    throw 차단조회실패오류();
  }

  // 1:1은 일반 메시지가 있어야 목록에 남긴다. 차단된 1:1은 메시지가 있어도 숨긴다.
  // 단톡방은 그대로 보여 준다. 방과 메시지는 지우지 않는다.
  return (방결과.data || []).filter(function (방) {
    if (방.type === "dm" && 막힌목록.has(상대아이디[방.id] || "")) {
      return false;
    }
    return 방.type !== "dm" || 글있음[방.id];
  }).map(function (방) {
    const 상대 = 상대아이디[방.id] || "";
    const 최근 = 마지막[방.id] || null;
    return {
      id: 방.id,
      type: 방.type,
      title: 방.title || "",
      contestId: 방.contest_id || "",
      otherId: 방.type === "dm" ? 상대 : "",
      otherName: 방.type === "dm" ? (공개아이디닉네임(상대) || "학생") : (방.title || "단체 대화"),
      memberCount: 인원수[방.id] || 0,
      lastMessage: 최근,
      unread: 안읽음[방.id] || 0,
      lastActivity: 최근 ? 최근.createdAt : 방.created_at
    };
  }).sort(function (가, 나) {
    return new Date(나.lastActivity).getTime() - new Date(가.lastActivity).getTime();
  });
}

async function getMessages(roomId, myId) {
  let 들어온시각 = "";
  if (myId) {
    const 방 = await 채팅클라이언트().from("rooms").select("type").eq("id", roomId).maybeSingle();
    if (방.error) {
      throw 방.error;
    }
    if (방.data && 방.data.type === "group") {
      const 나 = await 채팅클라이언트()
        .from("room_members")
        .select("joined_at")
        .eq("room_id", roomId)
        .eq("user_id", myId)
        .maybeSingle();
      if (나.error) {
        throw 나.error;
      }
      들어온시각 = 나.data && 나.data.joined_at ? 나.data.joined_at : "";
    }
  }
  const 결과 = await 메시지조회(function (열) {
    let 질문 = 채팅클라이언트().from("messages").select(열).eq("room_id", roomId);
    if (들어온시각) {
      질문 = 질문.gte("created_at", 들어온시각);
    }
    return 질문.order("created_at", { ascending: false }).limit(50);
  });
  if (결과.error) {
    throw 결과.error;
  }
  return (결과.data || []).slice().reverse().map(메시지모양);
}

async function sendMessage(roomId, senderId, body, kind) {
  const 글 = String(body || "").trim();
  const 종류 = kind === "system" ? "system" : "text";
  if (글.length < 1 || 글.length > 1000) {
    throw new Error("메시지 길이가 맞지 않아요");
  }
  const 결과 = await 메시지조회(function (열) {
    return 채팅클라이언트()
      .from("messages")
      .insert({
        room_id: roomId,
        sender_id: senderId,
        body: 글,
        kind: 종류
      })
      .select(열)
      .single();
  });
  if (결과.error && 종류열이없나(결과.error)) {
    const 다시 = await 채팅클라이언트()
      .from("messages")
      .insert({
        room_id: roomId,
        sender_id: senderId,
        body: 글
      })
      .select("id, room_id, sender_id, body, created_at")
      .single();
    if (다시.error) {
      throw 다시.error;
    }
    return 메시지모양(다시.data);
  }
  if (결과.error) {
    throw 결과.error;
  }
  return 메시지모양(결과.data);
}

// 단톡방 참여자 줄만 지운다. 안내 메시지는 화면에서 먼저 보낸다.
async function leaveRoom(roomId, myId) {
  if (!roomId || !myId) {
    throw new Error("나갈 방이 없어요");
  }
  const 클라이언트 = 채팅클라이언트();
  const 결과 = await 클라이언트
    .from("room_members")
    .delete()
    .eq("room_id", roomId)
    .eq("user_id", myId);
  if (결과.error) {
    throw 결과.error;
  }
  // 권한이 없으면 오류 없이 0줄만 지워진다. 아직 남아 있으면 실패한 것이다.
  const 확인 = await 클라이언트
    .from("room_members")
    .select("user_id")
    .eq("room_id", roomId)
    .eq("user_id", myId);
  if (확인.error) {
    throw 확인.error;
  }
  if (확인.data && 확인.data.length > 0) {
    throw new Error("나가지 못했어요. 다시 시도해 주세요.");
  }
}

// 안내를 남기고 나간다. 새 화면은 leaveRoom을 직접 부른다.
async function leaveGroupRoom(roomId, myId, notice) {
  const 글 = String(notice || "").trim();
  if (글) {
    await sendMessage(roomId, myId, 글, "system");
  }
  await leaveRoom(roomId, myId);
}

async function markRead(roomId, myId) {
  const 결과 = await 채팅클라이언트()
    .from("room_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("room_id", roomId)
    .eq("user_id", myId);
  if (결과.error) {
    throw 결과.error;
  }
}

// 이 방의 새 메시지를 받고, 화면을 떠날 때 구독을 끊는 함수를 돌려준다.
function subscribeRoom(roomId, onNewMessage) {
  if (!window.sb || !roomId) {
    return function () {};
  }
  const 채널 = window.sb.channel("room-messages-" + roomId)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "messages",
      filter: "room_id=eq." + roomId
    }, function (payload) {
      const 메시지 = 메시지모양(payload && payload.new);
      if (메시지) {
        onNewMessage(메시지);
      }
    })
    .subscribe();
  return function () {
    window.sb.removeChannel(채널);
  };
}

// 내가 방에 들어가거나 메시지가 생기면 최신 채팅 목록을 다시 그리게 한다.
function subscribeMyRooms(myId, onChange) {
  if (!window.sb || !myId) {
    return function () {};
  }
  const 채널 = window.sb.channel("my-rooms-" + myId)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "room_members",
      filter: "user_id=eq." + myId
    }, function () {
      onChange();
    })
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "messages"
    }, function (페이로드) {
      onChange(페이로드);
    })
    .subscribe();
  return function () {
    window.sb.removeChannel(채널);
  };
}

async function getRoomMembers(roomId) {
  const 결과 = await 채팅클라이언트()
    .from("room_members")
    .select("user_id")
    .eq("room_id", roomId);
  if (결과.error) {
    throw 결과.error;
  }
  return (결과.data || []).map(function (행) {
    return 행.user_id;
  });
}

function 초대문장(초대한사람, 대상들) {
  const 이름 = 대상들.map(function (아이디) {
    return (공개아이디닉네임(아이디) || "학생") + "님";
  }).join(", ");
  return (공개아이디닉네임(초대한사람) || "학생") + "님이 " + 이름 + "을 초대했어요";
}

// 단톡방을 만들고 안내 메시지를 남긴다. 참여자는 만든 사람을 포함해 4명까지다.
async function createGroupRoom(creatorId, memberIds, title, options) {
  const 참여자 = [];
  function 담기(아이디) {
    if (아이디 && 참여자.indexOf(아이디) === -1) {
      참여자.push(아이디);
    }
  }
  담기(creatorId);
  (memberIds || []).forEach(담기);
  const 팀대화 = options && options.contestId;
  const 요청정원 = Number(options && options.maxMembers);
  const 정원 = 팀대화
    ? Math.max(참여자.length, Number.isInteger(요청정원) ? 요청정원 : 참여자.length)
    : 4;
  if (참여자.length > 정원 || 정원 > 20) {
    throw new Error(팀대화 ? "팀 대화는 최대 20명까지예요." : "단톡방은 최대 4명까지예요.");
  }
  if (참여자.length < 2) {
    throw new Error("함께할 학생을 골라 주세요");
  }
  const 제목 = String(title || "").trim() || 참여자.map(function (아이디) {
    return 공개아이디닉네임(아이디) || "학생";
  }).join(", ");
  const 고르는열 = "id, type, title, contest_id, dm_key, created_by, created_at";
  let 결과 = await 채팅클라이언트()
    .from("rooms")
    .insert({
      type: "group",
      title: 제목,
      max_members: 정원,
      created_by: creatorId,
      ...(팀대화 ? { contest_id: options.contestId } : {})
    })
    .select(고르는열)
    .single();
  // 최대 인원 열이 아직 안 보여도 단톡방은 만든다. 4명 제한은 초대한 화면에서 막는다.
  if (결과.error && String(결과.error.message || "").indexOf("max_members") !== -1) {
    if (정원 > 4) {
      throw new Error("팀 대화 정원 설정이 필요해요. 관리자에게 문의해 주세요.");
    }
    결과 = await 채팅클라이언트()
      .from("rooms")
      .insert({
        type: "group",
        title: 제목,
        created_by: creatorId,
        ...(팀대화 ? { contest_id: options.contestId } : {})
      })
      .select(고르는열)
      .single();
  }
  if (결과.error) {
    throw 결과.error;
  }
  await 멤버보장(결과.data.id, 참여자);
  await sendMessage(결과.data.id, creatorId, (공개아이디닉네임(creatorId) || "학생") + "님이 단톡방을 만들었어요", "system");
  return 결과.data;
}

// 같은 단톡방에 학생을 더한다. 4명이 넘으면 안내 문구로 막는다.
async function inviteToRoom(roomId, inviterId, newIds) {
  const 현재 = await getRoomMembers(roomId);
  const 새사람 = [];
  (newIds || []).forEach(function (아이디) {
    if (아이디 && 현재.indexOf(아이디) === -1 && 새사람.indexOf(아이디) === -1) {
      새사람.push(아이디);
    }
  });
  if (새사람.length === 0) {
    return 현재;
  }
  if (현재.length + 새사람.length > 4) {
    throw new Error("정원(4명)이 다 찼어요.");
  }
  try {
    await 멤버보장(roomId, 새사람);
  } catch (오류) {
    if (정원오류인가(오류) || (오류 && String(오류.message || "").indexOf("정원") !== -1)) {
      throw new Error("정원(4명)이 다 찼어요.");
    }
    throw 오류;
  }
  await sendMessage(roomId, inviterId, 초대문장(inviterId, 새사람), "system");
  return getRoomMembers(roomId);
}

// 두 사람 사이의 매칭 요청만 읽는다. 안내 메시지는 서버가 넣는다.
async function 우리매칭요청(나, 상대) {
  const 쌍 = 매칭쌍(나, 상대);
  const 결과 = await 채팅클라이언트()
    .from("match_requests")
    .select("contest_id, a_id, b_id, a_ok, b_ok, status")
    .eq("a_id", 쌍.a)
    .eq("b_id", 쌍.b);
  if (결과.error) {
    throw 결과.error;
  }
  return 결과.data || [];
}

// 매칭 버튼을 누른다. 결과 코드만 돌려주고, 채팅 안내는 서버가 보낸다.
async function 매칭누르기(나, 상대, 공모전아이디, 최대인원, 방아이디) {
  const 결과 = await 채팅클라이언트().rpc("press_match", {
    p_user: 나,
    p_other: 상대,
    p_contest: 공모전아이디,
    p_max: 최대인원,
    p_room: 방아이디
  });
  if (결과.error) {
    const 서버코드 = typeof 차단서버코드 === "function" ? 차단서버코드(결과.error) : "";
    if (서버코드 === "USER_BLOCKED" || 서버코드 === "TEAM_MEMBER_BLOCKED") {
      return 서버코드;
    }
    throw 결과.error;
  }
  const 값 = 결과.data;
  if (typeof 값 === "string") {
    if (값.indexOf("TEAM_MEMBER_BLOCKED") !== -1) {
      return "TEAM_MEMBER_BLOCKED";
    }
    if (값.indexOf("USER_BLOCKED") !== -1) {
      return "USER_BLOCKED";
    }
    return 값;
  }
  if (값 && typeof 값.result === "string") {
    return 값.result;
  }
  return "bad";
}

// 이 공모전에서 팀이 확정된 학생. 학번은 읽지 않는다.
async function 공모전확정아이디(contestId) {
  if (!contestId) {
    return [];
  }
  const 결과 = await 채팅클라이언트()
    .from("team_members")
    .select("user_id")
    .eq("contest_id", contestId);
  if (결과.error) {
    throw 결과.error;
  }
  const 아이디들 = [];
  (결과.data || []).forEach(function (행) {
    if (행.user_id && 아이디들.indexOf(행.user_id) === -1) {
      아이디들.push(행.user_id);
    }
  });
  return 아이디들;
}

// 내가 들어간 팀과 그 팀원. 학번은 읽지 않는다.
async function 내진행팀(나) {
  if (!나) {
    return [];
  }
  const 내결과 = await 채팅클라이언트()
    .from("team_members")
    .select("team_id, contest_id, user_id")
    .eq("user_id", 나);
  if (내결과.error) {
    throw 내결과.error;
  }
  const 팀아이디 = [];
  (내결과.data || []).forEach(function (행) {
    if (행.team_id && 팀아이디.indexOf(행.team_id) === -1) {
      팀아이디.push(행.team_id);
    }
  });
  if (팀아이디.length === 0) {
    return [];
  }
  const 팀결과 = await 채팅클라이언트()
    .from("teams")
    .select("id, contest_id, max_members")
    .in("id", 팀아이디);
  if (팀결과.error) {
    throw 팀결과.error;
  }
  const 멤버결과 = await 채팅클라이언트()
    .from("team_members")
    .select("team_id, contest_id, user_id")
    .in("team_id", 팀아이디);
  if (멤버결과.error) {
    throw 멤버결과.error;
  }
  return (팀결과.data || []).map(function (팀) {
    const 멤버 = [];
    (멤버결과.data || []).forEach(function (행) {
      if (행.team_id === 팀.id && 행.user_id && 멤버.indexOf(행.user_id) === -1) {
        멤버.push(행.user_id);
      }
    });
    return {
      id: 팀.id,
      contestId: 팀.contest_id,
      max: 팀.max_members,
      members: 멤버
    };
  });
}
