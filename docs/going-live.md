# Going live

**Live since 24 December 2026:** https://enchanted-avocet-117.eu-west-1.convex.site

To put a new version up, from a clean copy of the repo with `CONVEX_DEPLOYMENT=prod:enchanted-avocet-117` in its `.env.local`:
```sh
SITE_URL=https://enchanted-avocet-117.eu-west-1.convex.site npm run deploy
```
Steps 1 to 3 below are done. They're kept for starting again from nothing.

## 1. Sign in and make the project
```sh
npx convex login
npx convex dev --once --configure new
```
This swaps the practice setup on this Mac for a real Convex project. Pick the team, call it `says-who`.

## 2. Add the keys
Copy each key, then run its line. They go to the live site and never into a file.
```sh
pbpaste | npx convex env set ANTHROPIC_API_KEY --prod
pbpaste | npx convex env set FIRECRAWL_API_KEY --prod
pbpaste | npx convex env set ASSEMBLYAI_API_KEY --prod
pbpaste | npx convex env set SENTRY_DSN --prod
```
Set a monthly spending cap in the Anthropic console as well. The app has its own daily limits (`convex/limits.ts`), and this is the backstop.

## 3. Put it online
```sh
SITE_URL=https://YOUR-SITE.convex.site npm run deploy
```
The site's name is shown on the Convex dashboard after step 1. `SITE_URL` fills in the share picture, sitemap and search address.

## 4. Check it's really working
- [x] Home page and one solo game (sound still to be heard on a phone)
- [ ] Two real phones join by scanning the code
- [ ] Two real voices argue, and both get the right words
- [x] "Look it up" finds a line, and the page picture turns up
- [ ] Turn the wifi off mid-game and back on
- [ ] Paste the link into a chat: the share picture shows
- [x] A test error turns up in Sentry with nobody's words in it
- [ ] Convex, Firecrawl and Anthropic usage look sensible

## 5. Before entering
- [ ] README wording approved
- [ ] Links in `README.md` and `hackathon.md`
- [ ] Repo made public, after one last secret scan
- [ ] Video and gallery picture
- [ ] Kashif submits on buildbreak.sh. Week 2 closes Monday 28 December, 07:59 UK
