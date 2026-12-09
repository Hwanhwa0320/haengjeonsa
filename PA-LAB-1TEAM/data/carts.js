// 시연용으로 미리 담아 둔 장바구니.
// 키는 공개아이디다. 학번은 적지 않는다.
// 학생이 직접 담거나 빼면 그 기록은 localStorage가 우선이고, 이 목록은 아직 기록이 없을 때 쓴다.
// 접수 중·접수 예정 공고를 중심으로, 공고마다 4~8명이 담기게 나눴다.

const 가짜장바구니 = {
  u01: ["contest1", "contest4", "contest6"],
  u02: ["contest1", "contest3"],
  u03: ["contest2", "contest5"],
  u04: ["contest2", "contest4"],
  u05: ["contest1", "contest4"],
  u06: ["contest1", "contest3"],
  u07: ["contest2", "contest5"],
  u08: ["contest2", "contest3", "contest6"],
  u09: ["contest1", "contest4", "contest5"],
  u10: ["contest1", "contest3"],
  u11: ["contest2", "contest4", "contest6"],
  u12: ["contest2", "contest4"],
  u13: ["contest3", "contest5"],
  u14: ["contest2", "contest4"],
  u15: ["contest3", "contest4", "contest6"]
};
