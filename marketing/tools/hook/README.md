# Hook video (video-4)
Short cut of `videos/video-3-full-app-tour.mp4` with a big caption from the first frame.
1. `python3 overlays.py` (needs Pillow) writes o1–o4.png caption overlays.
2. ffmpeg cuts 7.6–10.4s, 10.6–13.2s, 20.6–23.2s, 34.6–38.6s, 42.2–45.5s of the tour, puts o1–o4 on the first four parts,
   joins them and adds a silent audio track. See the commit that added this folder for the exact command.
