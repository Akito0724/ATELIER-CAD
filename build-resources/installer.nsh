; Extra steps for the ATELIER CAD installer (electron-builder NSIS).

!macro customInstall
  ; Versions up to 0.65 were installed by a hand-made installer into the same folder.
  ; Remove what it left behind so only this installer's entry remains.
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ATELIER CAD"
  DeleteRegKey HKCU "Software\ATELIER CAD"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$SMPROGRAMS\ATELIER CAD\ATELIER CAD.lnk"
  Delete "$SMPROGRAMS\ATELIER CAD\ATELIER CAD 互換起動.lnk"
  RMDir "$SMPROGRAMS\ATELIER CAD"
  ; A resources\app folder would be loaded instead of the new app.asar.
  RMDir /r "$INSTDIR\resources\app"
  ; Start-up without GPU acceleration, for PCs where the window stays blank.
  CreateShortCut "$SMPROGRAMS\ATELIER CAD 互換起動.lnk" "$INSTDIR\ATELIER CAD.exe" "--compatible" "$INSTDIR\ATELIER CAD.exe" 0
!macroend

!macro customUnInstall
  Delete "$SMPROGRAMS\ATELIER CAD 互換起動.lnk"
!macroend
