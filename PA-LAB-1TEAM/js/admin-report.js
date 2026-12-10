// 관리자의 신고 처리와 이용 정지.
// 화면에는 닉네임과 공개아이디만 둔다. 학번과 생년월일은 넣지 않는다.
// 신고 내용과 정지 사유는 이 화면에서만 보인다.

let 신고필터 = "접수";
let 보는신고 = "";
let 정지기간 = "";
let 신고캐시 = [];
let 정지캐시 = [];
let 해제대상 = "";

document.addEventListener("DOMContentLoaded", function () {
  if (!document.getElementById("panel-reports")) {
    return;
  }
  if (typeof 로그인한관리자가져오기 !== "function" || !로그인한관리자가져오기()) {
    return;
  }
  신고관리준비();
});

function 신고관리준비() {
  document.querySelectorAll("[data-report-tab]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      신고탭(버튼.dataset.reportTab);
    });
  });
  document.querySelectorAll("[data-report-filter]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      신고필터 = 버튼.dataset.reportFilter;
      신고필터표시();
      신고표그리기();
    });
  });
  document.getElementById("report-back").addEventListener("click", 신고상세닫기);
  document.getElementById("report-status-open").addEventListener("click", function () {
    상태저장("접수");
  });
  document.getElementById("report-status-done").addEventListener("click", function () {
    상태저장("처리 완료");
  });
  document.getElementById("report-status-no").addEventListener("click", function () {
    상태저장("반려");
  });
  document.querySelectorAll("[data-ban-days]").forEach(function (버튼) {
    버튼.addEventListener("click", function () {
      정지기간 = 버튼.dataset.banDays;
      document.querySelectorAll("[data-ban-days]").forEach(function (다른버튼) {
        다른버튼.setAttribute("aria-pressed", 다른버튼 === 버튼 ? "true" : "false");
      });
      document.getElementById("ban-error").hidden = true;
    });
  });
  document.getElementById("report-ban").addEventListener("click", 정지창열기);
  document.getElementById("ban-dialog-no").addEventListener("click", 정지창닫기);
  document.getElementById("ban-dialog-yes").addEventListener("click", 정지확정);
  document.getElementById("ban-confirm-no").addEventListener("click", function () {
    해제대상 = "";
    document.getElementById("ban-confirm").hidden = true;
  });
  document.getElementById("ban-confirm-yes").addEventListener("click", 정지해제확정);
  document.getElementById("ban-rows").addEventListener("click", function (이벤트) {
    const 버튼 = 이벤트.target.closest(".ban-lift");
    if (!버튼 || 버튼.disabled) {
      return;
    }
    해제대상 = 버튼.dataset.publicId;
    const 사람 = 학생표시(해제대상);
    document.getElementById("ban-confirm-text").textContent = 사람.닉네임 + "님의 정지를 해제할까요?";
    document.getElementById("ban-confirm").hidden = false;
  });
  document.getElementById("report-rows").addEventListener("click", function (이벤트) {
    const 줄 = 이벤트.target.closest("tr[data-report-id]");
    if (!줄) {
      return;
    }
    신고상세열기(줄.dataset.reportId);
  });
  신고필터표시();
  신고관리새로고침();
}

function 신고관리새로고침() {
  if (!document.getElementById("report-rows")) {
    return;
  }
  const 프로필 = typeof getProfiles === "function" && typeof 학생명단 !== "undefined"
    ? getProfiles(학생명단.map(function (사람) { return 사람.공개아이디; })).catch(function () { return null; })
    : Promise.resolve(null);
  프로필.then(function () {
    return Promise.all([신고목록받기(), 정지목록받기()]);
  }).then(function (결과) {
    신고캐시 = 결과[0] || [];
    정지캐시 = 결과[1] || [];
    신고오류("");
    정지오류("");
    신고표그리기();
    정지표그리기();
    if (보는신고) {
      신고상세열기(보는신고);
    }
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    신고캐시 = [];
    정지캐시 = [];
    신고표그리기();
    정지표그리기();
    신고오류(신고연결문구);
    정지오류(신고연결문구);
  });
}

function 신고오류(글) {
  const 안내 = document.getElementById("report-load-error");
  if (!안내) {
    return;
  }
  안내.textContent = 글 || "";
  안내.hidden = !글;
}

function 정지오류(글) {
  const 안내 = document.getElementById("ban-load-error");
  if (!안내) {
    return;
  }
  안내.textContent = 글 || "";
  안내.hidden = !글;
}

function 신고탭(이름) {
  document.querySelectorAll("[data-report-tab]").forEach(function (버튼) {
    if (버튼.dataset.reportTab === 이름) {
      버튼.setAttribute("aria-current", "page");
    } else {
      버튼.removeAttribute("aria-current");
    }
  });
  const 목록인가 = 이름 === "list";
  document.getElementById("report-list-view").hidden = !목록인가;
  document.getElementById("report-ban-view").hidden = 목록인가;
  if (목록인가) {
    신고상세닫기();
    신고표그리기();
  } else {
    보는신고 = "";
    document.getElementById("report-detail-view").hidden = true;
    정지창닫기();
    정지표그리기();
  }
}

