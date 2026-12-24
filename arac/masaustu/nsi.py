import os
K='dist/win-unpacked';fs=[];ds=[]
for r,d,f in os.walk(K):
    rel=os.path.relpath(r,K);rel='' if rel=='.' else rel.replace('/','\\')
    if rel: ds.append(rel)
    fs+=[(rel+'\\' if rel else '')+x for x in f]
sil='\n'.join(f'  Delete "$INSTDIR\\{f}"' for f in fs)+'\n'+'\n'.join(f'  RMDir "$INSTDIR\\{d}"' for d in sorted(ds,key=len,reverse=True))
kb=sum(os.path.getsize(os.path.join(r,x)) for r,_,f in os.walk(K) for x in f)//1024
AD='SATOM Ulaştırma Hizmetleri'
open('kur.nsi','w',encoding='utf-8-sig').write(f'''Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "{AD}"
OutFile "SATOM_Ulastirma_Hizmetleri_Kurulum.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\\Programs\\SATOM-Ulastirma"
InstallDirRegKey HKCU "Software\\SATOM-Ulastirma" "Klasor"
SetCompressor /SOLID lzma
SetCompressorDictSize 32
ManifestDPIAware true
VIProductVersion "1.2.0.0"
VIAddVersionKey /LANG=1055 "ProductName" "{AD}"
VIAddVersionKey /LANG=1055 "FileDescription" "{AD} Kurulumu"
VIAddVersionKey /LANG=1055 "FileVersion" "1.2.0"
VIAddVersionKey /LANG=1055 "ProductVersion" "1.2.0"
VIAddVersionKey /LANG=1055 "LegalCopyright" "SATOM. Eğitim amaçlıdır, ticari değildir."
!define MUI_ICON "build/icon.ico"
!define MUI_UNICON "build/icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TEXT "Bu sihirbaz, akıllı tahta ders uygulamasını bilgisayarınıza kurar.$\\r$\\n$\\r$\\nKurulum için yönetici şifresi ve internet gerekmez.$\\r$\\n$\\r$\\nUygulama yalnızca eğitim amaçlıdır, ticari amaç taşımaz."
!define MUI_FINISHPAGE_RUN "$INSTDIR\\SATOM-Ulastirma.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Uygulamayı şimdi aç"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
!macro ACIKMI
  tekrar:
  IfFileExists "$INSTDIR\\SATOM-Ulastirma.exe" 0 tamam
  ClearErrors
  FileOpen $0 "$INSTDIR\\SATOM-Ulastirma.exe" a
  IfErrors 0 kapat
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Uygulama açık görünüyor. Kapatıp yeniden deneyin." /SD IDCANCEL IDRETRY tekrar
  Abort
  kapat:
  FileClose $0
  tamam:
!macroend
Function .onInit
  ${{IfNot}} ${{RunningX64}}
  ${{OrIfNot}} ${{AtLeastWin10}}
    MessageBox MB_OK|MB_ICONSTOP "Bu uygulama 64 bit Windows 10 veya Windows 11 gerektirir." /SD IDOK
    Abort
  ${{EndIf}}
FunctionEnd
Section "Kurulum"
  !insertmacro ACIKMI
  SetOutPath "$INSTDIR"
  File /r "{K}/*"
  WriteUninstaller "$INSTDIR\\Kaldir.exe"
  CreateShortCut "$DESKTOP\\{AD}.lnk" "$INSTDIR\\SATOM-Ulastirma.exe"
  CreateShortCut "$SMPROGRAMS\\{AD}.lnk" "$INSTDIR\\SATOM-Ulastirma.exe"
  WriteRegStr HKCU "Software\\SATOM-Ulastirma" "Klasor" "$INSTDIR"
  !define U "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SATOM-Ulastirma"
  WriteRegStr HKCU "${{U}}" "DisplayName" "{AD}"
  WriteRegStr HKCU "${{U}}" "DisplayVersion" "1.2.0"
  WriteRegStr HKCU "${{U}}" "Publisher" "SATOM"
  WriteRegStr HKCU "${{U}}" "DisplayIcon" "$INSTDIR\\SATOM-Ulastirma.exe"
  WriteRegStr HKCU "${{U}}" "UninstallString" '"$INSTDIR\\Kaldir.exe"'
  WriteRegDWORD HKCU "${{U}}" "EstimatedSize" {kb}
  WriteRegDWORD HKCU "${{U}}" "NoModify" 1
  WriteRegDWORD HKCU "${{U}}" "NoRepair" 1
SectionEnd
; yalnızca kurulan dosyalar silinir, klasördeki başka dosyalara dokunulmaz
Section "Uninstall"
  !insertmacro ACIKMI
{sil}
  Delete "$INSTDIR\\Kaldir.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\\{AD}.lnk"
  Delete "$SMPROGRAMS\\{AD}.lnk"
  DeleteRegKey HKCU "${{U}}"
  DeleteRegKey HKCU "Software\\SATOM-Ulastirma"
SectionEnd
''')
