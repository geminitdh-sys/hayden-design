import { buildPortraitCloud } from "./buildPortraitCloud";
import { refinePortraitDetails } from "./refinePortraitDetails";
import type { PortraitMesh, PortraitWorkerResult } from "./types";

// Keep the DOM-facing client separate so termination cancels expensive sampling.
self.onmessage = (event: MessageEvent<PortraitMesh>) => {
  try {
    const cloud = buildPortraitCloud(event.data);
    refinePortraitDetails(cloud);
    const message: PortraitWorkerResult = { type: "ready", cloud };
    self.postMessage(message, {
      transfer: [cloud.positions.buffer, cloud.normals.buffer, cloud.parts.buffer,
        cloud.random.buffer, cloud.shade.buffer, cloud.frameAccent.buffer],
    });
  } catch (error) {
    const message: PortraitWorkerResult = {
      type: "error",
      message: error instanceof Error ? error.message : "The portrait could not be sampled.",
    };
    self.postMessage(message);
  }
};
