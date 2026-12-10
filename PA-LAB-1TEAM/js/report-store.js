// 신고와 이용 정지는 Supabase에 둔다.
// 학생은 신고를 넣기만 한다. 신고 내용과 정지 사유는 관리자 화면에서만 읽는다.
// 학번, 이름, 생년월일은 보내지 않는다.

const 신고실패문구 = "신고를 보내지 못했어요. 다시 시도해 주세요.";
const 신고연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

const 신고사유목록 = [
  "연락 없이 활동에 빠져요",
  "불쾌한 말이나 행동을 했어요",
  "프로필이 거짓이에요",
  "홍보·스팸이에요",
  "기타"
];

// 초대·새 채팅에서 빼기 위해 받아 둔 정지 아이디. 사유는 없다.
let 정지아이디셋 = {};

function 신고클라이언트() {
  if (!window.sb) {
    throw new Error(신고연결문구);
  }
  return window.sb;
}

// 학생 신고. 넣은 줄을 다시 읽지 않는다.
async function 신고넣기(신고자, 대상, 사유, 설명) {
  const 이유 = String(사유 || "").trim().slice(0, 50);
  const 내용 = String(설명 || "").trim().slice(0, 500);
  if (!신고자 || !대상 || 신고자 === 대상 || 이유.length < 1) {
    throw new Error(신고실패문구);
  }
  const 결과 = await 신고클라이언트()
    .from("reports")
    .insert({
      reporter_id: 신고자,
      target_id: 대상,
      reason: 이유,
      detail: 내용
    });
  if (결과.error) {
    throw 결과.error;
  }
}

function 신고행(행) {
  return {
    id: 행.id,
    신고자: 행.reporter_id || 행.신고자 || "",
    대상: 행.target_id || 행.대상 || "",
    사유: 행.reason || 행.사유 || "",
    설명: 행.detail || 행.설명 || "",
    상태: 행.status || 행.상태 || "접수",
    메모: 행.note || 행.메모 || "",
    시간: 행.created_at || 행.시간 || ""
  };
}

async function 신고목록받기() {
  if (typeof 관리자함수 !== "function") {
    throw new Error(신고연결문구);
  }
  const 데이터 = await 관리자함수("admin_list_reports", {});
  const 목록 = Array.isArray(데이터) ? 데이터 : [];
  return 목록.map(신고행);
}

async function 신고상태저장(아이디, 상태, 메모) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(신고연결문구);
  }
  return 관리자함수("admin_update_report", {
    p_id: 아이디,
    p_status: 상태,
    p_note: 메모 || ""
  });
}

async function 정지확인(공개아이디) {
  const 결과 = await 신고클라이언트().rpc("check_suspension", { p_user_id: 공개아이디 });
  if (결과.error) {
    throw 결과.error;
  }
  let 값 = 결과.data;
  if (Array.isArray(값)) {
    값 = 값[0] || null;
  }
  if (!값 || typeof 값 !== "object") {
    return { suspended: false, until_date: null };
  }
  return {
    suspended: !!값.suspended,
    until_date: 값.until_date || null
  };
}

function 아이디만(값) {
  if (!값) {
    return "";
  }
  if (typeof 값 === "string") {
    return 값;
  }
  return 값.user_id || 값.p_user_id || 값.id || "";
}

async function 정지아이디받기() {
  const 결과 = await 신고클라이언트().rpc("get_suspended_ids");
  if (결과.error) {
    throw 결과.error;
  }
  const 셋 = {};
  (Array.isArray(결과.data) ? 결과.data : []).forEach(function (값) {
    const 아이디 = 아이디만(값);
    if (아이디) {
      셋[아이디] = true;
    }
  });
  정지아이디셋 = 셋;
  return Object.keys(셋);
}

function 정지중인가(공개아이디) {
  return !!(공개아이디 && 정지아이디셋[공개아이디]);
}

function 정지행(행) {
  return {
    대상: 행.user_id || 행.p_user_id || 행.target_id || "",
    사유: 행.reason || 행.사유 || "",
    종료: 행.until_date || 행.until || 행.p_until || ""
  };
}

async function 정지목록받기() {
  if (typeof 관리자함수 !== "function") {
    throw new Error(신고연결문구);
  }
  const 데이터 = await 관리자함수("admin_list_suspensions", {});
  const 목록 = Array.isArray(데이터) ? 데이터 : [];
  return 목록.map(정지행).filter(function (항목) {
    return 항목.대상;
  });
}

async function 이용정지하기(공개아이디, 사유, 까지) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(신고연결문구);
  }
  return 관리자함수("admin_suspend", {
    p_user_id: 공개아이디,
    p_reason: String(사유 || "").trim().slice(0, 200),
    p_until: 까지 || null
  });
}

async function 정지해제하기(공개아이디) {
  if (typeof 관리자함수 !== "function") {
    throw new Error(신고연결문구);
  }
  return 관리자함수("admin_unsuspend", { p_user_id: 공개아이디 });
}

function 정지날짜(기간) {
  if (기간 === "기한 없음") {
    return null;
  }
  const 날 = 기간 === "30일" ? 30 : 7;
  const 끝 = new Date();
  끝.setDate(끝.getDate() + 날);
  const 월 = String(끝.getMonth() + 1).padStart(2, "0");
  const 일 = String(끝.getDate()).padStart(2, "0");
  return 끝.getFullYear() + "-" + 월 + "-" + 일;
}

function 정지안내문(까지) {
  let 괄호 = "(기한 없음)";
  if (까지) {
    const 시각 = new Date(까지);
    if (!isNaN(시각.getTime())) {
      괄호 = "(" + 시각.getFullYear() + "년 " + (시각.getMonth() + 1) + "월 " + 시각.getDate() + "일까지)";
    }
  }
  return "이용이 정지된 계정이에요. " + 괄호 + " 문의는 학생회로 해 주세요.";
}

function 보일시각(값) {
  if (!값) {
    return "기한 없음";
  }
  const 시각 = new Date(값);
  if (isNaN(시각.getTime())) {
    return "";
  }
  const 월 = String(시각.getMonth() + 1).padStart(2, "0");
  const 일 = String(시각.getDate()).padStart(2, "0");
  const 시 = String(시각.getHours()).padStart(2, "0");
  const 분 = String(시각.getMinutes()).padStart(2, "0");
  return 시각.getFullYear() + "." + 월 + "." + 일 + " " + 시 + ":" + 분;
}

// 예전에는 이 브라우저의 localStorage("행정사_신고", "행정사_정지")에 저장했다.
// 이제 쓰지 않는다.
// function 신고목록() { return JSON.parse(localStorage.getItem("행정사_신고") || "[]"); }
// function 신고저장(목록) { localStorage.setItem("행정사_신고", ...); }
// function 정지목록() { return JSON.parse(localStorage.getItem("행정사_정지") || "[]"); }
// function 정지저장(목록) { localStorage.setItem("행정사_정지", ...); }
// function 신고추가() {}
// function 신고상태바꾸기() {}
// function 정지해제() {}
