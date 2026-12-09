// Supabase 클라이언트. 채팅 저장은 chat-store.js가 이 연결을 쓴다.
// publishable(anon) key는 공개해도 되는 키. secret key, service_role key, DB 비밀번호는 절대 넣지 말 것

const SUPABASE_URL = "https://bhzgnofrawnubhtlqfnz.supabase.co";
const SUPABASE_KEY = "sb_publishable_YivRiRSykNY0L0ACDDaj8w_bPF5c0h1";

// 전역 supabase는 라이브러리 이름이라, 클라이언트는 sb로 둔다.
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// rooms 표의 개수로 연결만 확인한다.
function Supabase연결확인() {
  window.sb
    .from("rooms")
    .select("*", { count: "exact", head: true })
    .then(function (결과) {
      if (결과.error) {
        console.warn("Supabase 연결 실패", 결과.error);
        return;
      }
      console.log("Supabase 연결 성공");
    })
    .catch(function (오류) {
      console.warn("Supabase 연결 실패", 오류);
    });
}

Supabase연결확인();
