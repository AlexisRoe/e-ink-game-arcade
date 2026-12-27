/** A star, filled for a favourite and otherwise only an outline. */
export function Star({ isFilled }: { isFilled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12,2.5l2.9,6.2l6.8,0.8l-5,4.7l1.3,6.8l-6,-3.4l-6,3.4l1.3,-6.8l-5,-4.7l6.8,-0.8z"
        fill={isFilled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
