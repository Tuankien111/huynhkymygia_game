import type { Guest, GuestMood } from '../core/customers'

type PortraitProps = { guest: Guest; mood: GuestMood }

const expressions = {
  waiting: {
    brows: 'M-18-8Q-13-11-7-9M7-9Q13-12 18-8',
    eyes: 'M-18 0Q-13-5-6 0Q-12 4-18 0ZM6 0Q12-5 18 0Q12 4 6 0Z',
    gaze: 0,
    mouth: 'M-7 20Q0 24 7 19',
  },
  impatient: {
    brows: 'M-18-10Q-13-10-6-6M6-6Q13-10 18-11',
    eyes: 'M-18-1L-6 1Q-13 5-18-1ZM6 1L18-1Q13 5 6 1Z',
    gaze: 1,
    mouth: 'M-8 21Q-2 18 7 21',
  },
  happy: {
    brows: 'M-18-9Q-13-13-7-11M7-11Q13-14 18-9',
    eyes: 'M-18 1Q-12-6-6 0M6 0Q12-7 18 1',
    gaze: 0,
    mouth: 'M-10 18Q0 23 10 17C7 30-6 31-10 18Z',
  },
  sad: {
    brows: 'M-18-7Q-11-7-6-12M6-12Q11-7 18-7',
    eyes: 'M-18 2Q-12-4-6-1Q-11 5-18 2ZM6-1Q12-4 18 2Q11 5 6-1Z',
    gaze: 1.5,
    mouth: 'M-7 23Q0 16 7 23',
  },
} satisfies Record<GuestMood, { brows: string; eyes: string; gaze: number; mouth: string }>

function Expression({ mood, brow = '#452a28' }: { mood: GuestMood; brow?: string }) {
  const { brows, eyes, gaze, mouth } = expressions[mood]
  const smiling = mood === 'happy'

  return (
    <>
      <path d={brows} fill="none" stroke={brow} strokeWidth="2.4" />
      <path d={eyes} fill={smiling ? 'none' : '#fff1dc'} stroke="#482c29" strokeWidth="1.55" />
      {!smiling && (
        <g fill="#362522">
          <circle cx="-12" cy={gaze} r="2.05" />
          <circle cx="12" cy={gaze} r="2.05" />
          <path d="M-12.7-.8h.1M11.3-.8h.1" transform={`translate(0 ${gaze})`} stroke="#fff4df" strokeWidth="1" />
        </g>
      )}
      <path d={mouth} fill={smiling ? '#753833' : 'none'} stroke="#773c32" strokeWidth="1.8" />
      {smiling && <path d="M-8 19Q0 22 8 18L6 22Q0 24-6 22Z" fill="#fff0d6" />}
    </>
  )
}

function Mai({ mood }: { mood: GuestMood }) {
  return (
    <>
      <path d="M73 25C69 16 75 6 87 5c11-1 20 7 20 17 1 11-7 18-20 17Z" fill="#362a29" stroke="#302221" strokeWidth="2" />
      <path d="M80 21c4-8 11-11 20-7M86 27c6-6 11-6 16-5" fill="none" stroke="#69504a" strokeWidth="2" />
      <path d="M34 80C23 71 26 47 29 35 34 18 52 13 67 14c22 0 36 12 38 32 2 16-3 31-13 36-8 4-48 3-58-2Z" fill="#382b29" stroke="#302221" strokeWidth="2" />
      <path d="M6 128c2-15 8-23 22-28l22-9h28l22 9c14 5 20 13 22 28Z" fill="#267b68" stroke="#194d43" strokeWidth="2" />
      <path d="M8 128c3-14 10-19 22-23l18-7 9 8-12 22ZM96 112l3 16h22c-3-11-8-17-16-21Z" fill="#369683" />
      <path d="M25 128l3-12m74 12-3-12" fill="none" stroke="#1a5c50" strokeWidth="1.6" />
      <path d="M50 81h28l2 14c-4 7-9 12-16 14-7-2-13-7-16-14Z" fill="#edaf8a" stroke="#78463a" strokeWidth="1.7" />
      <path d="M51 86c7 6 17 9 27 5l-1-8H52Z" fill="#c77d60" />
      <path d="m49 92 16 16-7 9-18-20Zm30 0-14 16 8 4 16-15Z" fill="#64ae91" stroke="#1f6354" strokeWidth="1.6" />
      <path d="m65 108-7 9-2 11" fill="none" stroke="#1c5e50" strokeWidth="1.6" />
      <path d="M34 54c-8-2-9 7-6 14 2 4 5 7 10 5m53-19c8-3 10 5 7 13-2 4-5 6-9 6" fill="#e7a27b" stroke="#79453a" strokeWidth="1.7" />
      <path d="M40 34c9-10 34-13 45-3 8 7 8 22 6 34-3 19-14 31-27 31-13 0-26-10-29-27-3-12-2-26 5-35Z" fill="#f3bd95" stroke="#78463a" strokeWidth="1.8" />
      <path d="M81 38c6 9 6 22 3 34-4 12-12 19-21 24 13 1 25-13 28-29 2-11 1-22-4-30Z" fill="#e6a47f" />
      <path d="M36 60c-4-4-5-16-2-23 5-13 17-20 32-20 15 0 27 8 30 21 3 10 0 20-5 24 0-12-4-18-13-25-11 9-25 12-38 11Z" fill="#3a2a29" />
      <path d="M37 42c9-14 26-19 41-16M48 43c10-2 20-7 26-13m7 4c6 4 10 10 11 15" fill="none" stroke="#75534a" strokeWidth="2" />
      <path d="M61 62c-1 4-4 8-2 9 2 1 5 1 7 0" fill="none" stroke="#ae674f" strokeWidth="1.6" />
      <g fill="#d67464" opacity={mood === 'happy' ? 0.65 : 0.37}>
        <ellipse cx="45" cy="71" rx="6.6" ry="3.2" />
        <ellipse cx="82" cy="71" rx="6.1" ry="3" />
      </g>
      <path d="M40 63q-1 1-2 1m49-1 2 1" fill="none" stroke="#af6c53" strokeWidth="1.15" />
      <g transform="translate(63 58)">
        <Expression mood={mood} />
      </g>
      <circle cx="34" cy="74" r="3" fill="#f6cc75" stroke="#966634" strokeWidth="1.25" />
      <circle cx="94" cy="74" r="3" fill="#f6cc75" stroke="#966634" strokeWidth="1.25" />
      <path d="M83 108c1-4 5-3 5 0 4-1 6 3 2 5 2 3-1 6-4 4-2 3-6 1-5-3-4 0-3-5 2-6Z" fill="#edc77d" stroke="#396c52" strokeWidth="1.15" />
      <circle cx="85.5" cy="112.5" r="1.9" fill="#a05c42" />
    </>
  )
}

