const list = document.getElementById('managedComments');
const notice = document.getElementById('commentNotice');
const empty = document.getElementById('noComments');
let csrf;

async function request(path, options) {
  const response = await fetch('/admin/api/' + path, {
    ...options, credentials: 'same-origin', signal: AbortSignal.timeout(15000)
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('登录已过期，请刷新页面重新登录。');
  }
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.msg || '操作失败，请重试。');
  return result;
}

async function changeComment(event) {
  const button = event.currentTarget;
  if (button.disabled || event.detail > 1) return;
  const row = button.closest('article');
  const method = list.dataset.method;
  const label = button.textContent;
  button.disabled = true;
  button.textContent = '处理中…';
  try {
    csrf ||= (await request('session')).csrf;
    await request('comments/' + button.dataset.id, {method, headers: {'X-CSRF-Token': csrf}});
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    empty.hidden = Boolean(list.childElementCount);
    notice.dataset.error = 'false';
    notice.textContent = method === 'DELETE' ? '留言已移入回收站。' : '留言已恢复。';
    if (event.detail === 0) next?.querySelector('button').focus();
  } catch (error) {
    csrf = undefined;
    button.disabled = false;
    button.textContent = label;
    notice.dataset.error = 'true';
    notice.textContent = error.name === 'TimeoutError' || error instanceof TypeError
      ? '连接中断，请刷新页面核对留言状态。' : error.message;
  }
}

if (list) {
  const formatter = new Intl.DateTimeFormat('zh-CN', {dateStyle: 'medium', timeStyle: 'short'});
  for (const time of list.querySelectorAll('time[datetime]')) {
    time.textContent = formatter.format(new Date(time.dateTime));
  }
  for (const button of list.querySelectorAll('button[data-id]')) {
    button.addEventListener('click', changeComment);
    button.disabled = false;
  }
}
