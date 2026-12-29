'use client';
import { useContext, useState, useTransition } from 'react';
import { finishWhatsApp } from '@/app/admin/actions';
import { LOOK_ONLY, ReadOnly } from './admin';
import type { Step } from '@/lib/connections';

/** Runs the Meta side of the setup and lists how each part went. */
export function WhatsAppSetup() {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [failed, setFailed] = useState('');
  const readOnly = useContext(ReadOnly);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <button type="button" className="btn" disabled={pending} onClick={() => start(async () => {
        if (readOnly) return setFailed(LOOK_ONLY);
        setFailed(''); try { setSteps(await finishWhatsApp()); } catch { setFailed('That did not work. Please try again.'); }
      })}>{pending ? 'Please wait' : 'Set up and check'}</button>
      <div role="status">
        {failed && <p className="font-medium text-[#9b2c1d]">{failed}</p>}
        {steps && <ul>{steps.map(s => <li key={s.name} className="border-t border-line py-3"><strong className={s.ok ? 'text-sage-dark' : 'text-[#9b2c1d]'}>{s.name}: {s.ok ? 'OK' : 'needs attention'}</strong><span className="block [overflow-wrap:anywhere]">{s.note}</span></li>)}</ul>}
      </div>
    </div>
  );
}
