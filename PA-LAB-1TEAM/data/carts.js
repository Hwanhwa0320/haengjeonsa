// 시연용으로 미리 담아 둔 장바구니.
// 키는 공개아이디다. 학번은 적지 않는다.
// 관리자 화면의 "시연용 기본 장바구니 올리기"가 이 목록을 Supabase에 올린다.
// 이미 담겨 있는 줄은 덮어쓰지 않는다.
//
// 시연용 공모전은 contest2. 이 공모전을 담은 학생은 16명.
// - 같은 조건 12명: u18~u29 (참여 가능, 평일 저녁, 카카오톡)
// - 조건이 다른 4명: u04, u08, u11, u14
// 주인공 u16, u17은 contest2를 담지 않는다.
// 활동 기록이 없는 u33~u36은 빈 장바구니.

const 가짜장바구니 = {
  u01: ["contest1", "contest4", "contest6"],
  u02: ["contest1", "contest3"],
  u03: ["contest1", "contest5"],
  u04: ["contest2", "contest4"],
  u05: ["contest1", "contest4"],
  u06: ["contest1", "contest3"],
  u07: ["contest1", "contest5", "contest6"],
  u08: ["contest2", "contest3", "contest6"],
  u09: ["contest1", "contest4", "contest5"],
  u10: ["contest1", "contest3"],
  u11: ["contest2", "contest4", "contest6"],
  u12: ["contest4", "contest5", "contest6"],
  u13: ["contest3", "contest5"],
  u14: ["contest2", "contest4"],
  u15: ["contest3", "contest4", "contest6"],
  u16: ["contest1", "contest5"],
  u17: ["contest3"],
  u18: ["contest2"],
  u19: ["contest2"],
  u20: ["contest2"],
  u21: ["contest2"],
  u22: ["contest2"],
  u23: ["contest2"],
  u24: ["contest2"],
  u25: ["contest2"],
  u26: ["contest2"],
  u27: ["contest2"],
  u28: ["contest2"],
  u29: ["contest2"],
  u30: ["contest1", "contest6"],
  u31: ["contest3", "contest5"],
  u32: ["contest4", "contest6"],
  u33: [],
  u34: [],
  u35: [],
  u36: []
};