function 신고필터표시() {
  document.querySelectorAll("[data-report-filter]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", 버튼.dataset.reportFilter === 신고필터 ? "true" : "false");
  });
}

function 신고찾기(아이디) {
  return 신고캐시.find(function (항목) {
    return String(항목.id) === String(아이디);
  }) || null;
}

function 신고표그리기() {
  const 몸 = document.getElementById("report-rows");
  const 없음 = document.getElementById("report-empty");
  if (!몸) {
    return;
  }
  몸.textContent = "";
  const 목록 = 신고캐시.filter(function (항목) {
    return 항목.상태 === 신고필터;
  });
  없음.hidden = 목록.length !== 0;
  const 표 = 몸.closest(".admin-table-wrap");
  if (표) {
    표.hidden = 목록.length === 0;
  }
  목록.forEach(function (항목) {
    const 신고자 = 학생표시(항목.신고자);
    const 대상 = 학생표시(항목.대상);
    const 행 = document.createElement("tr");
    행.dataset.reportId = 항목.id;
    행.tabIndex = 0;
    행.setAttribute("role", "button");
    행.setAttribute("aria-label", 대상.닉네임 + " 신고 상세");
    행.appendChild(칸(보일시각(항목.시간)));
    행.appendChild(칸(신고자.닉네임 + " · " + 신고자.공개아이디));
    행.appendChild(칸(대상.닉네임 + " · " + 대상.공개아이디));
    행.appendChild(칸(항목.사유 || ""));
    행.appendChild(칸(항목.설명 || ""));
    행.appendChild(칸(항목.상태 || ""));
    행.addEventListener("keydown", function (이벤트) {
      if (이벤트.key === "Enter") {
        신고상세열기(항목.id);
      }
    });
    몸.appendChild(행);
  });
}

function 칸(글자) {
  const 셀 = document.createElement("td");
  셀.textContent = 글자;
  return 셀;
}

function 신고상세열기(아이디) {
  const 신고 = 신고찾기(아이디);
  if (!신고) {
    신고상세닫기();
    return;
  }
  보는신고 = 아이디;
  정지창닫기();
  const 신고자 = 학생표시(신고.신고자);
  const 대상 = 학생표시(신고.대상);
  document.getElementById("report-who").textContent = 신고자.닉네임 + " · " + 신고자.공개아이디;
  document.getElementById("report-target").textContent = 대상.닉네임 + " · " + 대상.공개아이디;
  document.getElementById("report-reason").textContent = 신고.사유 || "";
  document.getElementById("report-text").textContent = 신고.설명 ? 신고.설명 : "설명이 없어요";
  document.getElementById("report-time").textContent = 보일시각(신고.시간);
  document.getElementById("report-status").textContent = 신고.상태 || "";
  document.getElementById("report-note").value = 신고.메모 || "";
  const 저장안내 = document.getElementById("report-save-message");
  if (저장안내) {
    저장안내.hidden = true;
  }

  const 다른목록 = document.getElementById("report-others");
  다른목록.textContent = "";
  const 다른신고 = 신고캐시.filter(function (항목) {
    return 항목.대상 === 신고.대상 && String(항목.id) !== String(신고.id);
  });
  if (다른신고.length === 0) {
    const 없음 = document.createElement("li");
    없음.textContent = "다른 신고는 없어요";
    다른목록.appendChild(없음);
  } else {
    다른신고.forEach(function (항목) {
      const 줄 = document.createElement("li");
      const 사람 = 학생표시(항목.신고자);
      줄.textContent = 보일시각(항목.시간) + " · " + 사람.닉네임 + " · " + 사람.공개아이디 + " · " + (항목.사유 || "") + " · " + (항목.상태 || "");
      다른목록.appendChild(줄);
    });
  }

  document.getElementById("report-list-view").hidden = true;
  document.getElementById("report-detail-view").hidden = false;
}

function 신고상세닫기() {
  보는신고 = "";
  정지창닫기();
  document.getElementById("report-detail-view").hidden = true;
  if (!document.getElementById("report-ban-view").hidden) {
    return;
  }
  document.getElementById("report-list-view").hidden = false;
  신고표그리기();
}

