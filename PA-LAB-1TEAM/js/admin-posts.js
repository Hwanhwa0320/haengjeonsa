(function () {
  "use strict";

  const 찾기 = (id) => document.getElementById(id);
  const 양식 = 찾기("post-form");
  const 제목 = 찾기("post-title");
  const 본문 = 찾기("post-body");
  const 사진 = 찾기("post-image");
  const 미리보기 = 찾기("post-preview");
  const 사진빼기 = 찾기("post-clear-image");
  const 공개 = 찾기("post-published");
  const 새게시물 = 찾기("post-new");
  const 저장 = 찾기("post-save");
  const 취소 = 찾기("post-cancel");
  const 목록 = 찾기("post-admin-list");
  const 더보기 = 찾기("post-admin-more");
  const 다시읽기 = 찾기("post-retry");
  const 목록상태 = 찾기("post-admin-message");
  const 양식상태 = 찾기("post-form-message");
  const 페이지크기 = 12;
  const 허용형식 = new Set(["image/jpeg", "image/png", "image/webp"]);
  let 게시물들 = [];
  let 수정ID = null;
  let 사진값 = null;
  let 기존사진있음 = false;
  let 사진수정 = false;
  let 사진요청 = 0;
  let 사진처리중 = false;
  let 저장중 = false;
  let 목록처리중 = false;
  let 목록완료 = false;
  let 추가가능 = false;

  function 안내(요소, 내용) {
    요소.textContent = 내용;
    요소.hidden = 내용.length === 0;
  }

  function 단추(이름, 동작) {
    const 요소 = document.createElement("button");
    요소.type = "button";
    요소.className = "ghost-button admin-small";
    요소.textContent = 이름;
    요소.addEventListener("click", 동작);
    return 요소;
  }

  function 목록표시() {
    const 항목들 = 게시물들.map((게시물) => {
      const 항목 = document.createElement("article");
      항목.className = "post-admin-item";
      const 정보 = document.createElement("div");
      const 이름 = document.createElement("h2");
      이름.textContent = 게시물.title;
      const 상태 = document.createElement("p");
      상태.textContent = 게시물.published_at
        ? "공개 · " + PostStore.formatTime(게시물.published_at)
        : "숨김";
      정보.append(이름, 상태);
      const 동작 = document.createElement("div");
      동작.className = "post-admin-actions";
      const 수정 = 단추("수정", () => 양식열기(게시물));
      const 공개여부 = Boolean(게시물.published_at);
      const 전환 = 단추(공개여부 ? "숨기기" : "공개하기", () => 공개전환(게시물, !공개여부));
      수정.disabled = 저장중;
      전환.disabled = 저장중;
      동작.append(수정, 전환);
      항목.append(정보, 동작);
      return 항목;
    });
    목록.replaceChildren(...항목들);
  }

  async function 목록읽기(이어읽기 = false) {
    if (목록처리중) return;
    목록처리중 = true;
    더보기.disabled = true;
    다시읽기.hidden = true;
    안내(목록상태, "게시물을 불러오는 중이에요.");
    try {
      const 응답 = await PostStore.listAdmin({
        limit: 페이지크기 + 1,
        offset: 이어읽기 ? 게시물들.length : 0
      });
      const 현재목록 = 이어읽기 ? 게시물들 : [];
      게시물들 = [...new Map(
        [...현재목록, ...응답.slice(0, 페이지크기)].map((게시물) => [게시물.id, 게시물])
      ).values()];
      목록완료 = true;
      추가가능 = 응답.length > 페이지크기;
      목록표시();
      안내(목록상태, 게시물들.length ? "" : "등록된 게시물이 없어요.");
    } catch (오류) {
      안내(목록상태, PostStore.isMissingSetup(오류)
        ? "Supabase에 소식 게시물 설치 SQL을 먼저 실행해 주세요."
        : "게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      다시읽기.hidden = false;
    } finally {
      목록처리중 = false;
      새게시물.disabled = 저장중 || !목록완료;
      더보기.disabled = 저장중;
      더보기.hidden = !추가가능;
    }
  }

  function 상태표시() {
    미리보기.hidden = !사진값;
    if (사진값) 미리보기.src = 사진값;
    else 미리보기.removeAttribute("src");
    사진빼기.hidden = !사진값;
    저장.disabled = 저장중 || 사진처리중;
    취소.disabled = 저장중;
    사진.disabled = 저장중;
    사진빼기.disabled = 저장중;
    제목.disabled = 저장중;
    본문.disabled = 저장중;
    공개.disabled = 저장중;
    새게시물.disabled = 저장중 || !목록완료;
    더보기.disabled = 저장중 || 목록처리중;
  }

  function 양식닫기() {
    사진요청 += 1;
    사진처리중 = false;
    양식.hidden = true;
  }

  async function 양식열기(게시물 = null) {
    if (저장중) return;
    수정ID = 게시물?.id ?? null;
    제목.value = 게시물?.title ?? "";
    본문.value = 게시물?.body ?? "";
    공개.checked = !게시물 || Boolean(게시물.published_at);
    사진.value = "";
    사진값 = null;
    기존사진있음 = Boolean(게시물?.image_version);
    사진수정 = false;
    const 요청 = ++사진요청;
    사진처리중 = 기존사진있음;
    찾기("post-form-title").textContent = 게시물 ? "게시물 수정" : "게시물 작성";
    안내(양식상태, 사진처리중 ? "첨부 사진을 불러오는 중이에요." : "");
    양식.hidden = false;
    상태표시();
    제목.focus();
    if (!사진처리중) return;
    try {
      const 값 = await PostStore.getAdminImage(수정ID);
      if (요청 === 사진요청) {
        사진값 = 값;
        안내(양식상태, "");
      }
    } catch {
      if (요청 === 사진요청) 안내(양식상태, "기존 사진을 불러오지 못했어요. 새 사진을 선택할 수 있어요.");
    } finally {
      if (요청 === 사진요청) {
        사진처리중 = false;
        상태표시();
      }
    }
  }

  async function 사진줄이기(파일) {
    if (!허용형식.has(파일.type) || 파일.size > 2 * 1024 * 1024) {
      throw new Error("2MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.");
    }
    const 주소 = URL.createObjectURL(파일);
    try {
      const 이미지 = new Image();
      이미지.src = 주소;
      await 이미지.decode();
      const 비율 = Math.min(1, 1200 / Math.max(이미지.naturalWidth, 이미지.naturalHeight));
      const 캔버스 = document.createElement("canvas");
      캔버스.width = Math.max(1, Math.round(이미지.naturalWidth * 비율));
      캔버스.height = Math.max(1, Math.round(이미지.naturalHeight * 비율));
      const 그리기 = 캔버스.getContext("2d", { alpha: false });
      그리기.fillStyle = "#fff";
      그리기.fillRect(0, 0, 캔버스.width, 캔버스.height);
      그리기.drawImage(이미지, 0, 0, 캔버스.width, 캔버스.height);
      const 값 = 캔버스.toDataURL("image/jpeg", 0.82);
      if (!값.startsWith("data:image/jpeg;base64,") || 값.length > 1000000) {
        throw new Error("저장할 수 있는 크기로 사진을 줄이지 못했어요.");
      }
      return 값;
    } finally {
      URL.revokeObjectURL(주소);
    }
  }

  사진.addEventListener("change", async () => {
    const 파일 = 사진.files[0];
    if (!파일) return;
    사진.value = "";
    const 요청 = ++사진요청;
    사진처리중 = true;
    안내(양식상태, "사진을 준비하는 중이에요.");
    상태표시();
    try {
      const 값 = await 사진줄이기(파일);
      if (요청 === 사진요청) {
        사진값 = 값;
        사진수정 = true;
        안내(양식상태, "");
      }
    } catch (오류) {
      if (요청 === 사진요청) 안내(양식상태, 오류.name === "Error" ? 오류.message : "사진을 열지 못했어요.");
    } finally {
      if (요청 === 사진요청) {
        사진처리중 = false;
        상태표시();
      }
    }
  });

  사진빼기.addEventListener("click", () => {
    사진요청 += 1;
    사진처리중 = false;
    사진값 = null;
    사진수정 = true;
    안내(양식상태, "");
    상태표시();
  });

  양식.addEventListener("submit", async (이벤트) => {
    이벤트.preventDefault();
    if (저장중 || 사진처리중) return;
    const 이름 = 제목.value.trim();
    const 내용 = 본문.value.trim();
    if (!이름 || !내용) {
      안내(양식상태, "제목과 본문을 입력해 주세요.");
      (이름 ? 본문 : 제목).focus();
      return;
    }
    if (공개.checked && !(사진수정 ? 사진값 : 기존사진있음)) {
      안내(양식상태, "학생 홈에 공개하려면 사진 1장을 첨부해 주세요.");
      사진.focus();
      return;
    }
    저장중 = true;
    안내(양식상태, "저장하는 중이에요.");
    상태표시();
    목록표시();
    try {
      await PostStore.save({
        id: 수정ID,
        title: 이름,
        body: 내용,
        image: 사진수정 ? 사진값 : null,
        imageChanged: 사진수정,
        published: 공개.checked
      });
      양식닫기();
      await 목록읽기();
      if (다시읽기.hidden) 안내(목록상태, "게시물을 저장했어요.");
      새게시물.disabled = false;
      새게시물.focus();
    } catch {
      안내(양식상태, "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      저장중 = false;
      상태표시();
      목록표시();
    }
  });

  async function 공개전환(게시물, 공개할지) {
    if (저장중) return;
    if (공개할지 && !게시물.image_version) {
      양식열기(게시물);
      공개.checked = true;
      안내(양식상태, "학생 홈에 공개하려면 사진 1장을 첨부해 주세요.");
      사진.focus();
      return;
    }
    저장중 = true;
    상태표시();
    목록표시();
    try {
      await PostStore.publish(게시물.id, 공개할지);
      if (수정ID === 게시물.id) 공개.checked = 공개할지;
      await 목록읽기();
      if (다시읽기.hidden) 안내(목록상태, 공개할지 ? "게시물을 공개했어요." : "게시물을 숨겼어요.");
    } catch {
      안내(목록상태, "공개 상태를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      저장중 = false;
      상태표시();
      목록표시();
    }
  }

  새게시물.addEventListener("click", () => 양식열기());
  취소.addEventListener("click", () => {
    양식닫기();
    새게시물.focus();
  });
  더보기.addEventListener("click", () => 목록읽기(true));
  다시읽기.addEventListener("click", () => 목록읽기());
  window.게시글관리열기 = () => 목록읽기();
})();
