; Inno Setup script. Build after PyInstaller:  ISCC installer\LumiIsland.iss
#define AppName "Lumi Island"
#define AppVersion "1.3.0"
#define AppExe "LumiIsland.exe"
#ifndef BuildDir
  #define BuildDir "..\dist\release-" + AppVersion + "\LumiIsland"
#endif

[Setup]
AppId={{B6D1F3E2-5A47-4C0B-9E1A-7D2C8F40A9B1}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Lumi Island
DefaultDirName={autopf}\{#AppName}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
LicenseFile=..\LICENSE
OutputDir=Output
OutputBaseFilename=LumiIsland-Setup-{#AppVersion}-Windows
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
UninstallDisplayIcon={app}\{#AppExe}
SetupIconFile=lumi.ico
CloseApplications=yes

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; Flags: unchecked
Name: "autostart"; Description: "Start Lumi Island when I sign in to Windows"; Flags: unchecked

[Files]
Source: "{#BuildDir}\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\{#AppExe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "DynamicIslandLumi"; ValueData: """{app}\{#AppExe}"""; Flags: uninsdeletevalue; Tasks: autostart

[Run]
Filename: "{app}\{#AppExe}"; Description: "Start {#AppName}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/F /IM {#AppExe}"; Flags: runhidden; RunOnceId: "KillLumi"
; Takes this copy's entries out of Claude Code's settings (with a backup), while the program still exists
Filename: "{app}\{#AppExe}"; Parameters: "--remove-claude-hook"; Flags: runhidden; RunOnceId: "RemoveClaudeHook"
