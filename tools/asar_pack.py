"""Minimal asar packer matching electron-builder's layout (sorted entries, SHA256 integrity, 4 MiB blocks)."""
import hashlib, json, os, struct, sys
BLOCK = 4 * 1024 * 1024
def pack(src, dst):
    blobs = []; offset = 0
    def walk(d):
        nonlocal offset
        node = {}
        for name in sorted(os.listdir(d)):
            p = os.path.join(d, name)
            if os.path.isdir(p): node[name] = {"files": walk(p)}; continue
            data = open(p, 'rb').read()
            node[name] = {"size": len(data), "offset": str(offset), "integrity": {"algorithm": "SHA256", "hash": hashlib.sha256(data).hexdigest(), "blockSize": BLOCK, "blocks": [hashlib.sha256(data[i:i + BLOCK]).hexdigest() for i in range(0, max(len(data), 1), BLOCK)]}}
            blobs.append(data); offset += len(data)
        return node
    header = json.dumps({"files": walk(src)}, separators=(',', ':'), ensure_ascii=False).encode()
    padded = header + b'\0' * ((4 - len(header) % 4) % 4)
    pickle = struct.pack('<II', len(padded) + 4, len(header)) + padded
    with open(dst, 'wb') as f:
        f.write(struct.pack('<II', 4, len(pickle)) + pickle)
        for b in blobs: f.write(b)
if __name__ == '__main__': pack(sys.argv[1], sys.argv[2])
