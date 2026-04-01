const LoadingDots = ({
  size = "medium",
  color = "#3b82f6",
  speed = "normal",
  className = "",
}) => {
  // Size configurations
  const sizes = {
    small: { dotSize: "4px", gap: "2px" },
    medium: { dotSize: "6px", gap: "3px" },
    large: { dotSize: "8px", gap: "4px" },
  };

  // Speed configurations
  const speeds = {
    slow: "1.5s",
    normal: "1s",
    fast: "0.7s",
  };

  const { dotSize, gap } = sizes[size];
  const animationDuration = speeds[speed];

  // Container styles
  const containerStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: gap,
    height: dotSize,
  };

  // Dot styles
  const dotStyle = {
    width: dotSize,
    height: dotSize,
    borderRadius: "50%",
    backgroundColor: color,
    animation: `bounce ${animationDuration} infinite ease-in-out`,
  };

  return (
    <div
      className={className}
      style={containerStyle}
      role="status"
      aria-label="Loading"
    >
      {/* Dot 1 */}
      <span
        style={{
          ...dotStyle,
          animationDelay: "0s",
        }}
      />

      {/* Dot 2 */}
      <span
        style={{
          ...dotStyle,
          animationDelay: `${parseFloat(animationDuration) * 0.16}s`,
        }}
      />

      {/* Dot 3 */}
      <span
        style={{
          ...dotStyle,
          animationDelay: `${parseFloat(animationDuration) * 0.32}s`,
        }}
      />

      {/* Embedded CSS for animations */}
      <style>
        {`
          @keyframes bounce {
            0%, 80%, 100% {
              opacity: 0.3;
              transform: scale(0.8);
            }
            40% {
              opacity: 1;
              transform: scale(1);
            }
          }
          
          /* Smooth animation performance */
          [style*="animation: bounce"] {
            transform: translateZ(0);
          }
          
          /* Reduced motion support */
          @media (prefers-reduced-motion: reduce) {
            [style*="animation: bounce"] {
              animation: none !important;
            }
            
            [style*="animation-delay: 0s"] {
              opacity: 0.6;
            }
            
            [style*="animation-delay: 0.16s"] {
              opacity: 0.8;
            }
            
            [style*="animation-delay: 0.32s"] {
              opacity: 1;
            }
          }
        `}
      </style>
    </div>
  );
};

export default LoadingDots;