function 상태저장(상태) {
  if (!보는신고) {
    return;
  }
  const 메모 = document.getElementById("report-note").value.trim();
  const 안내 = document.getElementById("report-save-message");
  const 버튼들 = [
    document.getElementById("report-status-open"),
    document.getElementById("report-status-done"),
    document.getElementById("report-status-no")
  ];
  버튼들.forEach(function (버튼) {
    if (버튼) {
      버튼.disabled = true;
    }
  });
  신고상태저장(보는신고, 상태, 메모).then(function () {
    const 신고 = 신고찾기(보는신고);
    if (신고) {
      신고.상태 = 상태;
      신고.메모 = 메모;
    }
    if (안내) {
      안내.textContent = "상태를 저장했어요";
      안내.hidden = false;
    }
    신고상세열기(보는신고);
    신고표그리기();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    if (안내) {
      안내.textContent = "저장하지 못했어요. 다시 시도해 주세요.";
      안내.hidden = false;
    }
  }).then(function () {
    버튼들.forEach(function (버튼) {
      if (버튼) {
        버튼.disabled = false;
      }
    });
  });
}

function 정지창열기() {
  const 신고 = 신고찾기(보는신고);
  if (!신고) {
    return;
  }
  정지기간 = "";
  document.querySelectorAll("[data-ban-days]").forEach(function (버튼) {
    버튼.setAttribute("aria-pressed", "false");
  });
  document.getElementById("ban-reason").value = 신고.사유 || "";
  document.getElementById("ban-error").hidden = true;
  const 대상 = 학생표시(신고.대상);
  document.getElementById("ban-dialog-title").textContent = 대상.닉네임 + "님의 이용을 정지할까요?";
  document.getElementById("ban-dialog").hidden = false;
}

function 정지창닫기() {
  const 창 = document.getElementById("ban-dialog");
  if (창) {
    창.hidden = true;
  }
  정지기간 = "";
}

function 정지확정() {
  const 신고 = 신고찾기(보는신고);
  const 오류 = document.getElementById("ban-error");
  const 사유 = document.getElementById("ban-reason").value.trim();
  if (!신고) {
    return;
  }
  if (!사유) {
    오류.hidden = false;
    오류.textContent = "정지 사유를 적어 주세요.";
    return;
  }
  if (!정지기간) {
    오류.hidden = false;
    오류.textContent = "기간을 선택해 주세요.";
    return;
  }
  오류.hidden = true;
  const 버튼 = document.getElementById("ban-dialog-yes");
  버튼.disabled = true;
  이용정지하기(신고.대상, 사유, 정지날짜(정지기간)).then(function () {
    정지창닫기();
    return 정지목록받기();
  }).then(function (목록) {
    정지캐시 = 목록 || [];
    정지표그리기();
  }).catch(function (오류값) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류값)) {
      return;
    }
    오류.hidden = false;
    오류.textContent = "저장하지 못했어요. 다시 시도해 주세요.";
  }).then(function () {
    버튼.disabled = false;
  });
}

function 정지표그리기() {
  const 몸 = document.getElementById("ban-rows");
  const 없음 = document.getElementById("ban-empty");
  if (!몸) {
    return;
  }
  몸.textContent = "";
  없음.hidden = 정지캐시.length !== 0;
  const 표 = 몸.closest(".admin-table-wrap");
  if (표) {
    표.hidden = 정지캐시.length === 0;
  }
  정지캐시.forEach(function (항목) {
    const 사람 = 학생표시(항목.대상);
    const 행 = document.createElement("tr");
    행.appendChild(칸(사람.닉네임));
    행.appendChild(칸(사람.공개아이디));
    행.appendChild(칸(항목.사유 || ""));
    행.appendChild(칸(항목.종료 ? 보일시각(항목.종료).slice(0, 10) : "기한 없음"));
    const 동작 = document.createElement("td");
    const 버튼 = document.createElement("button");
    버튼.type = "button";
    버튼.className = "ghost-button admin-hide ban-lift";
    버튼.dataset.publicId = 사람.공개아이디;
    버튼.textContent = "정지 해제";
    동작.appendChild(버튼);
    행.appendChild(동작);
    몸.appendChild(행);
  });
}

function 정지해제확정() {
  if (!해제대상) {
    return;
  }
  const 아이디 = 해제대상;
  const 버튼 = document.getElementById("ban-confirm-yes");
  버튼.disabled = true;
  정지해제하기(아이디).then(function () {
    해제대상 = "";
    document.getElementById("ban-confirm").hidden = true;
    정지캐시 = 정지캐시.filter(function (항목) {
      return 항목.대상 !== 아이디;
    });
    정지표그리기();
  }).catch(function (오류) {
    if (typeof 관리자아님오류 === "function" && 관리자아님오류(오류)) {
      return;
    }
    정지오류("저장하지 못했어요. 다시 시도해 주세요.");
  }).then(function () {
    버튼.disabled = false;
  });
}

function 학생표시(공개아이디) {
  const 사람 = typeof 공개아이디로찾기 === "function" ? 공개아이디로찾기(공개아이디) : null;
  if (!사람) {
    return { 닉네임: "학생", 공개아이디: 공개아이디 || "" };
  }
  const 원본 = typeof 프로필원본 === "function" ? 프로필원본(사람) : 사람;
  return {
    닉네임: 원본.닉네임 || 사람.닉네임 || "학생",
    공개아이디: 사람.공개아이디
  };
}
