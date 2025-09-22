
import React from 'react';

const SitemapIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <rect x="3" y="3" width="6" height="6" rx="1"></rect>
        <rect x="15" y="3" width="6" height="6" rx="1"></rect>
        <rect x="3" y="15" width="6" height="6" rx="1"></rect>
        <path d="M11 5.5h2"></path>
        <path d="M5.5 11v2"></path>
        <path d="M11 16.5h2"></path>
        <path d="M16.5 11v2"></path>
        <path d="M11 11h2v2h-2z"></path>
    </svg>
);

export default SitemapIcon;
