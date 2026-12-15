// 내 프로필 또는 다른 학생의 프로필을 보여 준다.
// 주소에 id가 있으면 그 공개아이디의 학생, 없으면 로그인한 학생이다.
// 학번과 생년월일은 주소와 화면에 넣지 않는다.

document.addEventListener("DOMContentLoaded", function () {
  if (!학생화면지키기()) {
    return;
  }
  if (typeof 프로필저장안내보이기 === "function") {
    프로필저장안내보이기();
  }
  const 수정링크 = document.getElementById("profile-edit-link");
  if (수정링크 && typeof 수정출발기억 === "function") {
    수정링크.addEventListener("click", 수정출발기억);
  }
  const 나 = 로그인한학생가져오기();

  const 화면 = document.getElementById("profile-page");
  const 영역 = document.getElementById("profile-view");
  const 주소 = new URLSearchParams(window.location.search);
  const 공개아이디 = 주소.get("id");
  const 매칭에서 = 주소.get("from") === "matching";
  const 장바구니에서 = 주소.get("from") === "cart";
  const 매칭공모전 = 주소.get("contest") || "";
  const 대상 = 공개아이디 ? 공개아이디로찾기(공개아이디) : 학번으로찾기(나.학번);

  if (!대상) {
    document.title = "행정사";
    영역.appendChild(없는학생());
    화면.hidden = false;
    return;
  }

  const 내프로필인가 = 대상.학번 === 나.학번;

  if (!내프로필인가) {
    const 내아이디 = 공개아이디확보(나);
    if (!내아이디 || typeof isBlockedBetween !== "function") {
      프로필확인실패(영역, 화면);
      return;
    }
    isBlockedBetween(내아이디, 대상.공개아이디).then(function (막힘) {
      if (막힘) {
        document.title = "행정사";
        영역.appendChild(프로필가림());
        화면.hidden = false;
        return;
      }
      프로필내용그리기();
    }).catch(function () {
      프로필확인실패(영역, 화면);
    });
    return;
  }
  프로필내용그리기();

  function 프로필내용그리기() {
  getProfile(대상.공개아이디).then(function (프로필) {
    return Promise.all([
      getMyCart(대상.공개아이디).then(function (목록) {
        return typeof 장바구니아이디만 === "function" ? 장바구니아이디만(목록) : 목록;
      }).catch(function () {
        return null;
      }),
      getAllContests().catch(function () {
        return null;
      })
    ]).then(function (결과) {
      const 아이디들 = 결과[0];
      const 공모전들 = 결과[1];
      const 공모전 = 아이디들 && 공모전들 ? 공모전이름들(아이디들, 공모전들) : null;
      return { 프로필: 프로필, 공모전: 공모전 };
    });
  }).then(function (묶음) {
    const 자료 = 카드자료(대상, 묶음.프로필);
    자료.준비공모전 = 묶음.공모전;
    document.title = (내프로필인가 ? "내 정보" : 자료.닉네임) + " | 행정사";
    const 도구 = document.getElementById("profile-toolbar");
    도구.hidden = false;
    if (!내프로필인가) {
      document.getElementById("profile-edit-link").hidden = true;
    }
    if ((매칭에서 || 장바구니에서) && 매칭공모전) {
      const 돌아가기 = 도구.querySelector("a.profile-link");
      if (돌아가기) {
        if (장바구니에서) {
          돌아가기.href = "home.html?students=" + encodeURIComponent(매칭공모전);
          돌아가기.textContent = "← 목록으로";
        } else {
          돌아가기.href = "matching.html?contest=" + encodeURIComponent(매칭공모전);
          돌아가기.textContent = "← 추천 목록으로";
        }
      }
    }
    const 카드 = 프로필카드만들기(자료);
    if (!내프로필인가) {
      카드.appendChild(프로필버튼(나, 대상, 매칭에서 || 장바구니에서, 매칭공모전));
      if (typeof 차단하기버튼 === "function") {
        카드.appendChild(차단하기버튼(대상.공개아이디, 자료.닉네임));
      }
    } else if (typeof 차단관리버튼 === "function") {
      카드.appendChild(차단관리버튼());
    }
    영역.appendChild(카드);
    프로필온도채우기(공개아이디확보(나), 대상.공개아이디, 내프로필인가, 묶음.프로필.showTemp !== false);
    화면.hidden = false;
  }).catch(function () {
    document.title = "행정사";
    영역.appendChild(불러오기실패());
    화면.hidden = false;
  });
  }
});

