// 로그인한 학생의 저장 프로필을 카드로 보여 준다.

document.addEventListener("DOMContentLoaded", function () {
  const 학생 = 로그인한학생가져오기();
  if (!학생) {
    window.location.replace("index.html");
    return;
  }

  const 저장 = 내프로필(학생.학번);
  const 화면 = document.getElementById("profile-page");
  const 영역 = document.getElementById("profile-view");

  if (!저장) {
    영역.appendChild(빈화면());
    화면.hidden = false;
    return;
  }

  const 명단 = typeof 학생명단 === "undefined" ? [] : 학생명단;
  const 명단학생 = 명단.find(function (사람) {
    return 사람.학번 === 학생.학번;
  });

  document.getElementById("profile-toolbar").hidden = false;
  영역.appendChild(프로필카드만들기({
    닉네임: 저장.닉네임 || 학생.닉네임,
    소개: 저장.소개,
    참여상태: 저장.참여상태,
    학과: "행정학과",
    학년: 명단학생 ? 명단학생.학년 : 학생.학년,
    강점: 저장.강점,
    성격: 저장.성격,
    요일: 저장.요일,
    시간: 저장.시간,
    활동방식: 저장.활동방식,
    연락수단: 저장.연락수단,
    연락스타일: 저장.연락스타일,
    AI: 저장.AI,
    관심분야: 저장.관심분야,
    활동목적: 저장.활동목적
  }));
  화면.hidden = false;
});

function 빈화면() {
  const 상자 = document.createElement("section");
  상자.className = "profile-card profile-empty";
  const 안내 = document.createElement("p");
  안내.textContent = "아직 내 정보를 작성하지 않았어요";
  const 버튼 = document.createElement("a");
  버튼.className = "primary-button profile-link";
  버튼.href = "profile-edit.html";
  버튼.textContent = "작성하러 가기";
  상자.append(안내, 버튼);
  return 상자;
}
