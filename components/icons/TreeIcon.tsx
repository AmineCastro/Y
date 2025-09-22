
import React from 'react';

const TreeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M12 22v-8"></path>
        <path d="M20 22v-8"></path>
        <path d="M4 22v-8"></path>
        <path d="M12 14a8 8 0 0 0-8-8c0-2.209 1.791-4 4-4s4 1.791 4 4c0-2.209 1.791-4 4-4s4 1.791 4 4a8 8 0 0 0-8 8z"></path>
    </svg>
);

export default TreeIcon;
