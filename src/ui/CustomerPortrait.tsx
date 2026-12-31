import type { ReactNode } from 'react'
import type { Guest, GuestMood } from '../core/customers'

type PortraitProps = { guest: Guest; mood: GuestMood }

function Face({ mood }: Pick<PortraitProps, 'mood'>) {
  return <>
    {[-1, 1].map(dir => <g key={dir} transform={`translate(64 0) scale(${dir} 1)`}>
      <ellipse cx="31" cy="78" rx="10" ry="5.5" fill="#ff9488" stroke="none"/>
      <path d="M27 76l-2 4m8-4-2 4m8-4-2 4" stroke="#ee6e6d" strokeWidth="1.6" />
      <path d={mood === 'impatient' ? 'M10 59l17-6' : mood === 'sad' ? 'M10 51q6 8 17 5' : 'M12 53q7-5 14-1'} fill="none" strokeWidth="3.5"/>
      {mood === 'happy' ? <path d="M11 70Q19 57 28 69" fill="none" strokeWidth="4"/> :
        mood === 'impatient' ? <path d="M10 65l18-3m-15 3q6 14 12-2" fill="#552920"/> :
        <>
          <ellipse cx="19" cy="68" rx="6.8" ry="9.4" fill="#472724" strokeWidth="2"/>
          <ellipse cx="19" cy="72" rx="4.5" ry="3" fill="#a45e39" stroke="none"/>
          <circle cx="17" cy="64" r="3.1" fill="#fff" stroke="none"/>
          <circle cx="22" cy="70" r="1.6" fill="#fff" stroke="none"/>
          {mood === 'sad' && <path d="M12 74Q19 71 26 74L25 91Q20 100 14 91Z" fill="#9de5ff" stroke="#57afcf" strokeWidth="1.2"/>}
        </>}
    </g>)}
    {mood === 'happy' ? <path d="M52 78Q64 82 76 78C73 98 56 98 52 78Z" fill="#ff7d79"/> :
      mood === 'sad' ? <path d="M55 88Q64 75 73 88Z" fill="#fb827c"/> :
      mood === 'impatient' ? <path d="M58 83Q64 78 71 83" fill="none"/> :
      <path d="M56 79Q60 86 64 80Q69 86 73 79" fill="none"/>}
  </>
}

type Look = {
  hair: string
  shirt: string
  // Drawn behind the head, over the face shape, and over the expression.
  behind?: ReactNode
  front: ReactNode
  over?: ReactNode
}

const curls = [[20, 46, 14], [26, 26, 15], [45, 14, 15], [68, 11, 15], [90, 18, 15], [105, 34, 14], [110, 54, 13], [13, 66, 12], [115, 73, 12]]

