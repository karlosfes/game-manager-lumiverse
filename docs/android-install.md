Game Manager 0.3.2 for Lumiverse Android
========================================

Use this for a first installation on your own phone with "Use this device".
It needs a computer, a USB data cable and a debuggable Lumiverse build.
The installer uses Android's supported run-as command. It leaves existing
installs alone. It does not need root or your GitHub password.

1. Open Lumiverse once and finish setting up your local account. Close the app.
2. On the computer, extract Game-Manager-Android.zip. Leave the smaller
   Game-Manager-Lumiverse.zip inside the resulting folder zipped.
3. Install Python 3.9 or newer from https://www.python.org/downloads/
   Download Android SDK Platform-Tools from
   https://developer.android.com/tools/releases/platform-tools
   Extract it so the platform-tools folder sits beside install-android.py.
   If adb is already on your PATH you can skip this download.
4. Enable USB debugging in Developer options on the phone. Connect it to
   your trusted computer with USB and approve the debugging prompt.
5. Open a terminal in the folder containing install-android.py and run
   one of these commands.

   Windows
       py install-android.py

   macOS or Linux
       python3 install-android.py

6. After the copy succeeds, go to Spindle > Extensions > Add Extension >
   Import Local in Lumiverse as the server owner. Review the requested
   permissions, enable Game Manager and reopen Lumiverse. Turn USB debugging
   back off when finished.

If Android reports "package not debuggable", this method cannot be used
with that build. If the phone connects to a separate Lumiverse server,
install on that server instead. If Game Manager already exists, use Import
Local when it is missing from the list or update the existing installation.
Keep your campaign data. Uninstalling Lumiverse may erase local games.

This is the local build. Automatic Git updates are disabled. Do not paste a
personal access token into the extension URL. Git can save the URL on disk.

The installer was checked with a simulated USB device. The mobile UI and
Spindle tests ran with the server and frontend extracted from the Android
nightly APK 0.3.5-nightly.20261230.96 in touch-enabled Chromium. Native
Android installation and WebView operation remain unverified.
