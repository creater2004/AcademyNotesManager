import React from 'react';
// Use as an overlay within a viewer. This is a deterrent, not screenshot protection.
export default function Watermark({name,email}) {
  return <div className="watermark" aria-hidden="true">{`${name} · ${email}`}</div>;
}
