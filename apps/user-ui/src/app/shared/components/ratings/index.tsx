import HalfStar from "apps/user-ui/src/assets/svgs/half-star";
import StarFilled from "apps/user-ui/src/assets/svgs/star-filled";
import StarOutline from "apps/user-ui/src/assets/svgs/star-outline";
import React, { FC } from "react";

type Props = {
  rating: number;
  size?: number;
  className?: string;
};

const Ratings: FC<Props> = ({ rating = 0, size = 16, className = "" }) => {
  const stars = [];
  
  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      // Full star
      stars.push(
        <StarFilled
          key={i}
          width={size}
          height={size}
          className="text-yellow-400 fill-current"
        />
      );
    } else if (i === Math.ceil(rating) && !Number.isInteger(rating)) {
      // Half star
      stars.push(
        <HalfStar
          key={i}
          width={size}
          height={size}
          className="text-yellow-400 fill-current"
        />
      );
    } else {
      // Empty star
      stars.push(
        <StarOutline
          key={i}
          width={size}
          height={size}
          className="text-gray-300 stroke-current"
        />
      );
    }
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {stars}
    </div>
  );
};

export default Ratings;