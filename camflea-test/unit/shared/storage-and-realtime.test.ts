import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  uploadToSignedUrl: vi.fn(),
  channelOn: vi.fn(),
  channelSubscribe: vi.fn(),
  removeChannel: vi.fn(),
  channel: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke: mocks.invoke },
    storage: {
      from: () => ({ uploadToSignedUrl: mocks.uploadToSignedUrl }),
    },
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
  },
}));

import {
  discardUploads,
  resolvePhotoUrls,
  signedUrls,
  uploadListingPhotos,
} from "@/shared/api/storage";
import { subscribeToTables } from "@/shared/api/realtime";

describe("shared/api/storage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.invoke.mockReset();
    mocks.uploadToSignedUrl.mockReset();
  });

  it("returns empty object without calling Edge Function for empty paths", async () => {
    expect(await signedUrls([])).toEqual({});
    expect(mocks.invoke).not.toHaveBeenCalled();
  });

  it("resolves mixed absolute URLs and storage paths in batches of 50 preserving order", async () => {
    const storagePaths = Array.from({ length: 101 }, (_, i) => `item-${i}.jpg`);
    const photos = ["https://cdn.example.com/a.jpg", ...storagePaths, ""];

    mocks.invoke.mockImplementation(async (_name: string, opts: { body: { paths: string[] } }) => ({
      data: Object.fromEntries(opts.body.paths.map((p) => [p, `signed/${p}`])),
      error: null,
    }));

    const resolved = await resolvePhotoUrls(photos);

    expect(mocks.invoke).toHaveBeenCalledTimes(3);
    expect(mocks.invoke.mock.calls.map((c) => c[1].body.paths.length)).toEqual([50, 50, 1]);
    expect(resolved[0]).toBe("https://cdn.example.com/a.jpg");
    expect(resolved.slice(1, 102)).toEqual(storagePaths.map((p) => `signed/${p}`));
    expect(resolved[102]).toBeNull();
  });

  it("uploads listing photos via signed URLs and discards uploads on failure", async () => {
    mocks.invoke.mockResolvedValueOnce({
      data: {
        uploads: [
          { path: "u1/a.png", token: "t1" },
          { path: "u1/b.png", token: "t2" },
        ],
      },
      error: null,
    });
    mocks.uploadToSignedUrl
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: new Error("upload failed") });
    mocks.invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });

    const files = [
      new File(["a"], "a.png", { type: "image/png" }),
      new File(["b"], "b.png", { type: "image/png" }),
    ];

    await expect(uploadListingPhotos("listing-1", files)).rejects.toThrow("upload failed");
    expect(mocks.invoke).toHaveBeenLastCalledWith("storage-remove-uploads", {
      method: "POST",
      body: { paths: ["u1/a.png", "u1/b.png"] },
    });
  });

  it("skips discardUploads when paths list is empty", async () => {
    await discardUploads([]);
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
});

describe("shared/api/realtime", () => {
  it("subscribes to each table and removes channel on unsubscribe", () => {
    const channelObj = {
      on: mocks.channelOn,
      subscribe: mocks.channelSubscribe,
    };
    mocks.channelOn.mockReturnValue(channelObj);
    mocks.channel.mockReturnValue(channelObj);
    mocks.removeChannel.mockResolvedValue(undefined);

    const onChange = vi.fn();
    const unsubscribe = subscribeToTables("camflea-u1", ["t1", "t2"], onChange);

    expect(mocks.channel).toHaveBeenCalledWith("camflea-u1");
    expect(mocks.channelOn).toHaveBeenCalledTimes(2);
    expect(mocks.channelSubscribe).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(mocks.removeChannel).toHaveBeenCalledWith(channelObj);
  });
});
