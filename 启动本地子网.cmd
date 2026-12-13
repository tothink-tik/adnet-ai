@echo off
setlocal
pushd "%~dp0" || exit /b 1
node "subnet\serve.cjs" --open
set "exitcode=%ERRORLEVEL%"
popd
if not "%exitcode%"=="0" pause
exit /b %exitcode%