// 사진 오른쪽에 협업 온도를 둔다. 확인이 끝나기 전에는 숫자를 만들지 않는다.
function 프로필온도채우기(내아이디, 상대아이디, 내프로필인가, 공개함) {
  const 칸 = document.getElementById("profile-temp");
  if (!칸) {
    return;
  }
  const 버튼 = document.createElement("button");
  버튼.type = "button";
  버튼.className = "temp-button";
  const 라벨 = document.createElement("span");
  라벨.className = "temp-label";
  라벨.textContent = "협업 온도";
  const 값 = document.createElement("span");
  값.className = "temp-value";
  값.textContent = "…℃";
  버튼.append(라벨, 값);
  버튼.addEventListener("click", function () {
    if (typeof 온도안내열기 === "function") {
      온도안내열기();
    }
  });
  칸.appendChild(버튼);

  if (내프로필인가) {
    const 안내 = document.createElement("p");
    안내.className = "profile-temp-note";
    안내.textContent = 공개함 ? "같은 공모전 학생에게 공개 중" : "비공개 중";
    칸.appendChild(안내);
    온도그리고칭찬(상대아이디, 값, 칸);
    return;
  }

  if (typeof hasSharedContest !== "function") {
    if (typeof 온도실패 === "function") {
      온도실패(값);
    }
    return;
  }
  hasSharedContest(내아이디, 상대아이디).then(function (같이) {
    if (!같이) {
      온도대신안내(칸, "같은 공모전을 담은 학생만 협업 온도를 볼 수 있어요.");
      return;
    }
    if (!공개함) {
      온도대신안내(칸, "이 학생은 협업 온도를 공개하지 않았어요.");
      return;
    }
    온도그리고칭찬(상대아이디, 값, 칸);
  }).catch(function () {
    if (typeof 온도실패 === "function") {
      온도실패(값);
    }
  });
}

function 온도대신안내(칸, 문장) {
  while (칸.firstChild) {
    칸.removeChild(칸.firstChild);
  }
  const 안내 = document.createElement("p");
  안내.className = "profile-temp-note";
  안내.textContent = 문장;
  칸.appendChild(안내);
}

function 온도그리고칭찬(아이디, 값, 칸) {
  if (typeof getTemperature !== "function") {
    if (typeof 온도실패 === "function") {
      온도실패(값);
    }
    return;
  }
  getTemperature(아이디).then(function (숫자) {
    값.classList.remove("is-error");
    값.textContent = "🌡️ " + Number(숫자).toFixed(1) + "℃";
    if (typeof getTopPraises !== "function") {
      칸.appendChild(칭찬구역([]));
      return null;
    }
    return getTopPraises(아이디).then(function (목록) {
      칸.appendChild(칭찬구역(목록 || []));
    }).catch(function () {
      const 안내 = document.createElement("p");
      안내.className = "profile-temp-note";
      안내.textContent = "칭찬을 불러오지 못했어요.";
      칸.appendChild(안내);
    });
  }).catch(function () {
    if (typeof 온도실패 === "function") {
      온도실패(값);
    }
  });
}

function 칭찬구역(목록) {
  const 구역 = document.createElement("div");
  구역.className = "profile-praises";
  const 제목 = document.createElement("p");
  제목.className = "profile-praise-title";
  제목.textContent = "많이 받은 칭찬";
  구역.appendChild(제목);
  if (!목록.length) {
    const 없음 = document.createElement("p");
    없음.className = "profile-temp-note";
    없음.textContent = "아직 받은 칭찬이 없어요.";
    구역.appendChild(없음);
    return 구역;
  }
  const 줄 = document.createElement("div");
  줄.className = "pill-list";
  목록.slice(0, 3).forEach(function (항목) {
    const 칩 = document.createElement("span");
    칩.className = "pill is-static";
    const 아이콘 = String(항목.icon || "").trim();
    const 문장 = String(항목.text || "").trim();
    칩.textContent = 아이콘 ? 아이콘 + " " + 문장 : 문장;
    줄.appendChild(칩);
  });
  구역.appendChild(줄);
  return 구역;
}

function 학번으로찾기(학번) {
  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  return 명단.find(function (사람) {
    return 사람.학번 === 학번;
  }) || null;
}

function 카드자료(사람, 원본) {
  return {
    닉네임: 원본.닉네임 || 사람.닉네임,
    소개: 원본.소개,
    참여상태: 원본.참여상태,
    학과: "행정학과",
    학년: 사람.학년,
    강점: 원본.강점,
    성격: 원본.성격,
    요일: 원본.요일,
    시간: 원본.시간,
    활동방식: 원본.활동방식,
    연락수단: 원본.연락수단,
    연락스타일: 원본.연락스타일,
    AI: 원본.AI,
    관심분야: 원본.관심분야,
    활동목적: 원본.활동목적,
    준비공모전: 공모전이름들(원본.준비공모전)
  };
}

function 공모전이름들(아이디들, 목록) {
  if (!목록) {
    return [];
  }
  return (아이디들 || []).map(function (아이디) {
    const 공고 = 목록.find(function (항목) {
      return 항목.id === 아이디;
    });
    return 공고 ? 공고.이름 : "";
  }).filter(Boolean);
}

