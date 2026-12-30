"use client";

import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Dialog, errorText } from "@/components/admin/ui";
import { uploadPhoto } from "@/lib/uploadPhoto";

// Uploaded photos allow this. Photos that came with the website are on the same address.
function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This photo could not be opened for cropping."));
    image.src = src;
  });
}

// Crops to the 3:4 shape of the product cards. The old photo stays in the media library.
export default function CropPhoto({ url, onClose, onDone }: { url: string; onClose: () => void; onDone: (url: string) => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function finish() {
    if (!area) return;
    setBusy(true); setProblem("");
    try {
      const image = await loadImage(url);
      const canvas = document.createElement("canvas");
      canvas.width = area.width; canvas.height = area.height;
      canvas.getContext("2d")?.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height);
      // PNG keeps a see-through background. The upload makes it small again.
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("This photo could not be cropped.");
      onDone(await uploadPhoto(new File([blob], "cropped.png", { type: "image/png" })));
    } catch (error) { setProblem(errorText(error)); setBusy(false); }
  }

  return <Dialog title="Crop photo" onClose={onClose} footer={<><button type="button" className="ad-btn ad-btn--line" onClick={onClose}>Cancel</button>
    <button type="button" className="ad-btn" disabled={busy || !area} onClick={() => void finish()}>{busy ? "Saving photo" : "Use this crop"}</button></>}>
    <div className="ad-crop"><Cropper image={url} crop={crop} zoom={zoom} aspect={3 / 4} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} /></div>
    <label className="ad-field" style={{ marginTop: 14 }}>Zoom<input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
    {problem ? <p role="alert" style={{ color: "#9c1c1c" }}>{problem}</p> : null}
  </Dialog>;
}
