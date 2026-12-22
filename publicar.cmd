@echo off
rem Sube la version movil del karaoke a GitHub (repo CBR38-Arquitectura/letras).
rem La primera vez se abre el navegador para iniciar sesion en GitHub.
cd /d "%~dp0"
rem La lista se publica cifrada con la clave de acceso (canciones.json se queda solo en este equipo).
python "%~dp0..\letras\herramientas\cifrar_lista.py" || (echo No se pudo cifrar la lista. & pause & exit /b 1)
git add -A
git commit -m "Actualizar karaoke" >nul 2>&1
git fetch origin 2>nul
git rev-parse --verify -q origin/main >nul && git merge origin/main --allow-unrelated-histories -X ours -m "Unir con lo que ya habia en GitHub"
git push -u origin main
if errorlevel 1 (echo. & echo No se pudo subir. Revise el mensaje de arriba.) else (echo. & echo Subido. Direccion: https://cbr38-arquitectura.github.io/letras/)
pause
