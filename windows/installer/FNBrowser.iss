#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#ifndef PublishDir
  #define PublishDir "..\..\publish"
#endif
#ifndef OutputDir
  #define OutputDir "..\..\dist-release"
#endif
#ifndef BootstrapperPath
  #define BootstrapperPath "..\..\bootstrapper\MicrosoftEdgeWebview2Setup.exe"
#endif

[Setup]
AppId={{8C4D9A2E-6F10-4E7A-9B3C-2A1D8E7F4B10}
AppName=FN Browser
AppVersion={#AppVersion}
AppPublisher=FN Browser
DefaultDirName={autopf}\FN Browser
DefaultGroupName=FN Browser
AllowNoIcons=yes
OutputDir={#OutputDir}
OutputBaseFilename=FNBrowserSetup-{#AppVersion}-x64
SetupIconFile=fn_browser.ico
UninstallDisplayIcon={app}\FNBrowser.exe
VersionInfoCompany=FN Browser
VersionInfoProductName=FN Browser
VersionInfoProductVersion={#AppVersion}
VersionInfoDescription=FN Browser Installer (Chromium WebView2 + Rust)
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "{#PublishDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
#ifexist BootstrapperPath
Source: "{#BootstrapperPath}"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: NeedsWebView2Runtime
#endif

[Icons]
Name: "{group}\FN Browser"; Filename: "{app}\FNBrowser.exe"
Name: "{autodesktop}\FN Browser"; Filename: "{app}\FNBrowser.exe"; Tasks: desktopicon

[Run]
#ifexist BootstrapperPath
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; StatusMsg: "Memasang Microsoft Edge WebView2 Runtime..."; Flags: waituntilterminated; Check: NeedsWebView2Runtime
#endif
Filename: "{app}\FNBrowser.exe"; Description: "{cm:LaunchProgram,FN Browser}"; Flags: nowait postinstall skipifsilent

[Code]
function NeedsWebView2Runtime: Boolean;
var
  Version: String;
begin
  Result := True;
  if RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version <> '') then
    Result := False
  else if RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version <> '') then
    Result := False;
end;
