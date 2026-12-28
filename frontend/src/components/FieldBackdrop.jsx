import React from 'react';

export default function FieldBackdrop() {
  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none select-none bg-[#F6F8F6]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 8%, rgba(21,128,61,0.045), transparent 42%), radial-gradient(circle at 90% 15%, rgba(2,132,199,0.035), transparent 40%)',
        }}
      />
    </div>
  );
}
