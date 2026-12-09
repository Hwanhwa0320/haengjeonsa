// 관리자가 추가한 공모전만 이 브라우저에 저장한다.
// data/contests.js의 기본 공모전은 여기서 지우거나 고치지 않는다.

const 공모전저장키 = "행정사_공모전";

function 추가공모전가져오기() {
  try {
    const 값 = JSON.parse(localStorage.getItem(공모전저장키) || "[]");
    if (!Array.isArray(값)) {
      return [];
    }
    return 값.filter(function (공모전) {
      return 공모전 && typeof 공모전.id === "string" && typeof 공모전.이름 === "string";
    });
  } catch (오류) {
    return [];
  }
}

function 추가공모전저장하기(목록) {
  localStorage.setItem(공모전저장키, JSON.stringify(목록));
}

// 학생 화면은 기본 공모전 뒤에 관리자가 추가한 공모전을 이어 붙인다.
function 보이는공모전목록() {
  const 기본 = typeof 공모전목록 === "undefined" ? [] : 공모전목록;
  return 기본.concat(추가공모전가져오기());
}
