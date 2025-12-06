import React from 'react';

interface NumberBallProps {
  number: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  highlight?: boolean;
  group?: string; // Used for color coding
}

const NumberBall: React.FC<NumberBallProps> = ({ number, size = 'md', highlight = false, group }) => {
  let sizeClasses = "w-12 h-12 text-lg";
  if (size === 'sm') sizeClasses = "w-10 h-10 text-base";
  if (size === 'lg') sizeClasses = "w-24 h-24 text-4xl";
  if (size === 'xl') sizeClasses = "w-48 h-48 text-8xl shadow-2xl";

  // Determine color based on group if provided, else default
  let colorClasses = "bg-white text-slate-700 border-slate-200";
  
  if (highlight) {
    if (group === 'Boy') colorClasses = "bg-blue-500 text-white border-blue-600 shadow-blue-300";
    else if (group === 'Girl') colorClasses = "bg-pink-500 text-white border-pink-600 shadow-pink-300";
    else if (group === 'Odd') colorClasses = "bg-amber-400 text-white border-amber-500 shadow-amber-200";
    else if (group === 'Even') colorClasses = "bg-purple-500 text-white border-purple-600 shadow-purple-300";
    else colorClasses = "bg-indigo-600 text-white border-indigo-700 shadow-indigo-300";
  } else {
    // History coloring
    if (group === 'Boy') colorClasses = "bg-blue-100 text-blue-700 border-blue-200";
    else if (group === 'Girl') colorClasses = "bg-pink-100 text-pink-700 border-pink-200";
    else if (group === 'Odd') colorClasses = "bg-amber-100 text-amber-700 border-amber-200";
    else if (group === 'Even') colorClasses = "bg-purple-100 text-purple-700 border-purple-200";
  }

  return (
    <div className={`
      rounded-full flex items-center justify-center font-black border-b-4 
      transition-all transform duration-300 select-none
      ${sizeClasses} ${colorClasses}
      ${highlight ? 'scale-110' : ''}
    `}>
      {number}
    </div>
  );
};

export default NumberBall;