// 알림은 로그인한 학생의 실제 장바구니와 팀에서 계산한다.
(function () {
  const 저장접두사 = "행정사_알림_v1:";
  const 기억 = new Map();
  const 날짜표시 = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit"
  });

  function 저장값(키) {
    try {
      return localStorage.getItem(키) || 기억.get(키) || "";
    } catch {
      return 기억.get(키) || "";
    }
  }

  function 저장하기(키, 값) {
    기억.set(키, 값);
    try {
      localStorage.setItem(키, 값);
    } catch {
      // 저장소를 사용할 수 없으면 이 페이지에서만 읽음과 확인 시각을 유지한다.
    }
  }

  function 사용자키(학생, 종류, 이벤트키) {
    return 저장접두사 + encodeURIComponent(학생) + ":" + 종류 + ":" + 이벤트키;
  }

  function 알림받는학생() {
    return 내공개아이디(로그인한학생가져오기());
  }

  function 날짜시각(값) {
    return 값 ? new Date(값).getTime() : NaN;
  }

  function 알림아이콘(종류) {
    const 그림틀 = document.createElement("span");
    그림틀.className = "notification-icon";
    그림틀.setAttribute("aria-hidden", "true");
    const 주소 = "http://www.w3.org/2000/svg";
    const 그림 = document.createElementNS(주소, "svg");
    그림.setAttribute("class", "social-icon");
    그림.setAttribute("viewBox", "0 0 24 24");
    그림.setAttribute("width", "20");
    그림.setAttribute("height", "20");
    그림.setAttribute("focusable", "false");
    const 선 = document.createElementNS(주소, "path");
    선.setAttribute("d", 종류 === "team"
      ? "M15 21H3v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1Zm6 0v-1a5 5 0 0 0-4-5m-4-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3-4a4 4 0 0 1 0 8"
      : "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-10-6v6l4 2");
    그림.appendChild(선);
    그림틀.appendChild(그림);
    return 그림틀;
  }

  function 알림만들기(학생, 공모전들, 장바구니, 팀들) {
    const 공모전찾기 = new Map(공모전들.map(function (공모전) {
      return [공모전.id, 공모전];
    }));
    const 지금 = Date.now();
    const 이벤트들 = new Map();
    장바구니아이디만(장바구니).forEach(function (아이디) {
      const 공모전 = 공모전찾기.get(아이디);
      const 마감시각 = 날짜시각(공모전 && 공모전.마감);
      if (!Number.isFinite(마감시각) || 마감시각 > 지금) {
        return;
      }
      const 키 = "deadline:" + 아이디 + ":" + 마감시각;
      이벤트들.set(키, {
        키,
        종류: "deadline",
        제목: "담은 공모전이 마감됐어요",
        내용: 공모전.이름 || "공모전",
        아이디,
        시각: 마감시각,
        시각이름: "마감"
      });
    });

    팀들.forEach(function (팀) {
      const 공모전 = 공모전찾기.get(팀.contestId);
      const 정원 = Number(팀.max);
      if (!팀.id || !공모전 || !Number.isInteger(정원) || 정원 < 2 ||
          !Array.isArray(팀.members) || !팀.members.includes(학생) ||
          new Set(팀.members.filter(Boolean)).size < 정원) {
        return;
      }
      const 키 = "team:" + 팀.id;
      const 확인키 = 사용자키(학생, "observed", 키);
      const 확정시각 = 날짜시각(팀.completedAt || 팀.completed_at);
      const 저장시각 = Number(저장값(확인키));
      const 확인시각 = 저장시각 > 0 && 저장시각 <= 지금 ? 저장시각 : 지금;
      if (!Number.isFinite(확정시각) && 확인시각 !== 저장시각) {
        저장하기(확인키, String(확인시각));
      }
      이벤트들.set(키, {
        키,
        종류: "team",
        제목: "팀이 완성됐어요",
        내용: (공모전.이름 || "공모전") + " · " + 정원 + "명",
        아이디: 팀.contestId,
        시각: Number.isFinite(확정시각) ? 확정시각 : 확인시각,
        시각이름: Number.isFinite(확정시각) ? "팀 완성" : "팀 완성 확인"
      });
    });
    return Array.from(이벤트들.values()).sort(function (앞, 뒤) {
      return 뒤.시각 - 앞.시각;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    const 목록 = document.getElementById("notification-list");
    const 모두읽기 = document.getElementById("notifications-read-all");
    if (!목록 || !모두읽기) {
      return;
    }

    let 학생 = "";
    let 알림들 = [];
    let 불러옴 = false;
    let 오류 = false;
    let 요청중 = false;
    let 다시불러오기 = false;

    function 읽었나(알림) {
      return 저장값(사용자키(학생, "read", 알림.키)) === "1";
    }

    function 읽음저장(알림) {
      저장하기(사용자키(학생, "read", 알림.키), "1");
    }

    function 상태(문구, 다시시도) {
      const 줄 = document.createElement("li");
      줄.className = "notification-state";
      줄.textContent = 문구;
      줄.setAttribute("role", "status");
      if (다시시도) {
        const 버튼 = document.createElement("button");
        버튼.type = "button";
        버튼.className = "notification-mark-read";
        버튼.textContent = "다시 시도";
        버튼.addEventListener("click", 알림새로받기);
        줄.append(" ", 버튼);
      }
      목록.appendChild(줄);
    }

    function 알림줄(알림) {
      const 새알림 = !읽었나(알림);
      const 줄 = document.createElement("li");
      줄.className = "notification-item" + (새알림 ? " is-unread" : "");
      줄.dataset.notificationType = 알림.종류;

      const 링크 = document.createElement("a");
      링크.className = "notification-main";
      링크.href = "contest.html?id=" + encodeURIComponent(알림.아이디);
      링크.addEventListener("click", function () {
        if (!읽었나(알림)) {
          읽음저장(알림);
          줄.classList.remove("is-unread");
          줄.querySelector(".notification-mark-read")?.remove();
          배지표시();
        }
      });
      const 글 = document.createElement("span");
      글.className = "notification-copy";
      const 제목 = document.createElement("strong");
      제목.className = "notification-title";
      제목.textContent = 알림.제목;
      const 내용 = document.createElement("span");
      내용.className = "notification-description";
      내용.textContent = 알림.내용;
      const 시각 = document.createElement("time");
      시각.className = "notification-time";
      시각.dateTime = new Date(알림.시각).toISOString();
      시각.textContent = 알림.시각이름 + " · " + 날짜표시.format(알림.시각);
      글.append(제목, 내용, 시각);
      링크.append(알림아이콘(알림.종류), 글);
      줄.appendChild(링크);
      if (새알림) {
        const 버튼 = document.createElement("button");
        버튼.type = "button";
        버튼.className = "notification-mark-read";
        버튼.textContent = "읽음";
        버튼.setAttribute("aria-label", 알림.내용 + " 알림을 읽음으로 표시");
        버튼.addEventListener("click", function () {
          읽음저장(알림);
          줄.classList.remove("is-unread");
          링크.focus();
          버튼.remove();
          배지표시();
        });
        줄.appendChild(버튼);
      }
      return 줄;
    }

    function 배지표시() {
      const 새알림수 = 알림들.filter(function (알림) {
        return !읽었나(알림);
      }).length;
      document.querySelectorAll("[data-notification-count]").forEach(function (배지) {
        배지.hidden = 새알림수 === 0;
        배지.textContent = String(새알림수);
      });
      모두읽기.hidden = 알림들.length === 0;
      모두읽기.disabled = 새알림수 === 0;
    }

    function 표시() {
      배지표시();
      목록.textContent = "";
      if (!학생) {
        상태("로그인하면 알림을 확인할 수 있어요.");
        return;
      }
      if (오류) {
        상태("알림을 불러오지 못했어요.", true);
      } else if (!불러옴) {
        상태("알림을 불러오는 중이에요.");
      } else if (!알림들.length) {
        상태("아직 알림이 없어요.");
      }
      알림들.forEach(function (알림) {
        목록.appendChild(알림줄(알림));
      });
    }

    async function 알림새로받기() {
      const 현재학생 = 알림받는학생();
      if (현재학생 !== 학생) {
        학생 = 현재학생;
        알림들 = [];
        불러옴 = false;
        오류 = false;
        표시();
      }
      if (!현재학생) {
        표시();
        return;
      }
      if (요청중) {
        다시불러오기 = true;
        return;
      }
      요청중 = true;
      if (!불러옴 && 오류) {
        오류 = false;
        표시();
      }
      try {
        const [공모전들, 장바구니, 팀들] = await Promise.all([
          getAllContests(), getMyCart(현재학생), 내진행팀(현재학생)
        ]);
        if (현재학생 === 학생) {
          const 새알림들 = 알림만들기(현재학생, 공모전들, 장바구니, 팀들);
          const 바뀜 = !불러옴 || 오류 || JSON.stringify(알림들) !== JSON.stringify(새알림들);
          알림들 = 새알림들;
          불러옴 = true;
          오류 = false;
          if (바뀜) {
            표시();
          }
        }
      } catch {
        if (현재학생 === 학생) {
          오류 = true;
          표시();
        }
      } finally {
        요청중 = false;
        if (다시불러오기) {
          다시불러오기 = false;
          알림새로받기();
        }
      }
    }

    모두읽기.addEventListener("click", function () {
      알림들.forEach(읽음저장);
      표시();
    });
    window.addEventListener("social:datachange", 알림새로받기);
    window.addEventListener("social:viewchange", function (이벤트) {
      if (이벤트.detail && 이벤트.detail.view === "notifications") {
        알림새로받기();
      }
    });
    window.addEventListener("focus", 알림새로받기);
    window.addEventListener("storage", function (이벤트) {
      if (이벤트.key && 이벤트.key.startsWith(저장접두사)) {
        if (학생 && 이벤트.key.startsWith(저장접두사 + encodeURIComponent(학생) + ":")) {
          기억.delete(이벤트.key);
          표시();
        }
        return;
      }
      알림새로받기();
    });
    window.setInterval(function () {
      if (!document.hidden) {
        알림새로받기();
      }
    }, 60000);
    알림새로받기();
  });
})();