function Tu({ mood }: { mood: GuestMood }) {
  return (
    <>
      <path d="M6 128c2-13 7-22 20-26l25-11h26l25 11c12 4 18 13 20 26Z" fill="#b87c38" stroke="#704c32" strokeWidth="2" />
      <path d="M8 128c3-11 10-19 21-22l19-7-8 16-2 13Zm85-24 12 5c8 4 13 10 15 19H99Z" fill="#d49647" />
      <path d="M42 97h44l-8 31H49Z" fill="#365e54" stroke="#704c32" strokeWidth="1.6" />
      <path d="M51 84h26l2 13c-5 6-10 10-15 11-6-1-11-5-16-11Z" fill="#db9a6e" stroke="#85513d" strokeWidth="1.7" />
      <path d="M50 88c8 7 18 10 28 6l-1-9H51Z" fill="#b97553" />
      <path d="m50 92 12 14-11 10-13-19Zm28 0-12 14 11 10 13-19Z" fill="#e0a555" stroke="#8a592e" strokeWidth="1.7" />
      <path d="m26 117-2 11m77-11 2 11m-17-8h14" fill="none" stroke="#8b5a31" strokeWidth="1.6" />
      <path d="M34 59c-7-5-11 3-8 11 2 6 7 8 12 6m52-17c7-4 12 3 9 11-2 6-7 8-12 6" fill="#d2926a" stroke="#83513f" strokeWidth="1.7" />
      <path d="M36 37c6-17 17-21 29-21 15 0 28 9 30 23 1 11-1 28-6 41-5 12-14 18-25 18-12 0-23-7-27-19-5-13-5-31-1-42Z" fill="#e7ae80" stroke="#83513f" strokeWidth="1.8" />
      <path d="M85 38c4 10 3 24 0 36-3 11-10 19-21 24 11 0 20-6 25-18 5-12 8-31 5-42Z" fill="#ce8b63" />
      <path d="M34 63c-7-8-8-24-3-35 5-13 18-21 35-21 14 0 23 5 27 13 6 4 9 9 8 18 0 9-3 19-9 24l-1-15c-7-3-10-8-12-14-9 5-24 6-35 2-1 8-5 12-8 15Z" fill="#625657" stroke="#4c4144" strokeWidth="1.8" />
      <path d="M33 33c5-14 21-21 38-21 8 0 14 3 19 7-16-3-31 7-50 12Zm7 4c16 1 28-1 39-8 3 8 8 12 16 15-2-8-5-13-12-17-12-2-22 5-43 10Z" fill="#b8aba1" />
      <path d="M44 24c8-6 18-9 29-8m11 5c6 1 12 6 13 12" fill="none" stroke="#e0d0bc" strokeWidth="1.6" />
      <path d="M54 44q10-2 19 0m-14 4q5-1 10 0M39 72l3 2m46-2-3 2" fill="none" stroke="#af7356" strokeWidth="1.3" />
      <path d="M63 64c0 3-3 7-2 9 1 1 5 1 7-1" fill="none" stroke="#ab654e" strokeWidth="1.65" />
      <path d="M63 74c-6-3-10 1-14 4 5 2 11 1 15-2 5 3 10 4 15 1-5-3-9-6-16-3Z" fill="#837272" />
      <path d="M55 91q8 3 16 0" fill="none" stroke="#b67156" strokeWidth="1.25" />
      <g transform="translate(64 61)">
        <Expression mood={mood} brow="#635456" />
      </g>
      <path d="M42 56q8-2 17 0c4 1 4 5 2 11-1 4-5 5-9 5-6 0-10-2-11-6-1-4-2-8 1-10Zm43 0q-8-2-16 0c-4 1-4 5-2 11 1 4 5 5 9 5 6 0 10-2 11-6 1-4 2-8-2-10ZM62 59q2-2 4 0m-25-1-6-2m52 2 5-2" fill="none" stroke="#53443c" strokeWidth="1.45" />
      <circle cx="64" cy="119" r="1.9" fill="#e3b06c" />
    </>
  )
}