const looks: Record<Guest['id'], Look> = {
  mai: {
    hair: '#81423c',
    shirt: '#ff787c',
    behind: <g fill="#81423c">
      <circle cx="30" cy="26" r="19"/><circle cx="98" cy="26" r="19"/>
      <path d="M24 28q2-10 11-10m58 1q8-3 13 6" fill="none" stroke="#be7461" strokeWidth="5"/>
    </g>,
    front: <>
      <path d="M15 66Q5 12 62 13Q119 10 113 69Q95 59 87 35Q81 47 66 49L69 39Q55 53 30 51L31 43Q26 59 15 66Z" fill="#81423c"/>
      <path d="M34 31Q43 21 58 22M68 21l8 2" stroke="#c97d65" strokeWidth="5" fill="none"/>
      <g transform="translate(97 35)">
        {[0, 72, 144, 216, 288].map(a => <ellipse key={a} transform={`rotate(${a})`} cy="-7" rx="5.6" ry="7" strokeWidth="1.5" fill="#fff6d5"/>)}
        <circle r="5" fill="#ffb32d" strokeWidth="2"/>
      </g>
    </>,
  },
  tu: {
    hair: '#83707a',
    shirt: '#52bdad',
    front: <>
      <path d="M15 67Q5 29 30 29Q45 13 66 22Q94 15 111 39L113 67Q99 60 94 44Q75 50 60 36Q42 50 32 42L26 59Z" fill="#bbb1bb"/>
      <path d="M23 32Q25 5 63 5Q100 6 105 28L91 34Q65 22 23 32Z" fill="#ffb533"/>
      <path d="M20 28Q66 12 104 30Q63 27 46 39Q26 46 12 38Q9 33 20 28Z" fill="#ffda6b"/>
    </>,
    over: <g fill="none" stroke="#503544" strokeWidth="2.7">
      <circle cx="44" cy="67" r="15"/><circle cx="84" cy="67" r="15"/>
      <path d="M59 66Q64 62 69 66M29 64L18 60M99 64L110 60"/>
      <path d="M64 83Q51 76 47 89Q57 92 64 86Q71 92 81 89Q76 76 64 83Z" fill="#83707a" strokeWidth="1.5"/>
    </g>,
  },
  minh: {
    hair: '#493345',
    shirt: '#9099ef',
    front: <>
      <path fill="#493345" d="M17 67Q10 46 12 37L5 27L21 29Q20 11 39 10L36 3Q50 4 60 12Q85 2 102 22L116 15L111 30L123 33Q113 43 112 68Q97 58 96 43L81 51L83 40L64 51L62 39L38 50L40 39Q23 46 17 67Z"/>
      <path d="M33 28Q45 16 62 22M72 20L80 21" fill="none" stroke="#806075" strokeWidth="5"/>
      <path d="M30 48l5-9m-1 12 7-10" stroke="#ffce56" strokeWidth="3"/>
    </>,
  },
  teo: {
    hair: '#3d2c38',
    shirt: '#4d4658',
    behind: <path d="M104 40l19-9-3 13 7 9-19 1Z" fill="#e8394f"/>,
    front: <>
      <path d="M18 46L15 27L26 31L27 15L39 23L45 8L56 19L66 5L74 18L87 8L91 22L104 16L103 31L114 29L110 47Q64 30 18 46Z" fill="#3d2c38"/>
      <path d="M15 48Q64 25 113 48L112 60Q64 38 16 60Z" fill="#e8394f"/>
      <g fill="#fff1c9" stroke="none"><circle cx="34" cy="45" r="2.6"/><circle cx="54" cy="40" r="2.6"/><circle cx="75" cy="40" r="2.6"/><circle cx="95" cy="45" r="2.6"/></g>
    </>,
    over: <>
      <path d="M93 73l12 15m-10-6 7-4m-3 10 7-4" fill="none" stroke="#c4564f" strokeWidth="2.6"/>
      <path d="M57 96Q64 92 71 96L68 103Q64 106 60 103Z" fill="#3d2c38" strokeWidth="1.5"/>
      <path d="M34 108Q64 132 94 108" fill="none" stroke="#a96a16" strokeWidth="7"/>
      <path d="M34 108Q64 132 94 108" fill="none" stroke="#ffcf3f" strokeWidth="4" strokeDasharray="1 6"/>
      <circle cx="64" cy="122" r="6" fill="#ffcf3f" strokeWidth="2"/>
    </>,
  },
  tien: {
    hair: '#4a3a5c',
    shirt: '#f7f3ff',
    front: <>
      <path d="M12 72Q2 12 64 11Q126 12 116 72L107 72L106 53Q64 60 22 53L21 72Z" fill="#4a3a5c"/>
      <path d="M36 27Q48 18 65 20M75 21l8 2" fill="none" stroke="#8b77a5" strokeWidth="5"/>
      <path d="M66 12Q62 0 73 3M60 12Q55 3 49 6" fill="none" stroke="#4a3a5c" strokeWidth="4"/>
      <path d="M103 57l19-19 5 5-19 19-7 2Z" fill="#ffc93d" strokeWidth="2.2"/>
    </>,
    over: <>
      <g fill="#dff4ff30" stroke="#c23a55" strokeWidth="3.6">
        <rect x="26" y="54" width="34" height="29" rx="11"/><rect x="68" y="54" width="34" height="29" rx="11"/>
        <path d="M60 65q4-3 8 0M26 64l-9-3M102 64l9-3" fill="none"/>
        <path d="M33 62l7-4M75 62l7-4" stroke="#fff" strokeWidth="3"/>
      </g>
      <path d="M58 88h12v7q0 2-2 2h-8q-2 0-2-2ZM64 88v9" fill="#fff" strokeWidth="1.8"/>
      <path d="M64 112L49 105V120ZM64 112L79 105V120Z" fill="#e8394f" strokeWidth="2.2"/>
    </>,
  },
  loan: {
    hair: '#8b4aa0',
    shirt: '#35b59b',
    behind: <g fill="#8b4aa0">{curls.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r}/>)}</g>,
    front: <>
      <path d="M18 60Q18 26 64 26Q110 26 110 60Q104 40 88 46Q80 35 66 45Q52 34 42 46Q24 42 18 60Z" fill="#8b4aa0"/>
      <path d="M26 24q6-7 13-5m22-12q8-2 12 3m17 6q7 2 8 8" fill="none" stroke="#c78bd8" strokeWidth="4.5"/>
      <g fill="#ff9fc0" strokeWidth="2.2">
        <rect x="47" y="12" width="34" height="14" rx="7"/><path d="M55 13v12m9-13v14m9-13v12" fill="none"/>
      </g>
    </>,
    over: <>
      <path d="M30 60q12-9 23 0M75 60q12-9 23 0" fill="none" stroke="#6fd3c4" strokeWidth="4"/>
      <circle cx="80" cy="88" r="2" fill="#532923" stroke="none"/>
      <g fill="#ffd34f" strokeWidth="2"><circle cx="17" cy="88" r="6"/><circle cx="111" cy="88" r="6"/></g>
      <g fill="#fffaf0" strokeWidth="1.8">{[[40, 107], [50, 113], [61, 116], [72, 115], [82, 111], [91, 104]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5"/>)}</g>
    </>,
  },
  na: {
    hair: '#a8603a',
    shirt: '#ffd257',
    behind: <g fill="#a8603a">
      <path d="M20 40Q-8 34 3 74Q12 80 20 66ZM108 40Q136 34 125 74Q116 80 108 66Z"/>
      <path d="M8 54q-2 7 0 12m112-12q2 7 0 12" fill="none" stroke="#dc986b" strokeWidth="4"/>
    </g>,
    front: <>
      <path d="M17 66Q8 15 64 15Q120 15 111 66Q104 53 97 44L88 52L80 41L66 52L52 41L42 52L32 44Q24 53 17 66Z" fill="#a8603a"/>
      <path d="M37 28Q48 20 62 22M72 22l7 1" fill="none" stroke="#dc986b" strokeWidth="5"/>
      {[18, 110].map(x => <g key={x} transform={`translate(${x} 40)`} fill="#ff6f9c" strokeWidth="2.4">
        <path d="M0 0L-13-9V9ZM0 0L13-9V9Z"/><circle r="4.4" fill="#ffd3e1"/>
      </g>)}
    </>,
    over: <>
      <path d="M31 73h3m1 5h3m52-5h3m-7 5h3" stroke="#d98261" strokeWidth="2.4"/>
      <path d="M106 128L99 104" stroke="#fff" strokeWidth="5"/><path d="M106 128L99 104" strokeWidth="1.4"/>
      <circle cx="97" cy="99" r="11" fill="#ff8fb4"/><path d="M97 99q4-4 6 1t-6 6-8-6 6-8" fill="none" stroke="#fff" strokeWidth="2.6"/>
    </>,
  },
  khoa: {
    hair: '#f0b942',
    shirt: '#f0679c',
    front: <>
      <path d="M16 66Q8 40 20 30L108 30Q120 42 112 66Q104 58 101 46L90 54L84 44L72 55L62 43L50 55L42 44L31 53L27 45Q24 58 16 66Z" fill="#f0b942"/>
      <path d="M17 39Q18 6 64 6Q110 6 111 39Q64 25 17 39Z" fill="#38a5d8"/>
      <path d="M64 6V30M40 11Q36 20 37 33M88 11Q92 20 91 33" fill="none" stroke="#1f7fae" strokeWidth="2.4"/>
      <path d="M48 31Q64 15 80 31" fill="#f0b942" strokeWidth="2.4"/>
      <circle cx="64" cy="7" r="4.5" fill="#ffe06b" strokeWidth="2"/>
    </>,
    over: <>
      <circle cx="17" cy="83" r="3.4" fill="#fff" strokeWidth="1.8"/>
      <path d="M46 105v13m36-13v13" stroke="#fff" strokeWidth="4"/>
      <g transform="rotate(12 103 104)">
        <rect x="89" y="85" width="26" height="39" rx="5" fill="#3c3552"/>
        <rect x="93" y="90" width="18" height="27" rx="2" fill="#aeeaff" stroke="none"/>
        <path d="M102 109C91 102 97 96 102 100C107 96 113 102 102 109Z" fill="#ff5c80" strokeWidth="1.5"/>
      </g>
    </>,
  },
  star: {
    hair: '#5a2440',
    shirt: '#d9b8ff',
    behind: <>
      <path d="M12 60Q2 118 24 126L104 126Q126 118 116 60Z" fill="#5a2440"/>
      <path d="M64-6l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#ffd94d" strokeWidth="2"/>
    </>,
    front: <>
      <path d="M15 72Q4 14 64 12Q124 14 113 72Q104 58 98 42Q74 50 58 34Q46 50 28 50Q24 62 15 72Z" fill="#5a2440"/>
      <path d="M30 28Q44 18 60 21" fill="none" stroke="#a2577f" strokeWidth="5"/>
      <path d="M94 26l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#ff6d9a" strokeWidth="2"/>
    </>,
    over: <>
      <path d="M26 58H58Q58 78 42 78T26 58ZM70 58H102Q102 78 86 78T70 58Z" fill="#3a2b45"/>
      <path d="M58 61Q64 57 70 61M32 63l8-1M76 63l8-1" fill="none" stroke="#fff" strokeWidth="3"/>
      <path d="M58 61Q64 57 70 61" fill="none" strokeWidth="3"/>
      <circle cx="17" cy="86" r="4.5" fill="#ffe06b" strokeWidth="2"/><circle cx="111" cy="86" r="4.5" fill="#ffe06b" strokeWidth="2"/>
      <path d="M40 107Q64 126 88 107" fill="none" stroke="#fffaf0" strokeWidth="6" strokeDasharray="1 8"/>
    </>,
  },
}

