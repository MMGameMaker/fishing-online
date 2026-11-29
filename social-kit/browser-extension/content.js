// Chạy trên trang nhóm Facebook. Chỉ hành động khi vào từ nút "Vào nhóm" của game: link dạng ...#fo=<caption đã mã hoá>.
// Tự bấm ô "Bạn viết gì đi…" rồi dán sẵn caption vào hộp thoại "Tạo bài viết". KHÔNG tự bấm Đăng.
// Facebook hay đổi giao diện nên các bộ chọn có thể phải sửa; chưa kiểm chứng với Facebook thật (2026-11-28).
(() => {
  'use strict';

  const match = /^#fo=(.*)$/.exec(location.hash);
  console.log('[Fishing Online] tiện ích đã chạy;', match ? 'có caption trong link' : 'không có #fo= trong link (hãy vào nhóm từ nút Vào nhóm của game)', location.href.slice(0, 120));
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

  // Ô "Bạn viết gì đi…" (tiếng Việt) hoặc "Write something…" (tiếng Anh), nằm ngoài hộp thoại.
  const findOpener = () =>
    [...document.querySelectorAll('[role="button"]')].find(
      (element) => /Bạn viết gì đi|Write something/i.test(element.textContent || '') && !element.closest('[role="dialog"]'),
    );
  // Ô nhập nội dung trong hộp thoại "Tạo bài viết".
  // Ô nhập của hộp thoại "Tạo bài viết". Phải loại ô bình luận dưới các bài đăng (cũng là contenteditable) kẻo dán nhầm.
  const isCommentBox = (element) =>
    Boolean(element.closest('[role="article"]')) ||
    /bình luận|comment|trả lời|reply/i.test(`${element.getAttribute('aria-label') || ''} ${element.getAttribute('aria-placeholder') || ''}`);
  const isVisible = (element) => element.getClientRects().length > 0;
  const findEditor = () => {
    const candidates = [...document.querySelectorAll('[contenteditable="true"]')].filter(
      (element) => isVisible(element) && !isCommentBox(element),
    );
    // Ưu tiên ô nằm trong hộp thoại; không có thì lấy ô cuối cùng trong trang (hộp thoại được thêm vào cuối).
    return candidates.find((element) => element.closest('[role="dialog"]')) ?? candidates[candidates.length - 1] ?? null;
  };

  async function run() {
    const opener = await wait(findOpener);
    if (!opener) return console.warn('[Fishing Online] Không thấy ô "Bạn viết gì đi…".');
    console.log('[Fishing Online] thấy ô tạo bài, đang bấm');
    opener.click();
    const editor = await wait(findEditor);
    if (!editor) {
      const describe = (element) => `${element.tagName.toLowerCase()}[role=${element.getAttribute('role')}][contenteditable=${element.getAttribute('contenteditable')}]`;
      console.warn(
        '[Fishing Online] Không thấy ô nhập trong hộp thoại Tạo bài viết. role=dialog:',
        document.querySelectorAll('[role="dialog"]').length,
        'contenteditable:',
        [...document.querySelectorAll('[contenteditable]')].map(describe),
      );
      return;
    }
    // Hộp thoại vừa mở, trình soạn của Facebook cần một nhịp mới nhận chữ.
    await new Promise((resolve) => setTimeout(resolve, 500));
    console.log('[Fishing Online] thấy ô nhập, đang dán caption');
    editor.focus();
    // Cách 1: insertText như người gõ.
    document.execCommand('insertText', false, text);
    await new Promise((resolve) => setTimeout(resolve, 300));
    if ((editor.textContent || '').trim()) return;
    // Cách 2: giả lập sự kiện dán (paste) mang caption.
    const data = new DataTransfer();
    data.setData('text/plain', text);
    editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    // Cách 3 (nếu vẫn trống): caption vẫn nằm trong bộ nhớ tạm của game, bấm vào ô và Ctrl+V.
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
