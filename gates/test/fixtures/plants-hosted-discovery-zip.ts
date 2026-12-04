import { crc32, deflateRawSync } from "node:zlib";

interface ArchiveOptions {
  readonly name?: string;
  readonly method?: 0 | 8;
  readonly descriptor?: boolean;
  readonly declaredExpanded?: number;
  readonly trailingDeflate?: boolean;
}

export function discoveryZip(contents: Buffer, options: ArchiveOptions = {}) {
  const name = Buffer.from(options.name ?? "discovery.json");
  const method = options.method ?? 8;
  const flags = options.descriptor ? 8 : 0;
  const encoded = method === 0 ? contents : deflateRawSync(contents);
  const compressed = options.trailingDeflate ? Buffer.concat([encoded, Buffer.from("trailing")]) : encoded;
  const checksum = crc32(contents);
  const expanded = options.declaredExpanded ?? contents.length;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x0403_4b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(flags, 6);
  local.writeUInt16LE(method, 8);
  local.writeUInt16LE(name.length, 26);
  const descriptor = Buffer.alloc(options.descriptor ? 16 : 0);
  if (options.descriptor) {
    descriptor.writeUInt32LE(0x0807_4b50);
    descriptor.writeUInt32LE(checksum, 4);
    descriptor.writeUInt32LE(compressed.length, 8);
    descriptor.writeUInt32LE(expanded, 12);
  } else {
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(expanded, 22);
  }
  const data = Buffer.concat([local, name, compressed, descriptor]);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x0201_4b50);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(flags, 8);
  central.writeUInt16LE(method, 10);
  central.writeUInt32LE(checksum, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(expanded, 24);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x0605_4b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(data.length, 16);
  return Buffer.concat([data, central, name, end]);
}
