(function () {
  "use strict";

  const 날짜형식 = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Seoul"
  });

  async function 공개함수(이름, 인자) {
    if (!window.sb) throw new Error("Supabase 연결을 초기화하지 못했습니다.");
    const { data, error } = await window.sb.rpc(이름, 인자);
    if (error) throw error;
    return data;
  }

  window.PostStore = {
    listPublished({ limit, offset }) {
      return 공개함수("home_posts_list", { p_limit: limit, p_offset: offset });
    },
    getPublishedImage(id, version) {
      return 공개함수("home_post_image", { p_id: id, p_version: version });
    },
    listAdmin({ limit, offset }) {
      return 관리자함수("admin_home_posts_list", { p_limit: limit, p_offset: offset });
    },
    getAdminImage(id) {
      return 관리자함수("admin_home_post_image", { p_id: id });
    },
    save(post) {
      return 관리자함수("admin_home_post_save", {
        p_id: post.id,
        p_title: post.title,
        p_body: post.body,
        p_image: post.image,
        p_image_changed: post.imageChanged,
        p_published: post.published
      });
    },
    publish(id, published) {
      return 관리자함수("admin_home_post_publish", { p_id: id, p_published: published });
    },
    formatTime(value) {
      return 날짜형식.format(new Date(value));
    },
    isMissingSetup(error) {
      return ["PGRST202", "42P01", "42883"].includes(error?.code);
    }
  };
})();
