import struct,zlib,sys
def i(n):return struct.pack('>I',n)
def chunk(k,v):return i(len(v))+k+v+i(zlib.crc32(k+v))
v=b''.join(b'\0'+sys.stdin.buffer.read(3300) for _ in range(700))
assert len(v)==3301*700
sys.stdout.buffer.write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',i(1100)+i(700)+bytes([8,2,0,0,0]))+chunk(b'IDAT',zlib.compress(v))+chunk(b'IEND',b''))
