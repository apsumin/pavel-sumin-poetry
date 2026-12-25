export default function Monogram({
  size = 96,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Павел Сумин"
      className={className}
    >
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <circle
        cx="50"
        cy="50"
        r="42"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="0.75"
      />
      <text
        x="50"
        y="55"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="'PT Serif', Georgia, serif"
        fontSize="34"
        fill="currentColor"
        letterSpacing="1"
      >
        ПС
      </text>
    </svg>
  );
}
