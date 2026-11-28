// Keep the underlying exception, query values, and request credentials out of logs.
export function reportUnavailable(request, area, error) {
  const detail = [error?.message, error?.cause?.message].join(' ');
  let reason = 'unclassified';
  if (/quota|daily (?:read|write|limit)|rows (?:read|written) limit/i.test(detail)) reason = 'quota';
  else if (/overloaded|too many requests/i.test(detail)) reason = 'overload';
  else if (/network connection lost|replica disconnected|reset because|storage caused object to be reset|timed out/i.test(detail)) reason = 'connection';
  else if (/no such (?:table|column)/i.test(detail)) reason = 'schema';
  else if (/D1_ERROR|D1_EXEC_ERROR|SQLITE_/i.test(detail)) reason = 'database';
  const ray = request.headers.get('cf-ray') || '';
  console.error(JSON.stringify({
    event: 'service_unavailable', area, reason,
    ray: /^[a-f0-9]{16,32}(?:-[a-z]{3})?$/i.test(ray) ? ray : undefined
  }));
}
