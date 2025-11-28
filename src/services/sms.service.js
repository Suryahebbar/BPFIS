import { config } from '../config/config.js';

export async function sendSms({ to, message }) {
  if (!config.sms.enabled) return { skipped: true };
  const url = 'https://www.fast2sms.com/dev/bulkV2';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: config.sms.apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ route: 'v3', sender_id: 'TXTIND', message, language: 'english', numbers: Array.isArray(to) ? to.join(',') : to })
  });
  const data = await res.json();
  return data;
}
