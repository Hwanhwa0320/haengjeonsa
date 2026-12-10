// 관리자 확인은 Supabase가 한다.
// 비밀번호는 이 탭의 sessionStorage에만 두고, 코드나 로그에는 적지 않는다.

const 관리자비번키 = "행정사_관리자비밀번호";
const 관리자안내키 = "행정사_관리자안내";
const 관리자풀림문구 = "관리자 확인이 풀렸어요. 다시 로그인해 주세요.";
const 관리자연결문구 = "정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

function 관리자클라이언트() {
  if (!window.sb) {
    throw new Error(관리자연결문구);
  }
  return window.sb;
}

function 관리자아님오류(오류) {
  const 글 = 오류 ? String(오류.message || 오류.details || 오류.code || 오류) : "";
  return 글.indexOf("NOT_ADMIN") !== -1;
}

// 비밀번호가 맞으면 이 탭에만 기억한다.
async function adminLogin(pass) {
  const 결과 = await 관리자클라이언트().rpc("is_admin", { p_pass: pass });
  if (결과.error) {
    if (관리자아님오류(결과.error)) {
      return false;
    }
    throw 결과.error;
  }
  if (결과.data !== true) {
    return false;
  }
  sessionStorage.setItem(관리자비번키, pass);
  return true;
}

function getAdminPass() {
  const 값 = sessionStorage.getItem(관리자비번키);
  return typeof 값 === "string" ? 값 : "";
}

function adminLogout() {
  sessionStorage.removeItem(관리자비번키);
}

// 관리자 함수가 비밀번호를 거절하면 로그인 화면으로 돌려보낸다.
function 관리자확인풀림() {
  adminLogout();
  try {
    sessionStorage.removeItem("행정사_로그인학생");
  } catch (오류) {
    // 로그인 기록을 못 지워도 비밀번호는 이미 지웠다.
  }
  sessionStorage.setItem(관리자안내키, 관리자풀림문구);
  window.location.replace("index.html");
}

async function 관리자함수(이름, 인자) {
  const 비번 = getAdminPass();
  if (!비번) {
    관리자확인풀림();
    throw new Error(관리자풀림문구);
  }
  const 본문 = Object.assign({ p_pass: 비번 }, 인자 || {});
  const 결과 = await 관리자클라이언트().rpc(이름, 본문);
  if (결과.error) {
    if (관리자아님오류(결과.error)) {
      관리자확인풀림();
    }
    throw 결과.error;
  }
  return 결과.data;
}
