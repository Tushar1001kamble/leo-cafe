import { CupDrawing } from './photo';

const Basil = () => <><path d="M0 0c4-14 18-18 28-12-3 13-16 19-28 12z" fill="#5f7d4c" /><path d="M3-1c8-3 14-6 22-10" stroke="#8fa87c" strokeWidth="1.600" fill="none" /></>;
const Tomato = () => <><circle r="13" fill="#c9462f" /><circle r="9.500" fill="#e2705a" /><path d="M-5-2h.01M5-2h.01M0 5h.01" stroke="#f8dba0" strokeWidth="3.200" strokeLinecap="round" /></>;
const Olive = () => <><circle r="6.500" fill="#3c3a2c" /><circle r="2.600" fill="#f3cd77" /></>;
const Bean = () => <><ellipse rx="13" ry="9" fill="#5d3823" /><path d="M-11-2c7 6 14-3 22 3" stroke="#a9764f" strokeWidth="2.200" fill="none" strokeLinecap="round" /></>;
const at = (x: number, y: number, r = 0) => ({ transform: `translate(${x} ${y}) rotate(${r})` });

/** A pizza centred on 0,0. One slice pulls out with the cheese stretching after it. */
export function PizzaDrawing() {
  return (
    <>
      <path d="M0 0L110.900 45.900A120 120 0 1 1 110.900-45.900Z" fill="#d6964c" /><path d="M0 0L99.800 41.300A108 108 0 1 1 99.800-41.300Z" fill="#c9462f" /><path d="M0 0L94.200 39A102 102 0 1 1 94.200-39Z" fill="#f3cd77" />
      <g fill="#f9e3ab"><ellipse cx="-34" cy="-8" rx="22" ry="15" /><ellipse cx="22" cy="66" rx="19" ry="13" /><ellipse cx="18" cy="-62" rx="18" ry="12" /><ellipse cx="-58" cy="52" rx="14" ry="10" /></g>
      <g {...at(-20, -68)}><Tomato /></g><g {...at(-70, -26)}><Tomato /></g><g {...at(-28, 40)}><Tomato /></g><g {...at(48, 58)}><Tomato /></g><g {...at(48, -66)}><Tomato /></g>
      <g {...at(-62, 14, 20)}><Basil /></g><g {...at(2, 84, -20)}><Basil /></g><g {...at(-8, -30, -60)}><Basil /></g>
      <g {...at(-50, -62)}><Olive /></g><g {...at(-78, 40)}><Olive /></g><g {...at(12, 34)}><Olive /></g><g {...at(16, -86)}><Olive /></g>
      <g fill="none" stroke="#f3cd77" strokeWidth="4" strokeLinecap="round">
        {[26, 48, 70, 88].map(t => <g key={t}><path className="cheese" d={`M${t * 0.924} ${-t * 0.383}q18 7 36 0`} /><path className="cheese" d={`M${t * 0.924} ${t * 0.383}q18 8 36 0`} /></g>)}
      </g>
      <g className="slice">
        <path d="M0 0L110.900-45.900A120 120 0 0 1 110.900 45.900Z" fill="#d6964c" /><path d="M0 0L99.800-41.300A108 108 0 0 1 99.800 41.300Z" fill="#c9462f" /><path d="M0 0L94.200-39A102 102 0 0 1 94.200 39Z" fill="#f3cd77" />
        <g {...at(74, -10)}><Tomato /></g><g {...at(44, 6, 10)}><Basil /></g><g {...at(82, 20)}><Olive /></g>
      </g>
    </>
  );
}

/** Home page scene: a turning pizza and a steaming cup. Shown until the owner uploads a photo. */
export function HeroArt({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-rose ${className}`}>
      <svg viewBox="0 0 640 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label="Illustration of a pizza and a steaming cup of coffee">
        <circle cx="400" cy="230" r="228" fill="#fbe7e8" /><path d="M0 452c150-26 490-26 640 0v108H0z" fill="#dc9ba6" />
        <g transform="translate(410 244) scale(1.420)"><ellipse cx="4" cy="8" rx="136" ry="134" fill="#c98591" opacity=".45" /><circle r="134" fill="#fffdf8" /><g className="turn"><g transform="rotate(-50)"><PizzaDrawing /></g></g></g>
        <g className="bob" transform="translate(-44 158)"><g transform="scale(1.120)"><CupDrawing /></g></g>
        <g {...at(74, 150, -24)}><g className="float"><Bean /></g></g><g {...at(150, 108, 30)}><g className="float float-2"><Bean /></g></g><g {...at(46, 262, 60)}><g className="float float-3"><Bean /></g></g>
        <g {...at(208, 128, 14)}><g className="float float-3"><Basil /></g></g><g {...at(584, 424, -30)}><g className="float float-2"><Basil /></g></g><g {...at(604, 130)}><g className="float"><Tomato /></g></g><g {...at(552, 462, 20)}><g className="float float-3"><Bean /></g></g>
      </svg>
    </div>
  );
}

/** A small pair for the offer page. */
export function TreatArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 330 190" className={className} aria-hidden="true">
      <g transform="translate(228 98) scale(.640)"><circle r="134" fill="#fffdf8" /><g className="turn"><g transform="rotate(-50)"><PizzaDrawing /></g></g></g>
      <g className="bob" transform="translate(-68 -34)"><g transform="scale(.800)"><CupDrawing /></g></g>
    </svg>
  );
}
