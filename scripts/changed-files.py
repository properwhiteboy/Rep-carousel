#!/usr/bin/env python3
"""List the files of one rendered post that changed between two renders (used by /fix).

  python3 scripts/changed-files.py <before-dir> <after-dir> [--voice-changed]

Images (.png/.jpg) are compared by decoded pixels, not bytes, because encoders can write the same picture
differently. Videos can't be compared that way across machines (different ffmpeg builds), so a video is listed
when any slide image changed, plus the voiced/final Reels when --voice-changed is given. New and removed
files are always listed, and text files (.md/.txt/.json) are compared by bytes. Needs Pillow."""
import hashlib, os, sys
from PIL import Image

IMG = ('.png', '.jpg', '.jpeg')
VIDEOS_FROM_SLIDES = ('video.mp4', 'reel-animated.mp4', 'reel-voiced.mp4', 'reel-final.mp4')
VIDEOS_FROM_VOICE = ('reel-voiced.mp4', 'reel-final.mp4')


def pixels(path):
    with Image.open(path) as im:
        im = im.convert('RGBA')
        return hashlib.sha256(im.tobytes() + repr(im.size).encode()).hexdigest()


def main(argv):
    args = [a for a in argv if not a.startswith('--')]
    if len(args) != 2:
        sys.exit(__doc__)
    before, after = args
    voice = '--voice-changed' in argv
    old = set(os.listdir(before)) if os.path.isdir(before) else set()
    new = set(os.listdir(after)) if os.path.isdir(after) else set()
    changed, slides_changed = [], False
    for f in sorted(new | old):
        if f not in new:
            changed.append(f'removed  {f}')
        elif f not in old:
            changed.append(f'new      {f}')
            slides_changed |= f.lower().endswith(IMG)
        elif f.lower().endswith(IMG) and pixels(os.path.join(before, f)) != pixels(os.path.join(after, f)):
            changed.append(f'changed  {f}')
            slides_changed = True
        elif f.lower().endswith(('.md', '.txt', '.json')) and open(os.path.join(before, f), 'rb').read() != open(os.path.join(after, f), 'rb').read():
            changed.append(f'changed  {f}')
    for f in sorted(new & old):
        if (slides_changed and f in VIDEOS_FROM_SLIDES) or (voice and f in VIDEOS_FROM_VOICE):
            changed.append(f'changed  {f}')
    print('\n'.join(changed) if changed else 'no changes')


if __name__ == '__main__':
    main(sys.argv[1:])
