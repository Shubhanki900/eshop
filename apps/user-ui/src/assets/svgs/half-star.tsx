import React from "react";

const HalfStar: React.FC<React.SVGProps<SVGSVGElement>> = (props) => {
  const uniqueId = `halfStarGradient-${Math.random().toString(36).substr(2, 9)}`;
  
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <defs>
        <linearGradient id={uniqueId}>
          <stop offset="50%" stopColor="currentColor" />
          <stop offset="50%" stopColor="transparent" />
        </linearGradient>
      </defs>
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill={`url(#${uniqueId})`}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
};

export default HalfStar;