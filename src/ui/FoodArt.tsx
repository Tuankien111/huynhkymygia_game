import { type Recipe, type Topping } from '../core/cooking'

function Egg() {
  return <g transform="rotate(-16)" strokeWidth="1.6">
    <ellipse rx="19" ry="14" fill="#e4ac6d" cy="2" />
    <ellipse rx="19" ry="14" fill="#fff3cf" />
    <ellipse rx="10" ry="9" cx="1" fill="#f9a22d" stroke="#bd642e" />
    <ellipse rx="4" ry="2.6" cx="-1" cy="-3" fill="#ffdb77" stroke="none" />
  </g>
}

function Pork() {
  return <g transform="rotate(-19)">
    {[-1, 0, 1].map(i => <g key={i} transform={`translate(${i * 4} ${i * 8})`}>
      <path d="M-18 0 Q-16 -10 2 -9 Q19 -10 18 1 Q15 9 0 9 Q-19 8 -18 0Z" fill="#b53e28" strokeWidth="1.5"/>
      <ellipse rx="15" ry="6.5" cy="-1" fill="#ee8f67" stroke="none" />
      <path d="M-11 0Q-7 4 1 -1T12 0" fill="none" stroke="#ffdaa1" strokeWidth="2.4" strokeLinecap="round" />
    </g>)}
  </g>
}

function Greens() {
  return <g>
    {[-38, 0, 38].map(i => <g key={i} transform={`rotate(${i} 0 15)`}>
      <path d="M0 17Q-2 4 -7 -4C-18 -27 18 -27 8 -5Q4 4 3 17Z" fill="#689441" stroke="#304c2e" strokeWidth="1.5" />
      <path d="M1 15L0 -11M0 -3L-6 -9M0 0L6 -6" stroke="#c4dc74" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </g>)}
  </g>
}

export function Garnish({ item }: { item: Topping }) {
  return <svg className="garnish" viewBox="-28 -23 56 46" aria-hidden="true" stroke="#71351e">
    {item === 'egg' ? <Egg /> : item === 'pork' ? <Pork /> : <Greens />}
  </svg>
}

export function Bowl({ recipe }: { recipe: Recipe }) {
  return <svg viewBox="0 0 116 92" className="bowl" aria-hidden="true" stroke="#693921" strokeLinejoin="round">
    <ellipse cx="56" cy="82" rx="40" ry="6" fill="#8d4929" opacity=".18" stroke="none"/>
    <path d="M44 73v7q13 7 27 0v-7" strokeWidth="2" fill="#ff7166"/>
    <path d="M9 41Q16 80 57 79Q99 79 105 41" fill="#fff9df" strokeWidth="2.6"/>
    <path d="M14 54Q55 81 100 54Q90 76 59 77Q30 77 14 54" fill="#ffdfb7" stroke="none"/>
    <path d="M16 56Q57 81 98 56" fill="none" stroke={recipe === 'egg' ? '#f99355' : recipe === 'pork' ? '#ff716b' : '#49b8a7'} strokeWidth="4"/>
    <g fill="#5a3026" stroke="none">
      <circle cx="46" cy="69" r="2.1"/><circle cx="68" cy="69" r="2.1"/>
      <ellipse cx="40" cy="69" rx="3" ry="1.7" fill="#ff9286"/><ellipse cx="74" cy="69" rx="3" ry="1.7" fill="#ff9286"/>
      <path d="M53 70q4 6 8 0Z" stroke="#5a3026" strokeWidth="1.6"/>
    </g>
    <ellipse cx="57" cy="41" rx="49" ry="19" fill="#fff4cb" strokeWidth="2.4"/>
    <ellipse cx="57" cy="41" rx="44" ry="15" fill="#f79332" stroke="#376960" strokeWidth="3"/>
    <path d="M73 39L103 4M77 42L112 14" strokeWidth="4" strokeLinecap="round"/>
    <path d="M73 38L103 3M77 41L112 13" stroke="#bd6833" strokeWidth="2" strokeLinecap="round"/>
    <g transform="translate(35 31) scale(.8)"><Greens /></g>
    {[0, 5, 10].map(y => <path key={y} d="M25 38q8 -7 19 0t19 0t19 0t9 0" transform={`translate(0 ${y})`} fill="none" stroke="#ffdc75" strokeWidth="3" strokeLinecap="round"/>)}
    {recipe !== 'egg' && <g transform={recipe === 'pork' ? 'translate(63 31) scale(1.04)' : 'translate(50 31) scale(.9)'}><Pork /></g>}
    {recipe !== 'pork' && <g transform={recipe === 'egg' ? 'translate(67 31)' : 'translate(78 34) scale(.8)'}><Egg /></g>}
    <path d="M38 44l4 -3m14 8l3 -3m12 4l4 -3" stroke="#34693e" strokeWidth="3" strokeLinecap="round"/>
  </svg>
}
