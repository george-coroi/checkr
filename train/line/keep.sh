#!/bin/sh
# Trains until it is done. If it stops itself because the PC needs the memory, waits for room and carries on from its last save
N=$1; shift
while true; do
  env/Scripts/python.exe -X utf8 train7.py "$@" >> $N.log 2>&1; c=$?
  [ $c -eq 0 ] && echo "FINISHED" >> $N.log && break
  [ $c -ne 9 ] && echo "STOPPED with code $c" >> $N.log && break
  n=0; until [ "$(powershell -NoProfile -Command '[int]((Get-CimInstance Win32_OperatingSystem).FreeVirtualMemory/1MB -gt 10)')" = "1" ]; do sleep 20; n=$((n+1)); [ $n -gt 90 ] && echo "GAVE UP WAITING" >> $N.log && exit 1; done
done
