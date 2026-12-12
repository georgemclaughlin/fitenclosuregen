/** Exploded isometric view of the base, PCB and lid. */
export function EnclosureSketch() {
  return (
    <svg viewBox="0 0 320 250" fill="none" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <g stroke="#6a839b" strokeDasharray="3 5">
        <path d="M27 62v100M143 109v100M292 66v100M175 15v100" />
      </g>
      <g stroke="#ffbf70" strokeWidth="1.6">
        <path fill="#50392b" d="M27 159l148-48 117 52v28l-149 49-116-53z" />
        <path fill="#352a27" d="M143 211l149-48v28l-149 49z" />
        <path fill="#76523a" fillRule="evenodd" d="M27 159l148-48 117 52-149 48z M43 160l132-42 101 45-133 42z" />
        <path d="M143 211v29m-100-80v13l100 45 133-43v-12" opacity=".55" />
        <path fill="#171e28" d="M178 211l33-11v11l-33 11z" />
      </g>
      <g stroke="#75e1cd" strokeWidth="1.5">
        <path fill="#19453f" d="M46 117l129-42 99 44v5l-130 43-98-44z" />
        <path fill="#235c54" d="M46 117l129-42 99 44-130 43z" />
        <path fill="#15272d" d="M113 114l57-18 39 17-57 19z" />
        <path d="M99 114l-19 6m26 0-12 4m20 0-12 4m20 0-12 4m20 0-12 4m20 0-12 4m46-8 21-7 17 7m-30-36 15-5m-7 9 13-5m-4 9 14-5m-6 8 15-5" />
        {[[68,117],[174,84],[251,119],[144,153]].map(([x,y]) =>
          <ellipse key={x} cx={x} cy={y} rx="6" ry="2.7" fill="#101b20" />)}
      </g>
      <g stroke="#ffbf70" strokeWidth="1.6">
        <path fill="#624632" d="M27 58l148-48 117 52v14l-149 48-116-52z" />
        <path fill="#392d26" d="M143 110l149-48v14l-149 48z" />
        <path fill="#79553a" d="M27 58l148-48 117 52-149 48z" />
        <path d="M127 55l28 12m-17-16 28 12m-17-16 28 12m-17-16 28 12m-17-16 28 12" strokeWidth="3" />
      </g>
    </svg>
  );
}
