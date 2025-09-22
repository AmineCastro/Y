import React from 'react';

const TDCIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <rect x="3" y="3" width="6" height="6" rx="1"></rect>
        <rect x="15" y="3" width="6" height="6" rx="1"></rect>
        <rect x="3" y="15" width="6" height="6" rx="1"></rect>
        <path d="M17 15v4a2 2 0 0 1-2 2H9"></path>
        <path d="m13 15-3 3 3 3"></path>
    </svg>
);
export default TDCIcon;
