// 대화 저장과 불러오기.
// 지금은 이 브라우저의 localStorage만 쓴다.
// 나중에 서버로 바꿀 때는 이 파일의 함수 안만 바꾸면 된다.

const 대화저장키 = "행정사_대화";

// 저장된 대화가 없으면 시연 초안을 복사해서 시작한다.
function 대화불러오기() {
  const 저장된글 = localStorage.getItem(대화저장키);
  if (!저장된글) {
    return 초안저장();
  }
  try {
    const 값 = JSON.parse(저장된글);
    if (!Array.isArray(값)) {
      return 초안저장();
    }
    return 값;
  } catch (오류) {
    return [];
  }
}

function 초안저장() {
  const 복사 = JSON.parse(JSON.stringify(typeof 대화초안 === "undefined" ? [] : 대화초안));
  localStorage.setItem(대화저장키, JSON.stringify(복사));
  return 복사;
}

function 시연대화초기화() {
  return 초안저장();
}

function 대화저장(목록) {
  localStorage.setItem(대화저장키, JSON.stringify(목록));
}

function 내대화목록(학번) {
  return 대화불러오기()
    .filter(function (대화) {
      return 대화.참여자 && 대화.참여자.indexOf(학번) !== -1;
    })
    .sort(function (가, 나) {
      return 마지막시간(나) - 마지막시간(가);
    });
}

function 대화하나(아이디) {
  return 대화불러오기().find(function (대화) {
    return 대화.id === 아이디;
  }) || null;
}

// 이미 이야기한 상대면 그 대화를, 아니면 빈 대화를 만든다.
function 대화열거나만들기(내학번, 상대학번) {
  const 목록 = 대화불러오기();
  const 있던대화 = 목록.find(function (대화) {
    return 대화.참여자.indexOf(내학번) !== -1 && 대화.참여자.indexOf(상대학번) !== -1;
  });
  if (있던대화) {
    return 있던대화;
  }
  const 새대화 = {
    id: "chat-" + Date.now(),
    참여자: [내학번, 상대학번],
    메시지: []
  };
  목록.push(새대화);
  대화저장(목록);
  return 새대화;
}

function 메시지추가(대화아이디, 보낸학번, 내용) {
  const 목록 = 대화불러오기();
  const 대화 = 목록.find(function (항목) {
    return 항목.id === 대화아이디;
  });
  if (!대화) {
    return null;
  }
  const 메시지 = {
    보낸학번: 보낸학번,
    내용: 내용,
    시간: new Date().toISOString(),
    읽음: false
  };
  대화.메시지.push(메시지);
  대화저장(목록);
  return 메시지;
}

// 대화창을 연 사람은 상대가 보낸 메시지를 읽은 것으로 표시한다.
function 상대메시지읽음(대화아이디, 내학번) {
  const 목록 = 대화불러오기();
  const 대화 = 목록.find(function (항목) {
    return 항목.id === 대화아이디;
  });
  if (!대화) {
    return false;
  }
  let 바뀜 = false;
  대화.메시지.forEach(function (메시지) {
    if (메시지.보낸학번 !== 내학번 && !메시지.읽음) {
      메시지.읽음 = true;
      바뀜 = true;
    }
  });
  if (바뀜) {
    대화저장(목록);
  }
  return 바뀜;
}

function 안읽은수(대화, 내학번) {
  return (대화.메시지 || []).filter(function (메시지) {
    return 메시지.보낸학번 !== 내학번 && !메시지.읽음;
  }).length;
}

function 마지막메시지(대화) {
  const 메시지 = 대화.메시지 || [];
  return 메시지.length ? 메시지[메시지.length - 1] : null;
}

function 마지막시간(대화) {
  const 메시지 = 마지막메시지(대화);
  return 메시지 ? new Date(메시지.시간).getTime() : 0;
}

function 상대학번(대화, 내학번) {
  return (대화.참여자 || []).find(function (학번) {
    return 학번 !== 내학번;
  }) || "";
}
