// 채팅 저장. 이 브라우저가 아니라 Supabase에 둔다.
// user_id, sender_id, created_by에는 공개용 아이디(u01, u02 …)만 넣는다.
// 학번, 이름, 생년월일은 보내지 않는다. 표는 이미 있는 것을 쓰고, 여기서 만들거나 바꾸지 않는다.

// 두 공개용 아이디를 정렬해 1:1 방의 고유 키를 만든다. 예: u01_u03
function 디엠키(아이디가, 아이디나) {
  return [아이디가, 아이디나].slice().sort().join("_");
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

function 메시지모양(행) {
  if (!행) {
    return null;
  }
  return {
    id: 행.id,
    roomId: 행.room_id,
    senderId: 행.sender_id,
    body: 행.body || "",
    createdAt: 행.created_at
  };
}

// 공개용 아이디로 이 브라우저에 있는 닉네임만 찾는다. 서버로 학번을 보내지 않는다.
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

// 이미 있으면 넘어가고, 없으면 넣는다. 동시에 넣어 중복이면 있는 멤버를 쓴다.
async function 멤버보장(방아이디, 아이디들) {
  const 클라이언트 = 채팅클라이언트();
  for (let i = 0; i < 아이디들.length; i += 1) {
    const 결과 = await 클라이언트.from("room_members").insert({
      room_id: 방아이디,
      user_id: 아이디들[i]
    });
    if (결과.error && !중복오류인가(결과.error)) {
      throw 결과.error;
    }
  }
}

async function getOrCreateDmRoom(myId, otherId) {
  if (!myId || !otherId || myId === otherId) {
    throw new Error("대화 상대가 없어요");
  }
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
  await 멤버보장(방.id, [myId, otherId]);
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
  const 메시지결과 = await 클라이언트
    .from("messages")
    .select("id, room_id, sender_id, body, created_at")
    .in("room_id", 방아이디들)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (메시지결과.error) {
    throw 메시지결과.error;
  }

  const 읽은시각 = {};
  내참여.forEach(function (항목) {
    읽은시각[항목.room_id] = 항목.last_read_at || "";
  });
  const 상대아이디 = {};
  (멤버결과.data || []).forEach(function (항목) {
    if (항목.user_id === myId) {
      return;
    }
    if (!상대아이디[항목.room_id]) {
      상대아이디[항목.room_id] = 항목.user_id;
    }
  });
  const 마지막 = {};
  const 안읽음 = {};
  (메시지결과.data || []).forEach(function (행) {
    if (!마지막[행.room_id]) {
      마지막[행.room_id] = 메시지모양(행);
    }
    const 기준 = 읽은시각[행.room_id];
    const 남이보냄 = 행.sender_id !== myId;
    const 이후 = !기준 || new Date(행.created_at).getTime() > new Date(기준).getTime();
    if (남이보냄 && 이후) {
      안읽음[행.room_id] = (안읽음[행.room_id] || 0) + 1;
    }
  });

  return (방결과.data || []).map(function (방) {
    const 상대 = 상대아이디[방.id] || "";
    const 최근 = 마지막[방.id] || null;
    return {
      id: 방.id,
      type: 방.type,
      title: 방.title || "",
      contestId: 방.contest_id || "",
      otherId: 방.type === "dm" ? 상대 : "",
      otherName: 방.type === "dm" ? (공개아이디닉네임(상대) || "학생") : (방.title || "단체 대화"),
      lastMessage: 최근,
      unread: 안읽음[방.id] || 0,
      lastActivity: 최근 ? 최근.createdAt : 방.created_at
    };
  }).sort(function (가, 나) {
    return new Date(나.lastActivity).getTime() - new Date(가.lastActivity).getTime();
  });
}

async function getMessages(roomId) {
  const 결과 = await 채팅클라이언트()
    .from("messages")
    .select("id, room_id, sender_id, body, created_at")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (결과.error) {
    throw 결과.error;
  }
  return (결과.data || []).slice().reverse().map(메시지모양);
}

async function sendMessage(roomId, senderId, body) {
  const 글 = String(body || "").trim();
  if (글.length < 1 || 글.length > 1000) {
    throw new Error("메시지 길이가 맞지 않아요");
  }
  const 결과 = await 채팅클라이언트()
    .from("messages")
    .insert({
      room_id: roomId,
      sender_id: senderId,
      body: 글
    })
    .select("id, room_id, sender_id, body, created_at")
    .single();
  if (결과.error) {
    throw 결과.error;
  }
  return 메시지모양(결과.data);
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
    }, function () {
      onChange();
    })
    .subscribe();
  return function () {
    window.sb.removeChannel(채널);
  };
}

// 단톡방. 이번 화면에는 버튼을 두지 않고 함수만 둔다.
async function createGroupRoom(title, memberIds, contestId) {
  const 참여자 = (memberIds || []).filter(function (아이디) {
    return !!아이디;
  });
  if (참여자.length === 0) {
    throw new Error("참여자가 없어요");
  }
  const 결과 = await 채팅클라이언트()
    .from("rooms")
    .insert({
      type: "group",
      title: title || "",
      contest_id: contestId || null,
      created_by: 참여자[0]
    })
    .select("id, type, title, contest_id, dm_key, created_by, created_at")
    .single();
  if (결과.error) {
    throw 결과.error;
  }
  await 멤버보장(결과.data.id, 참여자);
  return 결과.data;
}
