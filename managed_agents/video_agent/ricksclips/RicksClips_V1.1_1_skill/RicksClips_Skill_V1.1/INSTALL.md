# Install

1. Unzip the release to a folder with no special characters in the path. Example: `C:\RicksClips_Skill_V1.1`.
2. Install the three.js kit packages:
   ```
   cd templates/threejs_film
   npm install
   ```
3. Install the Python packages:
   ```
   pip install pillow numpy faster-whisper
   ```
4. Check ffmpeg: type `ffmpeg -version`. If it fails, install ffmpeg and add it to PATH.
5. Save your ElevenLabs API key. Make a file `%USERPROFILE%\.elevenlabs_api_key` (`~/.elevenlabs_api_key`) and put your key on the first line (nothing else), or set the `ELEVENLABS_API_KEY` environment variable, or run `npx -y @elevenlabs/cli@latest onboard init`.
6. Set your sound folders. Some files hold the placeholders `<YOUR_SFX_FOLDER>` and `<YOUR_MUSIC_FOLDER>`. Replace them with your real folders. The files are:
   - `CB_RULES.md` and `rules/CB_RULES.md`
   - `SKILL.md`
   - `agents/sound-designer.md`
   - `rules/dept/lead.md`, `sound-designer.md`, `camera-director.md`, `stretch-builder.md`, `vfx-artist.md`, `background-painter.md`
   - `examples/lightning-spear/sound/clipdefs.py`

   Do this step before step 7 if you want the installed copy to show your folders.
7. Run the installer from the skill folder:
   ```
   python install.py
   ```
   It fills in the real path of this folder (`C:/Users/ushas/Downloads/WTFiction/RicksClips_V1.1_1_skill/RicksClips_Skill_V1.1`) in every text file, rebuilds `rules/dept/`, and installs an Antigravity plugin bundle to `~/.gemini/config/plugins/ricks-clips-v1-1/` (`plugin.json`, `skills/ricks-clips-v1-1/SKILL.md`, and all 16 subagents in `agents/`). It prints what it did. You can run it again any time, including after moving the folder.
8. Open Antigravity in the skill folder (you can inspect or toggle the plugin at `customization://ricks-clips-v1-1`). Paste this first prompt:

   > Read START_HERE.md, then make me a new Ricks Clips style short. Pitch me three true stories first.