function Minh({ mood }: { mood: GuestMood }) {
  return (
    <>
      <path d="M5 128c3-15 9-22 24-27l22-9h26l22 9c15 5 21 12 24 27Z" fill="#b6453d" stroke="#783830" strokeWidth="2" />
      <path d="M7 128c2-12 9-19 23-23l16-7-10 13-4 17Zm88-24 9 4c8 3 14 11 17 20h-18Z" fill="#ce594a" />
      <path d="M45 97h38l-7 31H52Z" fill="#f0d4a6" stroke="#783830" strokeWidth="1.6" />
      <path d="m43 100 10 8c7 5 15 5 22 0l10-8" fill="none" stroke="#b28f6f" strokeWidth="1.5" />
      <path d="M52 83h24l2 14c-2 7-8 10-14 10-5 0-12-4-15-10Z" fill="#e4a17b" stroke="#82493b" strokeWidth="1.7" />
      <path d="M51 87c7 7 16 10 26 7l-1-10H52Z" fill="#c37c61" />
      <path d="m50 93 1 14 3 21h-9l-8-20 3-9Zm28 0-1 14-3 21h9l8-20-3-9Z" fill="#953b38" stroke="#783830" strokeWidth="1.5" />
      <path d="m28 114-3 14m76-14 3 14m-16-8 9 2" fill="none" stroke="#8c3b34" strokeWidth="1.6" />
      <path d="M36 54c-8-4-12 3-9 10 2 6 5 10 11 9m52-19c8-4 12 3 9 10-2 6-5 10-11 9" fill="#e4a17a" stroke="#82493b" strokeWidth="1.7" />
      <path d="M30 61q4-1 6 5m59-5q-4-1-6 5" fill="none" stroke="#b56b55" strokeWidth="1.4" />
      <path d="M40 31c10-10 37-10 47 1 7 8 7 21 4 35-3 17-13 28-27 30-12-1-25-10-28-26-3-16-4-31 4-40Z" fill="#efb48d" stroke="#82493b" strokeWidth="1.8" />
      <path d="M82 37c6 11 5 22 2 34-4 13-11 20-20 26 14-2 24-13 27-30 3-13 2-25-2-32Z" fill="#d99572" />
      <path d="M35 63c-5-3-7-10-8-20-2-10 3-16 7-22l-4 1c4-7 12-10 20-11l-3-3c10-4 23-4 31 2 10 0 20 8 22 18 3 9-1 28-8 35l-1-13-5-6c-10 1-18-3-22-10-2 6-11 10-17 10l3-7c-7 5-11 14-12 24Z" fill="#332929" stroke="#302423" strokeWidth="1.8" />
      <path d="M31 42c2-10 11-19 24-22-2 4-7 9-9 14 10-7 15-8 22-12 5 8 13 12 23 13-1-9-8-17-19-20-16-5-35 6-41 17Z" fill="#514042" />
      <path d="M40 21c10-7 23-9 34-5m-6 7c6 6 12 8 19 9" fill="none" stroke="#79605a" strokeWidth="1.8" />
      <path d="M63 62c-1 5-4 9-3 10 1 2 5 1 7 0" fill="none" stroke="#ad6852" strokeWidth="1.65" />
      <g fill="#d17763" opacity={mood === 'happy' ? 0.62 : 0.28}>
        <ellipse cx="45" cy="70" rx="6" ry="2.7" />
        <ellipse cx="82" cy="70" rx="6" ry="2.7" />
      </g>
      <g transform="translate(64 58)">
        <Expression mood={mood} />
      </g>
      <path d="M61 88q4 1 7-1" fill="none" stroke="#c8876a" strokeWidth="1.25" />
    </>
  )
}

export function CustomerPortrait({ guest, mood }: PortraitProps) {
  const Portrait = { mai: Mai, tu: Tu, minh: Minh }[guest.id]

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 128 128"
      width="100%"
      height="100%"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block' }}
    >
      <Portrait mood={mood} />
    </svg>
  )
}
