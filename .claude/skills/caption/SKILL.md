---
name: caption
description: Write the Instagram caption, pinned comment and TikTok caption for one @repexplains post into weeks/<monday>.captions.md.
argument-hint: <day MON-SUN> [2] [monday]
---

# /caption $ARGUMENTS

Load rep-voice, rep-hooks and rep-caption-rules.

1. Resolve the week, the day and which post: `THU` = the 1st, `THU 2` = the 2nd (rep-weekly-workflow "Two posts a day"). A 2nd post gets
   only the `## TikTok` section. Read that post's slides in `weeks/<monday>.txt` and
   its voice lines.
2. The ask is the locked follow ending (rep-voice), word for word the post's `[cta]`, teasing the next day's 1st post (its cover's
   number and muscle, or what the Sheet/Audit is). If the `[cta]` asks for anything else or names the wrong next post, say so
   and offer the fixed version. If the next post isn't planned, pick it first (`weeks/<next-monday>.plan.md`).
3. Write the three sections (2nd post: TikTok only). Run the caption self-check (125-character line 1, one ask, up to 5 hashtags after it, a this-or-that pinned question,
   no links, no AI tells, no hedge words, pounds, normal capitals, nothing identifying).
4. Write or replace the post's block in `weeks/<monday>.captions.md` (match the day AND the slug;
   create the file if it doesn't exist; keep MON-SUN order, 2nd right after 1st; leave other posts unchanged).
5. Show the texts in chat as plain blocks ready to paste, then the receipt. Commit the file.