function 프로필버튼(나, 대상, 매칭에서, 공모전아이디) {
  const 줄 = document.createElement("div");
  줄.className = "profile-actions";

  const 채팅 = document.createElement(매칭에서 ? "button" : "a");
  채팅.className = "primary-button";
  if (매칭에서) {
    채팅.type = "button";
    채팅.textContent = "대화 시작하기";
  } else {
    채팅.href = "home.html?chat=" + encodeURIComponent(대상.공개아이디);
    채팅.textContent = "채팅하기";
  }

  const 찜 = document.createElement("button");
  찜.type = "button";
  찜.className = "ghost-button";
  찜.disabled = true;
  찜.textContent = "불러오는 중이에요";

  const 안내 = document.createElement("p");
  안내.className = "message";
  안내.hidden = true;

  const 내아이디 = 공개아이디확보(나);
  if (매칭에서) {
    찜.dataset.fromMatching = "true";
    채팅.addEventListener("click", function () {
      if (채팅.disabled || 채팅.getAttribute("aria-disabled") === "true") {
        return;
      }
      채팅.disabled = true;
      안내.hidden = true;
      const 실패 = function (글) {
        안내.textContent = 글;
        안내.hidden = false;
        채팅.disabled = false;
      };
      if (!내아이디 || typeof isBlockedBetween !== "function") {
        실패("정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      isBlockedBetween(내아이디, 대상.공개아이디).then(function (막힘) {
        if (막힘) {
          실패("현재 대화를 시작할 수 없어요.");
          return;
        }
        return getOrCreateDmRoom(내아이디, 대상.공개아이디).then(function () {
          let 주소 = "home.html?chat=" + encodeURIComponent(대상.공개아이디);
          if (공모전아이디) {
            주소 += "&contest=" + encodeURIComponent(공모전아이디);
          }
          window.location.href = 주소;
        });
      }).catch(function (오류) {
        const 막힌시작 = 오류 && (오류.code === "CHAT_BLOCKED" || (typeof 차단서버코드 === "function" && 차단서버코드(오류) === "USER_BLOCKED"));
        실패(막힌시작 ? "현재 대화를 시작할 수 없어요." : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      });
    });
  }
  찜.addEventListener("click", function () {
    찜누르기(찜, 안내, 내아이디, 대상.공개아이디);
  });

  if (typeof isLiked !== "function" || !내아이디) {
    안내.textContent = typeof 찜연결문구 === "string" ? 찜연결문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
    안내.hidden = false;
  } else {
    isLiked(내아이디, 대상.공개아이디).then(function (켜짐) {
      찜버튼글(찜, 켜짐);
      찜.disabled = false;
    }).catch(function () {
      안내.textContent = typeof 찜연결문구 === "string" ? 찜연결문구 : "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
      안내.hidden = false;
    });
  }

  줄.append(채팅, 찜, 안내);
  return 줄;
}

function 찜누르기(버튼, 안내, 내아이디, 상대아이디) {
  if (버튼.disabled) {
    return;
  }
  const 이전 = 버튼.getAttribute("aria-pressed") === "true";
  버튼.disabled = true;
  안내.hidden = true;
  const 작업 = 이전 ? unlike(내아이디, 상대아이디) : like(내아이디, 상대아이디);
  작업.then(function () {
    찜버튼글(버튼, !이전);
  }).catch(function () {
    찜버튼글(버튼, 이전);
    안내.textContent = typeof 찜실패문구 === "string" ? 찜실패문구 : "처리하지 못했어요. 다시 시도해 주세요.";
    안내.hidden = false;
  }).then(function () {
    버튼.disabled = false;
  });
}

function 찜버튼글(버튼, 켜짐) {
  const 매칭 = 버튼.dataset.fromMatching === "true";
  if (매칭) {
    버튼.textContent = 켜짐 ? "찜했어요" : "찜하기";
  } else {
    버튼.textContent = 켜짐 ? "♥ 찜했어요" : "♡ 찜하기";
  }
  버튼.setAttribute("aria-pressed", 켜짐 ? "true" : "false");
}

function 프로필가림() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "현재 해당 프로필을 확인할 수 없어요.";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button profile-link";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}

function 프로필확인실패(영역, 화면) {
  document.title = "행정사";
  영역.textContent = "";
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";
  const 다시 = document.createElement("button");
  다시.type = "button";
  다시.className = "ghost-button profile-link";
  다시.textContent = "다시 시도";
  다시.addEventListener("click", function () {
    window.location.reload();
  });
  상자.append(안내, 다시);
  영역.appendChild(상자);
  화면.hidden = false;
}

function 볼수없는프로필() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "볼 수 없는 프로필이에요";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button profile-link";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}

function 불러오기실패() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = 프로필연결문구;
  상자.appendChild(안내);
  return 상자;
}

function 없는학생() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "학생을 찾을 수 없어요";
  const 버튼 = document.createElement("a");
  버튼.className = "ghost-button profile-link";
  버튼.href = "home.html";
  버튼.textContent = "홈으로";
  상자.append(안내, 버튼);
  return 상자;
}
