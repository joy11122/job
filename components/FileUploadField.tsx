"use client";

import { useRef, useState } from "react";

interface Props {
  type: "cv" | "photo" | "logo";
  label: string;
  accept: string;
  currentUrl: string | null;
  onUploaded: (url: string) => void;
}

export default function FileUploadField({ type, label, accept, currentUrl, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isImage = type === "photo" || type === "logo";

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("type", type);
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Upload failed. Try again.");
        return;
      }
      onUploaded(data.url);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="block text-sm font-medium mb-1.5">{label}</span>

      {currentUrl &&
        (isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentUrl}
            alt={label}
            className="w-16 h-16 rounded-xl object-cover border mb-2"
            style={{ borderColor: "var(--line)" }}
          />
        ) : (
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-sm underline mb-2"
          >
            View current file
          </a>
        ))}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        disabled={uploading}
        className="block w-full text-sm"
      />
      {uploading && <p className="text-xs text-neutral-500 mt-1">Uploading…</p>}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}
