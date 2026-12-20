import { useEffect, useRef, useState, type DragEvent } from "react";
import { Camera, ImagePlus, Star, X } from "lucide-react";

import { ConfirmAction } from "@/components/feedback/confirm-action";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function MediaUploader({
  photos,
  onChange,
  onFilesChange,
  error,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  onFilesChange?: (files: File[]) => void;
  error?: string | undefined;
}) {
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const urlToFileRef = useRef<Map<string, File>>(new Map());

  useEffect(() => {
    const urlMap = urlToFileRef.current;
    return () => {
      for (const url of urlMap.keys()) {
        URL.revokeObjectURL?.(url);
      }
      urlMap.clear();
    };
  }, []);

  function syncFiles(nextPhotos: string[]) {
    const nextFiles: File[] = [];
    for (const url of nextPhotos) {
      const file = urlToFileRef.current.get(url);
      if (file) nextFiles.push(file);
    }
    onFilesChange?.(nextFiles);
  }

  function addFiles(inputFiles: File[]) {
    if (!inputFiles.length) return;
    if (photos.length + inputFiles.length > MAX_PHOTOS) {
      setMessage("You can add up to five photos.");
      return;
    }
    const invalid = inputFiles.find((file) => !TYPES.includes(file.type) || file.size > MAX_BYTES);
    if (invalid) {
      setMessage("Choose JPEG, PNG, or WebP images under 5 MB each.");
      return;
    }
    setMessage("");
    const newUrls = inputFiles.map((file) => {
      const url = URL.createObjectURL(file);
      urlToFileRef.current.set(url, file);
      return url;
    });
    const nextPhotos = [...photos, ...newUrls];
    syncFiles(nextPhotos);
    onChange(nextPhotos);
  }

  function setAsCover(index: number) {
    if (index === 0) return;
    const nextPhotos = [photos[index]!, ...photos.filter((_, i) => i !== index)];
    syncFiles(nextPhotos);
    onChange(nextPhotos);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition sm:p-6 ${
          dragging
            ? "border-primary bg-accent text-accent-foreground"
            : "border-primary/50 bg-card text-card-foreground"
        }`}
      >
        <label
          htmlFor="listing-photos"
          className="flex w-full cursor-pointer flex-col items-center gap-1 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2"
        >
          <ImagePlus aria-hidden="true" className="text-primary" size={28} />
          <span className="font-semibold">Photos (up to 5)</span>
          <span className="text-xs font-normal text-muted-foreground">
            Add from your camera or gallery · JPEG, PNG or WebP · max 5 MB · {photos.length}/
            {MAX_PHOTOS} added
          </span>
          <input
            ref={inputRef}
            id="listing-photos"
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </label>
        <div className="flex w-full flex-wrap justify-center gap-2 sm:w-auto">
          <button
            type="button"
            disabled={photos.length >= MAX_PHOTOS}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-input bg-background px-4 text-sm font-semibold text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <ImagePlus size={16} aria-hidden="true" />
            Choose photos
          </button>
          <button
            type="button"
            disabled={photos.length >= MAX_PHOTOS}
            onClick={() => cameraRef.current?.click()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <Camera size={16} aria-hidden="true" />
            Take photo
          </button>
          <input
            ref={cameraRef}
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            aria-label="Take a listing photo"
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>
      </div>
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
          {photos.map((photo, index) => (
            <li className="relative aspect-square" key={`${photo}-${index}`}>
              <img
                className="h-full w-full rounded-xl border object-cover"
                src={photo}
                alt={`Selected photo ${index + 1}`}
              />
              {index === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  aria-label={`Set photo ${index + 1} as cover`}
                  onClick={() => setAsCover(index)}
                  className="absolute bottom-1 left-1 inline-flex min-h-7 items-center gap-1 rounded-full bg-background/90 px-2 text-[10px] font-semibold text-foreground shadow hover:bg-background"
                >
                  <Star size={11} aria-hidden="true" />
                  Cover
                </button>
              )}
              <ConfirmAction
                description={`Remove photo ${index + 1} from this listing?`}
                confirmLabel="Remove photo"
                onConfirm={() => {
                  const removed = photos[index];
                  if (removed && urlToFileRef.current.has(removed)) {
                    URL.revokeObjectURL?.(removed);
                    urlToFileRef.current.delete(removed);
                  }
                  const nextPhotos = photos.filter((_, i) => i !== index);
                  syncFiles(nextPhotos);
                  onChange(nextPhotos);
                }}
              >
                <button
                  type="button"
                  aria-label={`Remove photo ${index + 1}`}
                  className="absolute right-1 top-1 grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-border bg-background/95 text-foreground shadow hover:bg-destructive hover:text-destructive-foreground sm:h-7 sm:w-7"
                >
                  <X aria-hidden="true" size={15} />
                </button>
              </ConfirmAction>
            </li>
          ))}
        </ul>
      )}
      {(message || error) && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {message || error}
        </p>
      )}
    </div>
  );
}
