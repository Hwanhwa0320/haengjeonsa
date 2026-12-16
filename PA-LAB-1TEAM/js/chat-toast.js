// 학생 화면의 실시간 채팅 팝업.
// 채팅 목록용 구독(my-rooms)은 건드리지 않고, 팝업 전용 채널만 연다.
// 메시지 본문은 참여와 차단을 확인한 뒤에만 화면에 넣는다.
// 팝업을 닫아도 읽음 처리하지 않는다. 읽음은 채팅방을 열 때 기존 기능이 한다.

(function () {
  const 표시시간 = 5000;
  let 채널 = null;
  let 구독기준 = 0;
  let 타이머 = 0;
  let 닫기예약 = 0;
  let 호버 = false;
  let 최신번호 = 0;
  let 상자 = null;
  let 연사람 = "";
  const 본적있는아이디 = [];

  document.addEventListener("DOMContentLoaded", function () {
    if (window.채팅팝업켰음) {
      return;
    }
    if (!document.body || document.getElementById("login-form") || document.getElementById("admin-app") || document.querySelector(".admin-shell, #admin-page")) {
      return;
    }
    const 학생 = typeof 로그인한학생가져오기 === "function" ? 로그인한학생가져오기() : null;
    const 내아이디 = typeof 공개아이디확보 === "function" ? 공개아이디확보(학생) : "";
    if (!학생 || !내아이디 || !window.sb || !window.sb.channel) {
      return;
    }
    window.채팅팝업켰음 = true;
    연사람 = 내아이디;
    상자만들기();
    구독시작(내아이디);
    window.addEventListener("pagehide", 정리);
    const 로그아웃 = document.getElementById("logout-button");
    if (로그아웃) {
      로그아웃.addEventListener("click", 정리);
    }
  });

  function 정리() {
    window.clearTimeout(타이머);
    window.clearTimeout(닫기예약);
    타이머 = 0;
    구독기준 = 0;
    최신번호 += 1;
    if (채널 && window.sb && typeof window.sb.removeChannel === "function") {
      const 끌채널 = 채널;
      채널 = null;
      try {
        window.sb.removeChannel(끌채널);
      } catch (오류) {
        채널 = null;
      }
    }
    if (상자) {
      상자.hidden = true;
      상자.classList.remove("is-shown");
    }
  }

  function 구독시작(내아이디) {
    try {
      채널 = window.sb.channel("chat-toast-" + 내아이디)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "messages"
        }, function (페이로드) {
          try {
            const 메시지 = typeof 메시지모양 === "function" ? 메시지모양(페이로드 && 페이로드.new) : null;
            메시지도착(내아이디, 메시지);
          } catch (오류) {
            return;
          }
        })
        .subscribe(function (상태) {
          if (상태 === "SUBSCRIBED") {
            구독기준 = Date.now();
            return;
          }
          if (상태 === "CHANNEL_ERROR" || 상태 === "TIMED_OUT" || 상태 === "CLOSED") {
            구독기준 = 0;
          }
        });
    } catch (오류) {
      채널 = null;
    }
  }

  function 메시지도착(내아이디, 메시지) {
    if (!메시지 || !메시지.id || !메시지.roomId || 내아이디 !== 연사람) {
      return;
    }
    if (!구독기준) {
      return;
    }
    const 시각 = Date.parse(메시지.createdAt);
    if (!시각 || 시각 < 구독기준 - 2000) {
      return;
    }
    if (본적있는아이디.indexOf(메시지.id) !== -1) {
      return;
    }
    if (메시지.senderId === 내아이디 || 안내메시지인가(메시지)) {
      아이디기억(메시지.id);
      return;
    }
    if (지금보는방인가(메시지.roomId)) {
      아이디기억(메시지.id);
      return;
    }
    const 번호 = ++최신번호;
    알림정보(내아이디, 메시지).then(function (정보) {
      if (!정보 || 번호 !== 최신번호 || 내아이디 !== 연사람) {
        return;
      }
      아이디기억(메시지.id);
      팝업채우기(정보);
    }).catch(function () {
      return;
    });
  }

  function 아이디기억(아이디) {
    if (!아이디 || 본적있는아이디.indexOf(아이디) !== -1) {
      return;
    }
    본적있는아이디.push(아이디);
    if (본적있는아이디.length > 200) {
      본적있는아이디.splice(0, 본적있는아이디.length - 200);
    }
  }

  function 안내메시지인가(메시지) {
    if (메시지.kind === "system") {
      return true;
    }
    const 본문 = String(메시지.body || "");
    if (typeof 안내문장인가 === "function" && 안내문장인가(본문)) {
      return true;
    }
    return 본문.indexOf("매칭") !== -1 || 본문.indexOf("팀이 확정") !== -1;
  }

  function 지금보는방인가(방아이디) {
    if (typeof 열린방아이디 === "undefined" || 열린방아이디 !== 방아이디) {
      return false;
    }
    const 창 = document.getElementById("chat-window");
    if (!창 || 창.hidden || document.hidden) {
      return false;
    }
    return !창.closest("[hidden]");
  }

  // 참여와 차단을 확인하지 못하면 null. 본문은 그때 화면에 넣지 않는다.
  function 알림정보(내아이디, 메시지) {
    return 참여중인가(내아이디, 메시지.roomId).then(function (참여) {
      if (!참여) {
        return null;
      }
      return 보낸사람막힘(내아이디, 메시지.senderId).then(function (막힘) {
        if (막힘 !== false) {
          return null;
        }
        return 방정보(메시지.roomId).then(function (방) {
          if (!방) {
            return null;
          }
          return 닉네임받기(메시지.senderId).then(function (닉네임) {
            const 단체 = 방.type !== "dm";
            return {
              id: 메시지.id,
              roomId: 메시지.roomId,
              senderId: 메시지.senderId,
              type: 방.type || "dm",
              title: 방.title || "단체 대화",
              nickname: 닉네임 || "학생",
              group: 단체,
              preview: 미리보기(메시지.body)
            };
          });
        });
      });
    });
  }

  function 참여중인가(내아이디, 방아이디) {
    return window.sb
      .from("room_members")
      .select("user_id")
      .eq("room_id", 방아이디)
      .eq("user_id", 내아이디)
      .maybeSingle()
      .then(function (결과) {
        return !!(결과 && !결과.error && 결과.data && 결과.data.user_id === 내아이디);
      }, function () {
        return false;
      });
  }

  // true면 막힌 것, false면 열어도 되는 것. 확인 실패는 true로 보아 내용을 숨긴다.
  function 보낸사람막힘(내아이디, 상대아이디) {
    if (!상대아이디 || typeof getBlockedIds !== "function") {
      return Promise.resolve(true);
    }
    return getBlockedIds(내아이디, true).then(function (집합) {
      if (!집합 || typeof 집합.has !== "function") {
        return true;
      }
      return 집합.has(상대아이디);
    }, function () {
      return true;
    });
  }

  function 방정보(방아이디) {
    return window.sb
      .from("rooms")
      .select("id, type, title")
      .eq("id", 방아이디)
      .maybeSingle()
      .then(function (결과) {
        if (!결과 || 결과.error || !결과.data) {
          return null;
        }
        return 결과.data;
      }, function () {
        return null;
      });
  }

  function 닉네임받기(공개아이디) {
    const 기본 = typeof 공개아이디닉네임 === "function" ? 공개아이디닉네임(공개아이디) : "";
    if (typeof getProfile !== "function") {
      return Promise.resolve(기본 || "학생");
    }
    return getProfile(공개아이디).then(function (프로필) {
      return (프로필 && 프로필.닉네임) || 기본 || "학생";
    }, function () {
      return 기본 || "학생";
    });
  }

  function 미리보기(글) {
    let 본문 = String(글 || "").replace(/\s+/g, " ").trim();
    본문 = 본문.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "•••");
    본문 = 본문.replace(/(?:\+?82[-\s]?)?0?1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, "•••");
    본문 = 본문.replace(/\b20\d{7}\b/g, "•••");
    return 본문;
  }

  function 상자만들기() {
    상자 = document.createElement("div");
    상자.id = "chat-toast";
    상자.className = "chat-toast";
    상자.hidden = true;
    상자.setAttribute("role", "status");
    상자.setAttribute("aria-live", "polite");

    const 열기 = document.createElement("button");
    열기.type = "button";
    열기.className = "chat-toast-open";
    열기.id = "chat-toast-open";

    const 머리 = document.createElement("span");
    머리.className = "chat-toast-head";
    const 표식 = document.createElement("span");
    표식.className = "chat-toast-mark";
    표식.setAttribute("aria-hidden", "true");
    표식.appendChild(채팅아이콘());
    const 제목 = document.createElement("span");
    제목.className = "chat-toast-title";
    제목.textContent = "새 메시지가 도착했어요";
    머리.append(표식, 제목);

    const 가운데 = document.createElement("span");
    가운데.className = "chat-toast-person";
    const 아바타 = document.createElement("span");
    아바타.className = "chat-toast-avatar";
    아바타.id = "chat-toast-avatar";
    const 이름묶음 = document.createElement("span");
    이름묶음.className = "chat-toast-names";
    const 방이름 = document.createElement("span");
    방이름.className = "chat-toast-room";
    방이름.id = "chat-toast-room";
    방이름.hidden = true;
    const 닉네임 = document.createElement("span");
    닉네임.className = "chat-toast-name";
    닉네임.id = "chat-toast-name";
    const 시각 = document.createElement("span");
    시각.className = "chat-toast-time";
    시각.textContent = "방금 전";
    이름묶음.append(방이름, 닉네임, 시각);
    가운데.append(아바타, 이름묶음);

    const 내용 = document.createElement("span");
    내용.className = "chat-toast-preview";
    내용.id = "chat-toast-preview";

    열기.append(머리, 가운데, 내용);
    열기.addEventListener("click", 팝업열기);

    const 닫기 = document.createElement("button");
    닫기.type = "button";
    닫기.className = "chat-toast-close";
    닫기.setAttribute("aria-label", "알림 닫기");
    닫기.textContent = "×";
    닫기.addEventListener("click", function (이벤트) {
      이벤트.stopPropagation();
      팝업닫기(true);
    });

    상자.append(열기, 닫기);
    if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
      상자.addEventListener("mouseenter", function () {
        호버 = true;
        window.clearTimeout(타이머);
      });
      상자.addEventListener("mouseleave", function () {
        호버 = false;
        타이머시작();
      });
    }
    document.body.appendChild(상자);
  }

  function 팝업채우기(정보) {
    if (!상자) {
      return;
    }
    상자.dataset.roomId = 정보.roomId;
    상자.dataset.senderId = 정보.senderId;
    상자.dataset.roomType = 정보.type;
    상자.dataset.group = 정보.group ? "yes" : "no";
    const 방이름 = document.getElementById("chat-toast-room");
    const 닉네임 = document.getElementById("chat-toast-name");
    const 내용 = document.getElementById("chat-toast-preview");
    const 열기 = document.getElementById("chat-toast-open");
    if (방이름) {
      방이름.hidden = !정보.group;
      방이름.textContent = 정보.group ? 정보.title : "";
    }
    if (닉네임) {
      닉네임.textContent = 정보.nickname;
    }
    if (내용) {
      내용.textContent = 정보.preview;
    }
    if (열기) {
      열기.setAttribute("aria-label", 정보.group
        ? 정보.title + " 채팅방 열기, " + 정보.nickname
        : 정보.nickname + " 채팅방 열기");
    }
    아바타그리기(정보.nickname);
    window.clearTimeout(닫기예약);
    상자.hidden = false;
    상자.classList.remove("is-shown");
    window.requestAnimationFrame(function () {
      if (상자) {
        상자.classList.add("is-shown");
      }
    });
    타이머시작();
  }

  function 아바타그리기(닉네임) {
    const 칸 = document.getElementById("chat-toast-avatar");
    if (!칸) {
      return;
    }
    칸.textContent = "";
    const 글자 = String(닉네임 || "").trim().charAt(0);
    if (글자) {
      칸.textContent = 글자;
      return;
    }
    칸.appendChild(사람아이콘());
  }

  function 타이머시작() {
    window.clearTimeout(타이머);
    if (호버 || !상자 || 상자.hidden) {
      return;
    }
    타이머 = window.setTimeout(function () {
      팝업닫기(false);
    }, 표시시간);
  }

  function 팝업닫기(즉시) {
    window.clearTimeout(타이머);
    타이머 = 0;
    if (!상자) {
      return;
    }
    상자.classList.remove("is-shown");
    if (즉시) {
      상자.hidden = true;
      return;
    }
    닫기예약 = window.setTimeout(function () {
      if (상자 && !상자.classList.contains("is-shown")) {
        상자.hidden = true;
      }
    }, 260);
  }

  function 팝업열기() {
    if (!상자 || !연사람) {
      return;
    }
    const 방아이디 = 상자.dataset.roomId || "";
    const 보낸사람 = 상자.dataset.senderId || "";
    const 종류 = 상자.dataset.roomType || "dm";
    const 단체 = 상자.dataset.group === "yes";
    const 방이름 = (document.getElementById("chat-toast-room") || {}).textContent || "";
    const 닉네임 = (document.getElementById("chat-toast-name") || {}).textContent || "학생";
    참여중인가(연사람, 방아이디).then(function (참여) {
      if (!참여) {
        팝업닫기(true);
        return null;
      }
      return 보낸사람막힘(연사람, 보낸사람);
    }).then(function (막힘) {
      if (막힘 === null) {
        return;
      }
      if (막힘 !== false) {
        팝업닫기(true);
        return;
      }
      팝업닫기(true);
      if (typeof 대화창열기 === "function" && document.getElementById("chat-preview")) {
        대화창열기(방아이디, 단체 ? "" : 보낸사람, 단체 ? 방이름 : 닉네임, 종류);
        return;
      }
      if (종류 === "dm" && 보낸사람) {
        window.location.href = "home.html?chat=" + encodeURIComponent(보낸사람);
        return;
      }
      window.location.href = "home.html?room=" + encodeURIComponent(방아이디);
    }).catch(function () {
      팝업닫기(true);
    });
  }

  function 채팅아이콘() {
    const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    그림.setAttribute("viewBox", "0 0 24 24");
    그림.setAttribute("aria-hidden", "true");
    const 모양 = document.createElementNS("http://www.w3.org/2000/svg", "path");
    모양.setAttribute("fill", "none");
    모양.setAttribute("stroke", "currentColor");
    모양.setAttribute("stroke-width", "1.8");
    모양.setAttribute("stroke-linejoin", "round");
    모양.setAttribute("d", "M5 6.5h14v9H8l-3 2.5v-11.5z");
    그림.appendChild(모양);
    return 그림;
  }

  function 사람아이콘() {
    const 그림 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    그림.setAttribute("viewBox", "0 0 24 24");
    그림.setAttribute("aria-hidden", "true");
    const 머리 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    머리.setAttribute("cx", "12");
    머리.setAttribute("cy", "8");
    머리.setAttribute("r", "3.2");
    머리.setAttribute("fill", "none");
    머리.setAttribute("stroke", "currentColor");
    머리.setAttribute("stroke-width", "1.8");
    const 몸 = document.createElementNS("http://www.w3.org/2000/svg", "path");
    몸.setAttribute("fill", "none");
    몸.setAttribute("stroke", "currentColor");
    몸.setAttribute("stroke-width", "1.8");
    몸.setAttribute("d", "M6 19.2c.7-3 2.8-4.6 6-4.6s5.3 1.6 6 4.6");
    그림.append(머리, 몸);
    return 그림;
  }
})();
