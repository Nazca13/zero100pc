"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import styles from "./ui.module.css";

// Drag-and-drop file target that also works by click or keyboard.
export default function Dropzone({ accept = "image/*", onFile, title, hint, children, compact = false }) {
  const ref = useRef(null);
  const [over, setOver] = useState(false);

  function take(files) {
    const f = files?.[0];
    if (f) onFile(f);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`${styles.drop} ${compact ? styles.dropCompact : ""}`}
      data-over={over || undefined}
      onClick={() => ref.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), ref.current?.click())}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
    >
      {children || <Upload size={20} strokeWidth={1.75} aria-hidden="true" />}
      <span className={styles.dropText}>
        <strong>{over ? "Lepaskan untuk mengunggah" : title}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
