import React, { useEffect, useRef, useState } from 'react';

export default function WebsitePreviewFrame({ src, mobile, lazy = false, sandbox, responsive = false, iframeRef }) {
  const [width, setWidth] = useState(0);
  const frame = useRef(null);

  useEffect(() => {
    const node = frame.current;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    setWidth(node.clientWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const viewport = mobile ? Math.min(width || 390, 390) : 1280;
  const scale = mobile || responsive ? 1 : Math.min(1, (width || viewport) / viewport);
  const style = {
    width: responsive && !mobile ? '100%' : viewport,
    height: `${100 / scale}%`,
    transform: scale < 1 ? `scale(${scale})` : undefined,
  };

  return (
    <span ref={frame} className="website-builder-frame" data-mobile={mobile}>
      <iframe ref={iframeRef} loading={lazy ? 'lazy' : 'eager'} key={`${src}:${mobile}`} title={mobile ? 'Mobile website preview' : 'Desktop website preview'}
        src={src} sandbox={sandbox} style={style} />
    </span>
  );
}
