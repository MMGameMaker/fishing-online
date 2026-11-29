// ==UserScript==
// @name         Fishing Online - tự mở ô Tạo bài viết trong nhóm
// @namespace    fishing-online
// @version      0.1
// @description  Nút "Vào nhóm" của game mở nhóm Facebook kèm caption sau dấu #. Script này tự bấm ô "Bạn viết gì đi…" rồi dán sẵn caption; bạn xem lại và tự bấm Đăng.
// @match        https://www.facebook.com/groups/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

// Chạy trên máy của Zen qua Tampermonkey (không phải tính năng cho người chơi: web ngoài không điều khiển được trang Facebook).
// Không tự bấm Đăng. Facebook hay đổi giao diện nên các bộ chọn dưới đây có thể phải sửa; chưa kiểm chứng với Facebook thật (2026-11-28).
(() => {
  'use strict';

  // Chỉ hành động khi vào từ nút của game: link có dạng ...#fo=<caption đã mã hoá>.
  const match = /^#fo=(.*)$/.exec(location.hash);
  if (!match) return;
  let text;
  try {
    text = decodeURIComponent(match[1]);
  } catch {
    return;
  }
  if (!text.trim()) return;
  // Bỏ phần # để tải lại trang không dán thêm lần nữa.
  history.replaceState(null, '', location.pathname + location.search);

  const wait = (find, timeoutMs = 20000) =>
    new Promise((resolve) => {
      const startedAt = Date.now();
      const tick = () => {
        const found = find();
        if (found) return resolve(found);
        if (Date.now() - startedAt > timeoutMs) return resolve(null);
        setTimeout(tick, 300);
      };
      tick();
    });

  // Ô "Bạn viết gì đi…" (giao diện tiếng Việt) hoặc "Write something…" (tiếng Anh), nằm ngoài hộp thoại.
  const findOpener = () =>
    [...document.querySelectorAll('[role="button"]')].find(
      (element) => /Bạn viết gì đi|Write something/i.test(element.textContent || '') && !element.closest('[role="dialog"]'),
    );
  // Ô nhập nội dung trong hộp thoại "Tạo bài viết".
  const findEditor = () => document.querySelector('[role="dialog"] [contenteditable="true"][role="textbox"]');

  async function run() {
    const opener = await wait(findOpener);
    if (!opener) return console.warn('[Fishing Online] Không thấy ô "Bạn viết gì đi…".');
    opener.click();
    const editor = await wait(findEditor);
    if (!editor) return console.warn('[Fishing Online] Không thấy ô nhập trong hộp thoại Tạo bài viết.');
    editor.focus();
    // insertText để trình soạn của Facebook nhận như người gõ; thất bại thì chữ vẫn nằm trong bộ nhớ tạm của game (Ctrl+V).
    document.execCommand('insertText', false, text);
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
