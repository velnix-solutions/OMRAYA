import React from 'react';

interface SkeletonShimmerProps {
  className?: string;
  count?: number;
  itemClassName?: string;
}

export const SkeletonShimmer: React.FC<SkeletonShimmerProps> = ({
  className = '',
  count = 1,
  itemClassName = 'h-16 rounded-lg',
}) => {
  if (count <= 1) {
    return <div className={`omraya-shimmer ${className || itemClassName}`} aria-hidden="true" />;
  }

  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`omraya-shimmer ${itemClassName}`} />
      ))}
    </div>
  );
};
