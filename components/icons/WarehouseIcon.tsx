
import React from 'react';

const WarehouseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M22 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2"></path>
        <path d="M22 8v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8"></path>
        <path d="M15 12v6"></path>
        <path d="M12 12v6"></path>
        <path d="M9 12v6"></path>
        <path d="M2 8h20"></path>
        <path d="M16 4h-8"></path>
    </svg>
);

export default WarehouseIcon;
