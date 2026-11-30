"""Current executable container fixtures for bounded Android asset policy tests."""
import struct


ZX_VERSION = 30
PORTABLE_LIR = 1
MODULE_LINKAGE = 2
INTERFACE_KIND = 0x80000003


def asset_bundle(assets, module_linkage=False):
    """Frame bounded policy fixtures in the current executable ZX 30 layout."""
    def text(data):
        return struct.pack('<I', len(data)) + data
    asset_bytes = struct.pack('<I', len(assets)) + b''.join(
        text(name.encode()) + text(data) for name, data in sorted(assets.items()))
    manifest = struct.pack('<8I', 1, 3, 0, 0, 0, len(assets), 0, 0) + bytes(96)
    sections = [(1, manifest), (2, b'program'), (3, asset_bytes)]
    if module_linkage:
        # The SDK couples a multi-file app's linkage section to its interface
        # section, and only the portable-LIR feature set admits them.
        sections += [(5, b'linkage'), (INTERFACE_KIND, b'interface')]
    payload = bytearray(64 + len(sections) * 32)
    for index, (kind, section) in enumerate(sections):
        payload.extend(bytes(-len(payload) % 8))
        struct.pack_into('<2I2Q2I', payload, 64 + index * 32, kind,
                         0 if kind >= 0x80000000 else 1, len(payload), len(section), 8, 0)
        payload.extend(section)
    struct.pack_into('<4I2Q2I2Q2I', payload, 0, 0x585a, ZX_VERSION, 64, 32,
                     PORTABLE_LIR | (MODULE_LINKAGE if module_linkage else 0), 0,
                     len(sections), 0, len(payload), 64, 1, 0)
    return bytes(payload)
