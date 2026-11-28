Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)

' Open loading splash page instantly to give user visual feedback
loadingPath = chr(34) & scriptDir & "\loading.html" & chr(34)
WshShell.Run loadingPath, 1, false

' Start backend server in completely hidden window (0 = hidden, false = don't wait for completion)
backendPath = chr(34) & scriptDir & "\scmts-backend.exe" & chr(34)
WshShell.Run backendPath, 0, false

