import { useEffect, useRef, useState } from "react";

/** Have a look before you send it. It was made on this phone, and it's still only here. */
export function ClipBox({ clip, label, onSend, onClose }: { clip: File; label: string; onSend: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), [src, setSrc] = useState("");
  useEffect(() => { const at = URL.createObjectURL(clip); setSrc(at); return () => URL.revokeObjectURL(at); }, [clip]);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="clipbox" aria-label="Your clip" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div>
        {src && <video src={src} controls autoPlay playsInline aria-label="How it ended, about twelve seconds, with captions" />}
        <p>Your voice isn’t in it. It’s only on this device till you send it.</p>
        <div className="share"><button type="button" className="btn bold" onClick={onSend}>{label}</button><button type="button" className="btn" onClick={() => box.current?.close()}>Close</button></div>
      </div>
    </dialog>
  );
}
