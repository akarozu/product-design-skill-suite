(function () {
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    (children || []).forEach((child) => node.append(child));
    return node;
  }

  function field(label, type, value) {
    const input = type === "select"
      ? el("select", { class: "select" }, [
          el("option", { text: value || "全部" })
        ])
      : el("input", { class: "input", value: value || "", type: type || "text" });
    return el("div", { class: "field" }, [el("label", { text: label }), input]);
  }

  function table(columns, rows) {
    const thead = el("thead", {}, [
      el("tr", {}, columns.map((col) => el("th", { text: col })))
    ]);
    const tbody = el("tbody", {}, rows.map((row) =>
      el("tr", {}, columns.map((col) => {
        const value = row[col] == null ? "--" : row[col];
        const text = String(value);
        const cell = el("td", {});
        if (["状态", "对账状态", "发送状态", "达标进度", "入网状态"].includes(col)) {
          cell.append(el("span", { class: "status " + statusClass(text), text }));
        } else {
          cell.textContent = text;
        }
        return cell;
      }))
    ));
    return el("table", { class: "table" }, [thead, tbody]);
  }

  function statusClass(text) {
    if (/成功|有效|已发送|已关账|已完成|正常|补贴/.test(text)) return "success";
    if (/失败|拒绝|异常|未通过/.test(text)) return "danger";
    if (/待|未|进行中|未关账|暂停/.test(text)) return "warning";
    return "";
  }

  function modal() {
    const backdrop = el("div", { class: "modal-backdrop", id: "prototype-modal" }, [
      el("div", { class: "modal" }, [
        el("header", {}, [
          el("h3", { id: "prototype-modal-title", text: "操作" }),
          el("button", { class: "button", onclick: closeModal, text: "关闭" })
        ]),
        el("div", { class: "modal-content", id: "prototype-modal-content" })
      ])
    ]);
    document.body.append(backdrop);
  }

  function openModal(title, content) {
    document.getElementById("prototype-modal-title").textContent = title;
    const body = document.getElementById("prototype-modal-content");
    body.innerHTML = "";
    body.append(content);
    document.getElementById("prototype-modal").classList.add("open");
  }

  function closeModal() {
    document.getElementById("prototype-modal").classList.remove("open");
  }

  function actionModal(action, page) {
    const content = el("div", {}, [
      el("p", { text: action.result || "展示该操作的评审态交互。" }),
      el("div", { class: "filter-grid" }, [
        field("操作 ID", "text", action.id || action.name),
        field("触发位置", "text", action.place || "页面操作区"),
        field("关联页面", "text", action.target || page.id)
      ]),
      el("ul", { class: "rule-list" }, (action.notes || page.rules || []).map((r) => el("li", { text: r })))
    ]);
    openModal(action.name, content);
  }

  function renderPage(page, root, options) {
    root.innerHTML = "";
    const meta = el("div", { class: "meta-bar" }, [
      el("span", { class: "meta-pill", text: "页面 ID：" + page.id }),
      el("span", { class: "meta-pill", text: "路由：" + page.route }),
      el("span", { class: "meta-pill", text: "状态：基线" }),
      el("span", { class: "meta-pill", text: "来源：" + (page.source || options.source) })
    ]);
    const head = el("header", { class: "page-head" }, [
      el("div", {}, [
        el("h2", { class: "page-title", text: page.name }),
        el("p", { text: page.purpose || page.object || "" })
      ]),
      el("div", { class: "page-actions" }, (page.actions || []).slice(0, 5).map((action) =>
        el("button", { class: "button " + (action.primary ? "primary" : ""), text: action.name, onclick: () => actionModal(action, page) })
      ))
    ]);
    const body = el("main", { class: "page-body" });

    if (page.metrics) {
      body.append(el("section", { class: "metric-grid" }, page.metrics.map((m) =>
        el("div", { class: "panel metric-card" }, [el("span", { text: m.label }), el("strong", { text: m.value })])
      )));
    }

    if (page.filters) {
      body.append(el("section", { class: "panel" }, [
        el("div", { class: "filter-grid" }, page.filters.map((f) => field(f.label, f.type, f.value)))
      ]));
    }

    if (page.tabs) {
      const tabPanel = el("section", { class: "panel" });
      const tableHost = el("div", { class: "panel-body" });
      const buttons = page.tabs.map((tab, index) => el("button", {
        class: "tab-button" + (index === 0 ? " active" : ""),
        text: tab.name,
        onclick: (event) => {
          buttons.forEach((btn) => btn.classList.remove("active"));
          event.currentTarget.classList.add("active");
          tableHost.innerHTML = "";
          tableHost.append(table(tab.columns, tab.rows));
        }
      }));
      tabPanel.append(el("div", { class: "tab-row" }, buttons), tableHost);
      tableHost.append(table(page.tabs[0].columns, page.tabs[0].rows));
      body.append(tabPanel);
    } else if (page.table) {
      body.append(el("section", { class: "panel" }, [table(page.table.columns, page.table.rows)]));
    }

    if (page.sections) {
      page.sections.forEach((section) => {
        body.append(el("section", { class: "panel" }, [
          el("div", { class: "panel-body" }, [
            el("h3", { class: "section-title", text: section.title }),
            section.table ? table(section.table.columns, section.table.rows) : el("ul", { class: "rule-list" }, section.items.map((item) => el("li", { text: item })))
          ])
        ]));
      });
    }

    if (page.rules) {
      body.append(el("section", { class: "panel" }, [
        el("div", { class: "panel-body" }, [
          el("h3", { class: "section-title", text: "关键规则与状态" }),
          el("ul", { class: "rule-list" }, page.rules.map((rule) => el("li", { text: rule })))
        ])
      ]));
    }

    root.append(meta, head, body);
  }

  function groupPages(pages) {
    return pages.reduce((acc, page) => {
      const group = page.group || "其他";
      acc[group] = acc[group] || [];
      acc[group].push(page);
      return acc;
    }, {});
  }

  function createAdminApp(config) {
    modal();
    const app = document.getElementById("app");
    const layout = el("div", { class: "admin-layout" });
    const sidebar = el("aside", { class: "admin-sidebar" }, [
      el("div", { class: "admin-brand" }, [
        el("h1", { text: config.title }),
        el("p", { text: "全量 HTML 基线原型" })
      ])
    ]);
    const main = el("div", { class: "admin-main", id: "page-root" });
    const groups = groupPages(config.pages);
    const buttons = [];
    Object.entries(groups).forEach(([group, pages]) => {
      const groupNode = el("div", { class: "nav-group" }, [el("div", { class: "nav-group-title", text: group })]);
      pages.forEach((page, index) => {
        const btn = el("button", {
          class: "nav-link" + (buttons.length === 0 ? " active" : ""),
          text: page.name,
          onclick: () => {
            buttons.forEach((item) => item.classList.remove("active"));
            btn.classList.add("active");
            renderPage(page, main, config);
          }
        });
        buttons.push(btn);
        groupNode.append(btn);
      });
      sidebar.append(groupNode);
    });
    layout.append(sidebar, main);
    app.append(layout);
    renderPage(config.pages[0], main, config);
  }

  function renderMobilePage(page, body, config) {
    body.innerHTML = "";
    body.append(el("div", { class: "meta-bar" }, [
      el("span", { class: "meta-pill", text: page.id }),
      el("span", { class: "meta-pill", text: page.route })
    ]));
    body.append(el("div", { class: "mobile-card" }, [
      el("h2", { class: "page-title", text: page.name }),
      el("p", { text: page.purpose || "" })
    ]));
    if (page.quick) {
      body.append(el("div", { class: "mobile-card quick-grid" }, page.quick.map((action) =>
        el("button", { class: "button", text: action.name, onclick: () => actionModal(action, page) })
      )));
    }
    if (page.metrics) {
      body.append(el("div", { class: "mobile-card kv-grid" }, page.metrics.map((m) =>
        el("div", { class: "kv" }, [el("span", { text: m.label }), el("strong", { text: m.value })])
      )));
    }
    if (page.filters) {
      body.append(el("div", { class: "mobile-card" }, page.filters.map((f) => field(f.label, f.type, f.value))));
    }
    if (page.cards) {
      body.append(el("div", { class: "mobile-list" }, page.cards.map((card) =>
        el("div", { class: "mobile-card" }, [
          el("strong", { text: card.title }),
          el("p", { text: card.desc }),
          el("div", { class: "toolbar" }, (card.actions || []).map((action) =>
            el("button", { class: "button", text: action.name, onclick: () => actionModal(action, page) })
          ))
        ])
      )));
    }
    if (page.table) body.append(el("div", { class: "mobile-card" }, [table(page.table.columns, page.table.rows)]));
    if (page.rules) {
      body.append(el("div", { class: "mobile-card" }, [
        el("h3", { class: "section-title", text: "关键规则与状态" }),
        el("ul", { class: "rule-list" }, page.rules.map((rule) => el("li", { text: rule })))
      ]));
    }
  }

  function createMobileApp(config) {
    modal();
    const app = document.getElementById("app");
    let currentPage = config.pages[0];
    let body;
    let tabButtons = [];
    function showPage(page) {
      currentPage = page;
      tabButtons.forEach((item) => {
        item.classList.toggle("active", item.dataset.pageId === page.id);
      });
      renderMobilePage(page, body, config);
    }
    const pageSelect = el("select", {
      class: "select",
      onchange: (event) => {
        const page = config.pages.find((item) => item.id === event.target.value);
        if (page) showPage(page);
      }
    }, config.pages.map((page) => el("option", { value: page.id, text: page.name })));
    const shell = el("div", { class: "mobile-wrap" }, [
      el("div", { class: "phone-shell" }, [
        el("header", { class: "mobile-top" }, [
          el("h1", { text: config.title }),
          el("p", { text: "移动端全量 HTML 基线原型" }),
          pageSelect
        ]),
        el("main", { class: "mobile-body", id: "mobile-page-root" }),
        el("nav", { class: "mobile-tabs", id: "mobile-tabs" })
      ])
    ]);
    app.append(shell);
    body = document.getElementById("mobile-page-root");
    const tabs = document.getElementById("mobile-tabs");
    const tabPages = config.pages.filter((page) => page.tab);
    tabPages.forEach((page, index) => {
      const btn = el("button", {
        class: index === 0 ? "active" : "",
        text: page.tab,
        onclick: () => {
          pageSelect.value = page.id;
          showPage(page);
        }
      });
      btn.dataset.pageId = page.id;
      tabButtons.push(btn);
      tabs.append(btn);
    });
    renderMobilePage(currentPage, body, config);
  }

  window.PrototypeRuntime = { createAdminApp, createMobileApp, openModal };
})();
