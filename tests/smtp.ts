import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';

/** A tiny stand-in for Gmail's mail server. */
export async function smtp() {
  const box = { mails: [] as string[], refuse: '' as '' | 'login' | 'busy' | 'full' | 'hangup', port: 0, close: () => server.close() };
  const server = createServer(s => {
    let data = false, text = '';
    s.on('error', () => {}); s.write('220 stand-in\r\n');
    s.on('data', chunk => {
      text += chunk;
      if (data) {
        if (!text.includes('\r\n.\r\n')) return;
        if (box.refuse === 'hangup') return void s.destroy();
        box.mails.push(text.replace(/=\r\n/g, '').replace(/=3D/g, '=')); data = false; text = ''; s.write('250 ok\r\n'); return;
      }
      for (let i; !data && (i = text.indexOf('\r\n')) >= 0;) {
        const line = text.slice(0, i).toUpperCase(); text = text.slice(i + 2);
        if (line.startsWith('EHLO')) s.write('250-hi\r\n250 AUTH PLAIN\r\n');
        else if (line.startsWith('AUTH')) s.write(box.refuse === 'login' ? '535 bad login\r\n' : '235 ok\r\n');
        else if (line.startsWith('RCPT') && box.refuse === 'busy') s.write('421 try later\r\n');
        else if (line.startsWith('RCPT') && box.refuse === 'full') s.write('550 no such person\r\n');
        else if (line === 'DATA') { data = true; s.write('354 go\r\n'); }
        else s.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  box.port = (server.address() as AddressInfo).port;
  return box;
}
