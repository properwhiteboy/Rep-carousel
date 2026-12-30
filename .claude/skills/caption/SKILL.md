---
name: caption
description: Write the Instagram caption, pinned comment and TikTok caption for one @repexplains post into weeks/<monday>.captions.md.
argument-hint: <day MON-SUN> [monday]
---

# /caption $ARGUMENTS

Load rep-voice, rep-hooks and rep-caption-rules.

1. Resolve the week and day (rep-weekly-workflow). Read that post's slides in `weeks/<monday>.txt` and
   its voice lines.
2. The ask is the locked follow ending (rep-voice), word for word the post's `[cta]`, teasing the real next post (its cover's
   number and muscle, or what the Sheet/Audit is). If the `[cta]` asks for anything else or names the wrong next post, say so
   and offer the fixed version. If the next post isn't planned, pick it first (`weeks/<next-monday>.plan.md`).
3. Write the three sections. Run the caption self-check (125-character line 1, one ask, up to 5 hashtags after it, a this-or-that pinned question,
   no links, no AI tells, no hedge words, pounds, normal capitals, nothing identifying).
4. Write or replace the post's block in `weeks/<monday>.captions.md` (create the file with all three
   sections per post if it doesn't exist; keep MON-SUN order; leave other posts unchanged).
5. Show the three texts in chat as plain blocks ready to paste, then the receipt. Commit the file.
