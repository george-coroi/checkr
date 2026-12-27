# Keeps this program from ever taking the PC down with it.
import ctypes,threading,time,os
from ctypes import wintypes as w
k=ctypes.WinDLL('kernel32',use_last_error=True)
class Basic(ctypes.Structure): _fields_=[('a',ctypes.c_int64),('b',ctypes.c_int64),('LimitFlags',w.DWORD),('c',ctypes.c_size_t),('d',ctypes.c_size_t),('e',w.DWORD),('f',ctypes.c_size_t),('g',w.DWORD),('h',w.DWORD)]
class Ext(ctypes.Structure): _fields_=[('B',Basic),('io',ctypes.c_uint64*6),('ProcessMemoryLimit',ctypes.c_size_t),('JobMemoryLimit',ctypes.c_size_t),('p',ctypes.c_size_t),('q',ctypes.c_size_t)]
class Mem(ctypes.Structure): _fields_=[('n',w.DWORD),('load',w.DWORD)]+[(x,ctypes.c_uint64) for x in('tp','ap','tc','ac','tv','av','ax')]
def free():
    m=Mem();m.n=ctypes.sizeof(m);k.GlobalMemoryStatusEx(ctypes.byref(m));return m.ap/2**30,m.ac/2**30
def on(limit_gb,floor_gb=4.):
    k.SetPriorityClass.argtypes=[w.HANDLE,w.DWORD];assert k.SetPriorityClass(w.HANDLE(-1),0x40)
    k.CreateJobObjectW.restype=w.HANDLE;j=k.CreateJobObjectW(None,None);e=Ext();e.B.LimitFlags=0x100;e.ProcessMemoryLimit=int(limit_gb*2**30)
    k.SetInformationJobObject.argtypes=[w.HANDLE,ctypes.c_int,ctypes.c_void_p,w.DWORD];k.AssignProcessToJobObject.argtypes=[w.HANDLE,w.HANDLE]
    assert k.SetInformationJobObject(j,9,ctypes.byref(e),ctypes.sizeof(e)),ctypes.get_last_error();assert k.AssignProcessToJobObject(j,w.HANDLE(-1)),ctypes.get_last_error()
    def watch():
        while True:
            ram,commit=free()
            if ram<2.5 or commit<floor_gb: print(f'STOPPING: the PC is short of memory ({ram:.1f} GB free, {commit:.1f} GB promised left)',flush=True);os._exit(9)
            time.sleep(.5)
    threading.Thread(target=watch,daemon=True).start()
if __name__=='__main__':
    on(1.);print('free now (GB): real %.1f, promised %.1f'%free())
    try: b=[bytearray(200*2**20) for _ in range(12)];print('LIMIT DID NOT HOLD')
    except MemoryError: print('limit holds: only this program was refused')
