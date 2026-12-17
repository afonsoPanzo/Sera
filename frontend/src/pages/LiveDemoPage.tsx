import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, CalendarCheck, CheckCircle2, Clock, FlaskConical, Mail, Phone, PhoneCall, PhoneOff,
  RotateCcw, Send, Settings2, ShieldCheck, Stethoscope, UserRound,
} from 'lucide-react';
import type { MissionLive, TriageResult } from '../api/types';
import { endpoints } from '../api/client';
import { Badge, Button, Field, Notice, Panel } from '../components/UI';
import { SeraMark } from '../components/Logo';
import { SpeakButton } from '../components/RichText';

const STAGE_MESSAGE = "I woke up sick with a high fever, I'm allergic to penicillin, and I can't attend my class today.";
const SETUP_KEY = 'sera-live-demo-setup';

interface Setup { doctorPhone: string; studentPhone: string; preferredWindow: string }

function loadSetup(): Setup {
  try {
    const saved = JSON.parse(localStorage.getItem(SETUP_KEY) || '{}');
    return { doctorPhone: saved.doctorPhone || '', studentPhone: saved.studentPhone || '', preferredWindow: saved.preferredWindow || 'Ma 15:00 előtt' };
  } catch {
    return { doctorPhone: '', studentPhone: '', preferredWindow: 'Ma 15:00 előtt' };
  }
}

const STEPS = [
  { key: 'triage', label: 'Triage', icon: UserRound },
  { key: 'permission', label: 'Permission', icon: ShieldCheck },
  { key: 'call', label: 'Call in Hungarian', icon: PhoneCall },
  { key: 'done', label: 'Appointment', icon: CalendarCheck },
] as const;

function stepIndex(status: MissionLive['status'] | undefined, triage: TriageResult | null): number {
  switch (status) {
    case 'COMPLETED': return 4;
    case 'SENDING_EMAIL': return 3;
    case 'CALLING_DOCTOR': case 'CALL_FAILED': return 2;
    case 'TRIAGE_DONE': return 1;
    default: return triage ? 1 : 0;
  }
}

const SOURCE_LABEL: Record<string, string> = {
  data_collection: 'confirmed by the agent',
  transcript: 'heard in the call',
  summary: 'from the call summary',
  fallback: 'not heard in the call: to be confirmed',
  manual: 'entered manually (fallback mode)',
};

