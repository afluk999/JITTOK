import { buildShape } from "@/lib/clothesShape";

self.onmessage = ({ data: { id, input } }: MessageEvent<{ id: number; input: Parameters<typeof buildShape> }>) => {
  self.postMessage({ id, shape: buildShape(...input) });
};
