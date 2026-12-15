-- 외부 테스트용으로 시연 활동을 비운다.
-- 이미 public 표가 있는 프로젝트의 SQL 편집기에 이 파일 전체를 붙여 넣고 한 번 실행한다.
-- 계정, 공모전, 학생회 소식, 프로필 닉네임은 지우지 않는다.
-- 팀, 매칭, 채팅, 장바구니, 신고, 이용 정지, 상호평가만 지운다.
-- 상호평가가 없으면 협업 온도는 36.5도로 돌아간다.
-- 실패하면 아무것도 바뀌지 않는다.
begin;

delete from public.messages;
delete from public.room_members;
delete from public.rooms;
delete from public.match_requests;
delete from public.team_members;
delete from public.teams;
delete from public.cart_items;
delete from public.peer_reviews;
delete from public.reports;
delete from public.suspensions;

commit;
