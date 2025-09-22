import React from 'react';

const HandshakeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="m11 17 2 2a1 1 0 1 0 3-3"/>
        <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.5-3.5a1 1 0 0 0-3 3"/>
        <path d="M2 16l6 6"/>
        <path d="M7 11l6 6"/>
        <path d="M12.5 6.5a1 1 0 1 0-3 3l8.5 8.5a1 1 0 1 0 3-3Z"/>
    </svg>
);

export default HandshakeIcon;
