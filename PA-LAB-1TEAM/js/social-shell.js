(function () {
  const app = document.getElementById("home");
  if (!app) {
    return;
  }

  const aliases = new Map([
    ["chats", "messages"],
    ["mine", "home"],
    ["likes", "profile"]
  ]);
  const panels = Array.from(app.querySelectorAll("[data-panel]"));
  const links = Array.from(app.querySelectorAll("[data-view]"));
  const views = new Set(links.map(function (link) {
    return link.dataset.view;
  }));
  const desktop = window.matchMedia("(min-width: 701px)");
  const historyPositions = new Map();
  let currentView;
  let currentEntry;
  let nextEntry = Date.now();
  let pendingTop = 0;
  let observer;
  let scrollSaveFrame = 0;

  history.scrollRestoration = "manual";

  function resolveView(value) {
    const view = String(value || "").replace(/^#/, "").toLowerCase();
    // 주소에 화면이 없으면 검색을 먼저 연다. 소식은 #home 이다.
    return aliases.get(view) || (views.has(view) ? view : "search");
  }

  function renderView(view) {
    if (currentView === view) {
      return;
    }
    currentView = view;
    app.dataset.socialView = view;

    panels.forEach(function (panel) {
      panel.hidden = panel.dataset.panel !== view;
    });
    links.forEach(function (link) {
      if (link.dataset.view === view) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    window.dispatchEvent(new CustomEvent("social:viewchange", { detail: { view } }));
  }

  function getScrollContainer() {
    if (desktop.matches && (currentView === "home" || currentView === "search")) {
      return panels.find(function (panel) {
        return panel.dataset.panel === currentView;
      }) || window;
    }
    return window;
  }

  function scrollTo(top) {
    getScrollContainer().scrollTo(0, top);
  }

  function getScrollTop() {
    const container = getScrollContainer();
    return container === window ? window.scrollY : container.scrollTop;
  }

  function cancelScrollRestore() {
    pendingTop = 0;
    if (observer) {
      observer.disconnect();
      observer = undefined;
    }
  }

  function applyScrollRestore() {
    scrollTo(pendingTop);
    if (getScrollTop() >= pendingTop - 1) {
      cancelScrollRestore();
    }
  }

  function restoreScroll(top) {
    cancelScrollRestore();
    pendingTop = top;
    applyScrollRestore();
    if (pendingTop > 0) {
      // 로그인 확인과 게시글 로딩 뒤에 스크롤 가능한 높이가 달라질 수 있다.
      observer = new MutationObserver(applyScrollRestore);
      observer.observe(app, {
        attributes: true,
        attributeFilter: ["hidden"],
        childList: true,
        subtree: true
      });
    }
  }

  function rememberScroll() {
    if (currentEntry !== undefined) {
      historyPositions.set(currentEntry, pendingTop || getScrollTop());
    }
  }

  function saveScroll() {
    rememberScroll();
    history.replaceState({
      ...history.state,
      socialTop: historyPositions.get(currentEntry)
    }, "");
  }

  function queueScrollSave() {
    if (scrollSaveFrame) return;
    scrollSaveFrame = requestAnimationFrame(function () {
      scrollSaveFrame = 0;
      saveScroll();
    });
  }

  function goToView(value) {
    const view = resolveView(value);
    if (window.location.hash !== "#" + view) {
      saveScroll();
      currentEntry = nextEntry++;
      history.pushState({ socialEntry: currentEntry, socialTop: 0 }, "", "#" + view);
      renderView(view);
      restoreScroll(0);
    }
  }

  function restoreView() {
    const state = history.state;
    const view = resolveView(window.location.hash);
    if (state && state.socialEntry === currentEntry && view === currentView) {
      return;
    }
    rememberScroll();
    currentEntry = state && state.socialEntry;
    if (!Number.isFinite(currentEntry)) {
      currentEntry = nextEntry++;
      history.replaceState({ ...state, socialEntry: currentEntry }, "");
    }
    const top = historyPositions.get(currentEntry) ?? (state && state.socialTop) ?? 0;
    renderView(view);
    restoreScroll(top);
  }

  app.addEventListener("click", function (event) {
    const link = event.target.closest(".social-nav-item[data-view], .social-brand, .social-text-link");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    goToView(link.hash);
    const heading = currentView === "profile"
      ? document.getElementById("profile-view-title")
      : app.querySelector("[data-panel]:not([hidden]) h1");
    if (heading) {
      heading.focus({ preventScroll: true });
    }
  });

  window.socialNavigate = goToView;
  window.socialCurrentView = function () {
    return currentView;
  };
  window.socialGetScrollContainer = getScrollContainer;
  window.socialScrollToTop = function () {
    restoreScroll(0);
  };
  app.addEventListener("load", function () {
    if (pendingTop > 0) {
      applyScrollRestore();
    }
  }, true);
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (type) {
    window.addEventListener(type, cancelScrollRestore, { passive: true });
  });
  window.addEventListener("pagehide", saveScroll);
  // Reload can snapshot history before pagehide changes it. Keep the active
  // entry current while scrolling, including the independent center panels.
  app.addEventListener("scroll", queueScrollSave, { capture: true, passive: true });
  window.addEventListener("scroll", queueScrollSave, { passive: true });
  window.addEventListener("popstate", restoreView);
  window.addEventListener("hashchange", restoreView);
  restoreView();
}());
