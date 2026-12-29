// What Chrome's translator does to a page: every text ends up inside <font><font>, and so does whatever appears later.
// Here the words stay the same, so that the page can be compared with itself.
/* global document, Node, NodeFilter, MutationObserver, addEventListener, setTimeout -- it runs inside the page */
(() => {
  const outside = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "FONT", "OPTION", "TITLE"]);
  const wrap = (text) => {
    const parent = text.parentNode;
    if (!parent || !text.nodeValue.trim() || outside.has(parent.nodeName) || parent.closest("svg, [translate=no], .notranslate")) return;
    const [outer, inner] = [document.createElement("font"), document.createElement("font")];
    outer.style.verticalAlign = inner.style.verticalAlign = "inherit";
    inner.textContent = text.nodeValue;
    outer.append(inner);
    text.replaceWith(outer);
  };
  const wrapAll = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(wrap);
  };
  const start = () => {
    wrapAll(document.body);
    new MutationObserver((changes) => {
      for (const added of changes.flatMap((change) => [...change.addedNodes])) {
        if (added.nodeType === Node.TEXT_NODE) wrap(added);
        else if (added.nodeType === Node.ELEMENT_NODE && added.nodeName !== "FONT") wrapAll(added);
      }
    }).observe(document.body, { childList: true, subtree: true });
  };
  // It comes when the page is already there.
  addEventListener("load", () => setTimeout(start, 600));
})();