export function LiveDemoPage() {
  const [setup, setSetup] = useState<Setup>(loadSetup);
  const [message, setMessage] = useState(STAGE_MESSAGE);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [mission, setMission] = useState<MissionLive | null>(null);
  const [busy, setBusy] = useState<'' | 'triage' | 'call' | 'simulate' | 'reset'>('');
  const [error, setError] = useState('');
  const [declined, setDeclined] = useState(false);
  const [simTime, setSimTime] = useState('14:30');
  const [showSetup, setShowSetup] = useState(false);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)); } catch { /* storage unavailable */ }
  }, [setup]);

  const refresh = useCallback(async () => {
    try { setMission(await endpoints.missionStatus()); } catch { /* keep last state */ }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  // Poll while a call is running
  useEffect(() => {
    const active = mission?.status === 'CALLING_DOCTOR' || mission?.status === 'SENDING_EMAIL';
    if (active && pollRef.current === null) {
      pollRef.current = window.setInterval(() => void refresh(), 1500);
    }
    if (!active && pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, [mission?.status, refresh]);
  useEffect(() => () => { if (pollRef.current !== null) window.clearInterval(pollRef.current); }, []);

  async function runTriage() {
    setError(''); setDeclined(false); setBusy('triage');
    try {
      setTriage(await endpoints.triage(message));
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Triage failed.');
    } finally { setBusy(''); }
  }

  async function confirmAndCall() {
    if (!triage) return;
    setError(''); setBusy('call');
    try {
      await endpoints.confirmAndExecute({
        doctor_phone: setup.doctorPhone,
        student_phone: setup.studentPhone || undefined,
        student_name: triage.student_name,
        course_name: triage.course_name,
        symptoms: triage.symptoms_hu,       // the agent speaks Hungarian to the doctor
        allergies: triage.allergies_hu,
        preferred_window: setup.preferredWindow,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The call could not be started.');
    } finally {
      setBusy('');
      await refresh();
    }
  }

  async function simulate() {
    setError(''); setBusy('simulate');
    try { setMission(await endpoints.simulateCallComplete(simTime.trim() || undefined)); }
    catch (err) { setError(err instanceof Error ? err.message : 'Simulation failed.'); }
    finally { setBusy(''); }
  }

  async function reset() {
    setBusy('reset');
    try { setMission(await endpoints.missionReset()); } catch { /* ignore */ }
    setTriage(null); setDeclined(false); setError(''); setBusy('');
  }

  const status = mission?.status;
  const current = stepIndex(status, triage);
  const phoneValid = /^\+[1-9]\d{7,14}$/.test(setup.doctorPhone.replace(/[\s\-()]/g, ''));
  const calling = status === 'CALLING_DOCTOR';
  const done = status === 'COMPLETED';

  const stepState = (i: number) => (status === 'CALL_FAILED' && i === 2 ? 'failed' : i < current ? 'done' : i === current ? 'active' : 'todo');

  return (
    <div className="page-stack live-demo">
      <div className="page-heading-row">
        <div>
          <div className="eyebrow">Autonomous campus concierge</div>
          <h1>A sick student, <em>a phone call in Hungarian</em>, an appointment.</h1>
          <p className="page-lede">The student writes in English. Sera asks for permission, calls the campus doctor in Hungarian and comes back with a time.</p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" onClick={() => setShowSetup((v) => !v)} aria-expanded={showSetup}><Settings2 size={15} /> Stage setup</Button>
          <Button variant="ghost" onClick={() => void reset()} disabled={busy !== ''}><RotateCcw size={15} /> Reset</Button>
        </div>
      </div>

      {showSetup && <Panel title="Stage setup" subtitle="Saved on this device only. Use international format, for example +36301234567.">
        <div className="live-setup-grid">
          <Field label="Doctor's phone (the judge plays the doctor)"><input value={setup.doctorPhone} placeholder="+36 30 123 4567" inputMode="tel"
            onChange={(e) => setSetup({ ...setup, doctorPhone: e.target.value })} /></Field>
          <Field label="Student's phone (optional)"><input value={setup.studentPhone} placeholder="+36 …" inputMode="tel"
            onChange={(e) => setSetup({ ...setup, studentPhone: e.target.value })} /></Field>
          <Field label="Preferred time window (said in Hungarian)"><input value={setup.preferredWindow}
            onChange={(e) => setSetup({ ...setup, preferredWindow: e.target.value })} /></Field>
        </div>
        {setup.doctorPhone && !phoneValid && <Notice tone="warning">Use international format, for example +36301234567.</Notice>}
      </Panel>}

      <ol className="live-steps" aria-label="Mission progress">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const state = stepState(i);
          return <li key={s.key} className={`live-step ${state}`} aria-current={state === 'active' ? 'step' : undefined}>
            <span className="live-step-icon">{state === 'done' ? <CheckCircle2 size={16} /> : state === 'failed' ? <PhoneOff size={16} /> : <Icon size={16} />}</span>
            <span className="live-step-text"><small>Step {i + 1}</small>{s.label}</span>
          </li>;
        })}
      </ol>

      {error && <Notice tone="danger">{error}</Notice>}

      <div className="live-grid">
        <section className="conversation" aria-label="Conversation with Sera">
          <header className="conversation-head">
            <span className="conversation-avatar"><SeraMark size={30} /></span>
            <div><strong>Sera</strong><span>Answers in English · speaks Hungarian on the phone</span></div>
          </header>

          <div className="thread">
            <div className="bubble-row from-student">
              <div className="bubble bubble-student">
                <label className="sr-only" htmlFor="live-message">What the student says</label>
                <textarea id="live-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
                <div className="bubble-actions">
                  <span>Student · English</span>
                  <Button size="sm" onClick={() => void runTriage()} disabled={busy !== '' || message.trim().length < 3 || calling}>
                    <Send size={14} /> {busy === 'triage' ? 'Sera is reading…' : triage ? 'Send again' : 'Send to Sera'}
                  </Button>
                </div>
              </div>
            </div>

            {triage && <div className="bubble-row from-sera">
              <div className="bubble bubble-sera">
                <span className="bubble-kicker">What Sera understood · extracted by code, not guessed</span>
                <dl className="live-facts">
                  <div><dt>Student</dt><dd>{triage.student_name}</dd></div>
                  <div><dt>Course</dt><dd>{triage.course_name}</dd></div>
                  <div><dt>Symptoms</dt><dd>{triage.symptoms}<span className="hu" lang="hu">{triage.symptoms_hu}</span></dd></div>
                  <div><dt>Allergies</dt><dd>{triage.allergies}<span className="hu" lang="hu">{triage.allergies_hu}</span></dd></div>
                </dl>
              </div>
            </div>}

            {triage && (triage.emergency
              ? <Notice tone="danger"><AlertTriangle size={15} /> {triage.confirmation_question}</Notice>
              : <div className="bubble-row from-sera">
                  <div className="bubble bubble-sera bubble-question">
                    <p>{triage.confirmation_question}</p>
                    <SpeakButton text={triage.confirmation_question} language="en" />
                    {!done && !calling && !declined && <div className="permission">
                      <span className="permission-label"><ShieldCheck size={15} /> Sera only acts after a yes</span>
                      <div className="inline-actions">
                        <Button onClick={() => void confirmAndCall()} disabled={busy !== '' || !phoneValid}>
                          <Phone size={15} /> {busy === 'call' ? 'Starting the call…' : 'Yes, call the doctor'}
                        </Button>
                        <Button variant="secondary" onClick={() => setDeclined(true)} disabled={busy !== ''}>No, thanks</Button>
                      </div>
                      {!phoneValid && <span className="field-hint">Add the doctor's phone in Stage setup first.</span>}
                    </div>}
                    {declined && <Notice tone="info">Nothing was done. Sera only acts with the student's permission.</Notice>}
                  </div>
                </div>)}

            {!triage && <p className="thread-empty">Send the message to start. Sera will read it, pull out the facts and ask before doing anything.</p>}
          </div>
        </section>

        <section className="mission" aria-label="Live mission">
          <div className="mission-head">
            <span className="eyebrow">Live mission</span>
            <span className="mission-sub">Updates by itself while the call runs</span>
          </div>

          <div className={`live-status live-status-${(status || 'IDLE').toLowerCase()}`} role="status" aria-live="polite">
            {calling && <><span className="pulse-dot" /><div><strong>{mission?.call?.status === 'in-progress' ? 'Sera is talking to the doctor in Hungarian' : 'Calling the doctor in Hungarian'}</strong><span>{mission?.contacts.doctor_phone}{mission?.call?.status ? ` · ${mission.call.status}` : ''}</span></div></>}
            {status === 'SENDING_EMAIL' && <><Clock size={22} /><div><strong>Call finished, wrapping up</strong></div></>}
            {status === 'CALL_FAILED' && <><PhoneOff size={22} /><div><strong>The call did not go through</strong><span>{mission?.events[mission.events.length - 1]?.message ?? 'Try again, or use the fallback.'}</span></div></>}
            {done && <><CalendarCheck size={26} /><div>
              <span className="status-kicker">Appointment today</span>
              <strong className="status-time">{mission?.appointment_time}</strong>
              <span>{SOURCE_LABEL[mission?.appointment_time_source || ''] || ''}</span>
            </div></>}
            {(!status || status === 'IDLE' || status === 'TRIAGE_DONE') && <><Stethoscope size={22} /><div><strong>{triage ? "Waiting for the student's yes" : 'Waiting for the student'}</strong><span>No call is made before permission.</span></div></>}
          </div>

          {done && mission && <div className="live-result">
            {mission.email.status === 'sent' && <div className="result-line"><Mail size={15} /> Absence email sent to <strong>{mission.email.to}</strong></div>}
            {mission.email.status === 'failed' && <div className="result-line"><Mail size={15} /> Absence email failed: {mission.email.error}</div>}
            {mission.email.status === 'simulated' && <details className="source-text live-email" open>
              <summary><Mail size={15} /> Absence email to <strong>{mission.email.to}</strong> <Badge tone="info">Demo: not sent</Badge></summary>
              <div className="live-email-subject">{mission.email.subject}</div>
              <pre>{mission.email.body}</pre>
            </details>}
            {mission.transcript_excerpt && <details className="source-text"><summary>Call transcript, last lines</summary><pre lang="hu">{mission.transcript_excerpt}</pre></details>}
          </div>}

          {mission && mission.events.length > 0 && <div>
            <h3 className="mini-heading">What happened</h3>
            <ul className="live-timeline">
              {mission.events.slice().reverse().map((e, i) => <li key={i}><time>{new Date(e.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</time><span>{e.message}</span></li>)}
            </ul>
          </div>}

          <div className="fallback">
            <div><strong>Fallback</strong><span>No signal in the room? Finish the call step by hand. It is labelled as manual.</span></div>
            <div className="inline-actions">
              <input className="live-time-input" value={simTime} onChange={(e) => setSimTime(e.target.value)} aria-label="Appointment time" placeholder="14:30" />
              <Button variant="secondary" size="sm" onClick={() => void simulate()} disabled={busy !== '' || done}>
                <FlaskConical size={14} /> {busy === 'simulate' ? 'Finishing…' : 'Complete manually'}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
