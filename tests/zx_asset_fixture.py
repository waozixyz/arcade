"""Current executable container fixtures for bounded Android asset policy tests."""
import struct


def asset_bundle(assets):
    """Frame bounded policy fixtures in the current executable ZX 29 layout."""
    def text(data):
        return struct.pack('<I', len(data)) + data
    asset_bytes = struct.pack('<I', len(assets)) + b''.join(
        text(name.encode()) + text(data) for name, data in sorted(assets.items()))
    manifest = struct.pack('<8I', 1, 3, 0, 0, 0, len(assets), 0, 0) + bytes(96)
    sections = (manifest, b'program', asset_bytes)
    payload = bytearray(64 + 3 * 32)
    for index, section in enumerate(sections):
        payload.extend(bytes(-len(payload) % 8))
        struct.pack_into('<2I2Q2I', payload, 64 + index * 32, index + 1, 1,
                         len(payload), len(section), 8, 0)
        payload.extend(section)
    struct.pack_into('<4I2Q2I2Q2I', payload, 0, 0x585a, 29, 64, 32, 1, 0,
                     3, 0, len(payload), 64, 1, 0)
    return bytes(payload)
