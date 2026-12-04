import { describe, expect, it } from "vitest";
import { decodeHostedPlantDiscoveryArchive } from "../lib/plants-hosted-transfer.ts";
import { discoveryZip } from "./fixtures/plants-hosted-discovery-zip.ts";

const receipt = { caseId: "axe/pass-basic", complete: true, storyIds: ["sample"] };
const json = Buffer.from(JSON.stringify(receipt));

describe("Plants discovery ZIP data", () => {
  it.each([{ method: 0 as const }, { method: 8 as const }, { descriptor: true }])("reads one exact JSON member with %j", async (options) => {
    expect(await decodeHostedPlantDiscoveryArchive(discoveryZip(json, options))).toEqual(receipt);
  });

  it.each(["../discovery.json", "elsewhere/discovery.json", "discovery.js"])("does not accept an alternate member name %s", async (name) => {
    await expect(decodeHostedPlantDiscoveryArchive(discoveryZip(json, { name }))).rejects.toThrow();
  });

  it("rejects extra members and mismatched local names", async () => {
    const extra = discoveryZip(json);
    extra.writeUInt16LE(2, extra.length - 14);
    extra.writeUInt16LE(2, extra.length - 12);
    const alteredName = discoveryZip(json);
    alteredName[30] = "z".charCodeAt(0);
    await expect(decodeHostedPlantDiscoveryArchive(extra)).rejects.toThrow();
    await expect(decodeHostedPlantDiscoveryArchive(alteredName)).rejects.toThrow();
  });

  it("rejects symlinks, invalid checksums and bytes after a valid deflate stream", async () => {
    const symlink = discoveryZip(json);
    const directoryOffset = symlink.readUInt32LE(symlink.length - 6);
    symlink.writeUInt32LE(0o120777 << 16 >>> 0, directoryOffset + 38);
    const checksum = discoveryZip(json, { method: 0 });
    checksum[30 + "discovery.json".length] = 0;
    await expect(decodeHostedPlantDiscoveryArchive(symlink)).rejects.toThrow();
    await expect(decodeHostedPlantDiscoveryArchive(checksum)).rejects.toThrow();
    await expect(decodeHostedPlantDiscoveryArchive(discoveryZip(json, { trailingDeflate: true }))).rejects.toThrow();
  });

  it("rejects compressed and expanded bounds, including an understated deflate output length", async () => {
    await expect(decodeHostedPlantDiscoveryArchive(Buffer.alloc(4 * 1024 * 1024 + 1))).rejects.toThrow();
    await expect(decodeHostedPlantDiscoveryArchive(discoveryZip(json, { declaredExpanded: 8 * 1024 * 1024 + 1 }))).rejects.toThrow();
    await expect(decodeHostedPlantDiscoveryArchive(discoveryZip(json, { declaredExpanded: 1 }))).rejects.toThrow();
  });

  it("parses strict UTF-8 data and rejects non-JSON, invalid UTF-8 and non-object JSON", async () => {
    for (const invalid of [Buffer.from("const value = 1;"), Buffer.from([0x22, 0xff, 0x22]), Buffer.from("[1,2]")]) {
      await expect(decodeHostedPlantDiscoveryArchive(discoveryZip(invalid))).rejects.toThrow();
    }
  });
});
