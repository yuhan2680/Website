export function archiveUrl(options, patch = {}) {
  const {q, category, page} = {...options, ...patch};
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (page > 1) params.set('page', String(page));
  return '/blog' + (params.size ? '?' + params : '');
}