export function CustomerPortrait({ guest, mood }: PortraitProps) {
  const { hair, shirt, behind, front, over } = looks[guest.id]
  return <svg viewBox="0 0 128 132" aria-hidden="true" width="100%" height="100%" overflow="visible"
    fill="#ffdbb6" stroke="#532923" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {behind}
    <path fill={hair} d="M16 78Q5 13 64 14Q123 12 112 85Q100 100 64 98Q22 100 16 78Z"/>
    <path fill={shirt} d="M23 129Q26 97 64 97Q102 97 105 129Z"/>
    <path d="M45 101Q51 118 64 108Q75 118 83 101" fill="#fff4cd"/>
    <circle cx="64" cy="119" r="3" fill="#ffdd69" strokeWidth="2"/>
    <circle cx="18" cy="72" r="10"/><circle cx="110" cy="72" r="10"/>
    <path d="M18 60Q16 23 64 23Q112 23 110 60L111 78Q109 104 64 105Q19 104 17 78Z" fill="#ffe0bd"/>
    {front}
    <Face mood={mood}/>
    {over}
    <g strokeWidth="2.5">
      <path d="M18 129Q13 112 26 112Q40 111 38 129Z"/>
      <path d="M90 129Q87 112 102 112Q114 114 110 129Z"/>
    </g>
    {mood === 'impatient' && <path d="M101 15q7 0 7-8m7 0q-1 8 7 8m0 6q-8 0-8 8m-6 0q1-8-7-8" fill="none" stroke="#f34b43" strokeWidth="5"/>}
    {mood === 'happy' && <path d="M111 32C79 13 107 2 111 15C118 2 139 13 111 32Z" fill="#ff6d88"/>}
  </svg>
}
