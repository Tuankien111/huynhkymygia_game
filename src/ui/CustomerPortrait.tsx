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

export function CustomerPortrait({ guest, mood }: PortraitProps) {
  const mai = guest.id === 'mai'
  const tu = guest.id === 'tu'
  const hair = mai ? '#81423c' : tu ? '#83707a' : '#493345'
  const shirt = mai ? '#ff787c' : tu ? '#52bdad' : '#9099ef'
  return <svg viewBox="0 0 128 132" aria-hidden="true" width="100%" height="100%"
    fill="#ffdbb6" stroke="#532923" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    {mai && <g fill={hair}>
      <circle cx="30" cy="26" r="19"/><circle cx="98" cy="26" r="19"/>
      <path d="M24 28q2-10 11-10m58 1q8-3 13 6" fill="none" stroke="#be7461" strokeWidth="5"/>
    </g>}
    <path fill={hair} d="M16 78Q5 13 64 14Q123 12 112 85Q100 100 64 98Q22 100 16 78Z"/>
    <path fill={shirt} d="M23 129Q26 97 64 97Q102 97 105 129Z"/>
    <path d="M45 101Q51 118 64 108Q75 118 83 101" fill="#fff4cd"/>
    <circle cx="64" cy="119" r="3" fill="#ffdd69" strokeWidth="2"/>
    <circle cx="18" cy="72" r="10"/><circle cx="110" cy="72" r="10"/>
    <path d="M18 60Q16 23 64 23Q112 23 110 60L111 78Q109 104 64 105Q19 104 17 78Z" fill="#ffe0bd"/>
    {mai ? <>
      <path d="M15 66Q5 12 62 13Q119 10 113 69Q95 59 87 35Q81 47 66 49L69 39Q55 53 30 51L31 43Q26 59 15 66Z" fill={hair}/>
      <path d="M34 31Q43 21 58 22M68 21l8 2" stroke="#c97d65" strokeWidth="5" fill="none"/>
      <g transform="translate(97 35)">
        {[0, 72, 144, 216, 288].map(a => <ellipse key={a} transform={`rotate(${a})`} cy="-7" rx="5.6" ry="7" strokeWidth="1.5" fill="#fff6d5"/>)}
        <circle r="5" fill="#ffb32d" strokeWidth="2"/>
      </g>
    </> : tu ? <>
      <path d="M15 67Q5 29 30 29Q45 13 66 22Q94 15 111 39L113 67Q99 60 94 44Q75 50 60 36Q42 50 32 42L26 59Z" fill="#bbb1bb"/>
      <path d="M23 32Q25 5 63 5Q100 6 105 28L91 34Q65 22 23 32Z" fill="#ffb533"/>
      <path d="M20 28Q66 12 104 30Q63 27 46 39Q26 46 12 38Q9 33 20 28Z" fill="#ffda6b"/>
    </> : <>
      <path fill={hair} d="M17 67Q10 46 12 37L5 27L21 29Q20 11 39 10L36 3Q50 4 60 12Q85 2 102 22L116 15L111 30L123 33Q113 43 112 68Q97 58 96 43L81 51L83 40L64 51L62 39L38 50L40 39Q23 46 17 67Z"/>
      <path d="M33 28Q45 16 62 22M72 20L80 21" fill="none" stroke="#806075" strokeWidth="5"/>
      <path d="M30 48l5-9m-1 12 7-10" stroke="#ffce56" strokeWidth="3"/>
    </>}
    <Face mood={mood}/>
    {tu && <g fill="none" stroke="#503544" strokeWidth="2.7">
      <circle cx="44" cy="67" r="15"/><circle cx="84" cy="67" r="15"/>
      <path d="M59 66Q64 62 69 66M29 64L18 60M99 64L110 60"/>
      <path d="M64 83Q51 76 47 89Q57 92 64 86Q71 92 81 89Q76 76 64 83Z" fill={hair} strokeWidth="1.5"/>
    </g>}
    <g strokeWidth="2.5">
      <path d="M18 129Q13 112 26 112Q40 111 38 129Z"/>
      <path d="M90 129Q87 112 102 112Q114 114 110 129Z"/>
    </g>
    {mood === 'impatient' && <path d="M101 15q7 0 7-8m7 0q-1 8 7 8m0 6q-8 0-8 8m-6 0q1-8-7-8" fill="none" stroke="#f34b43" strokeWidth="5"/>}
    {mood === 'happy' && <path d="M111 32C79 13 107 2 111 15C118 2 139 13 111 32Z" fill="#ff6d88"/>}
  </svg>
}
