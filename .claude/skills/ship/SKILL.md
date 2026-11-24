---
name: ship
description: Ship a change to interactive.forlab.me the way the owner wants it - build checks, commit on a fresh branch from main, PR into main, merge it yourself, then confirm GitHub Pages deployed. Use after every finished and browser-tested change in this repository ("Merge now, and always").
---

# Ship a change (forlab-interactive)

The owner's standing rule: after every change, open a PR into `main`, merge it yourself without asking, then confirm
the deploy succeeded. Never leave a change on a branch.

1. **Start from current main.** Other sessions merge often. Before you begin (and again before committing if
   much time has passed): `git fetch origin main` and create your branch from `origin/main`. If main has moved
   under your work, rebuild your change on top of it; do not merge an old branch over newer work. Read what
   changed in the files you touch (`git log origin/main -- <file>`) first: someone may already have done part of it.
2. **Checks pass:**
   ```bash
   node tools/build-course.mjs --check   # pages, lists and lecture.js match course.json and the engine parts
   node tools/build-lecture.mjs --check
   ```
   and the browser check (`check-lecture` skill) for any lecture you touched.
3. **theme.js:** if you changed it, `cmp theme.js ../forlab/theme.js` must pass, and forlab gets the same change in
   its own PR.
4. **Commit, push, PR.** Plain English: the title says what changed, and the body has Why, What and Checked (what you
   tested and how). Use the commit and PR attribution lines your session gives you. No model names elsewhere.
5. **Merge** the PR yourself (squash) once the "Built files match their sources" check has passed. If GitHub
   reports a conflict, go back to step 1. Never force a merge over someone else's work.
6. **Confirm the deploy.** On `main`, both "Built files match their sources" and "pages build and deployment" must
   end in `success` for the merge commit. Tell the user the PR number and that the deploy succeeded, and to refresh
   the page once.

If the change also needs forlab (content, API, `theme.js`), ship forlab with its own `ship` skill. Merge the
side the other depends on first (the API before the pages that call it).
