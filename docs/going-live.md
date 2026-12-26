# Going live

**The address:** https://enchanted-avocet-117.eu-west-1.convex.site, live since 24 December 2026. It started as an older game, "Says Who?", so the repo still has that name. This game took over the address on 25 December.

To put a new version up, from a clean copy of the repo with `CONVEX_DEPLOYMENT=prod:enchanted-avocet-117` in its `.env.local`:
```sh
SITE_URL=https://enchanted-avocet-117.eu-west-1.convex.site npm run deploy
```
Steps 1 to 3 are for starting again from nothing.

**To go back to a version from before the clock was a component** (any without `convex-pausable-clock` or `convex/components/pausableClock`), hand its rounds back first, then put the old one up straight away:
```sh
npx convex run games:handBack --prod
```
That books the end of each round in progress the way the old version did, so none's left hanging. If a round starts or its clock moves in between, Convex refuses the old version, because it doesn't know the `timed` field. Nothing's broken: run both again, at a quiet moment if need be. A version that has the component needs none of this.

## 1. Sign in and make the project
```sh
npx convex login
npx convex dev --once --configure new
```
This swaps the practice setup on this computer for a real Convex project.

## 2. Add the keys
Copy each key, then run its line. They go to the live site and never into a file. All of them are optional, and `.env.example` says what each one's for.
```sh
pbpaste | npx convex env set ANTHROPIC_API_KEY --prod
pbpaste | npx convex env set ASSEMBLYAI_API_KEY --prod
pbpaste | npx convex env set ELEVENLABS_API_KEY --prod
pbpaste | npx convex env set FIRECRAWL_API_KEY --prod
pbpaste | npx convex env set SUPERMEMORY_API_KEY --prod
pbpaste | npx convex env set SENTRY_DSN --prod
```
Set a monthly spending cap in the Anthropic console as well. The game has its own daily limits (`convex/limits.ts`), and this is the backstop.

## 3. Put it online
```sh
SITE_URL=https://YOUR-SITE.convex.site npm run deploy
```
The site's name is on the Convex dashboard after step 1. `SITE_URL` fills in the share picture, sitemap and search address.

## 4. Fill it up
- **The small talk** arrives at 5am UTC. To have it straight away: `npx convex run news:refresh --prod`. It uses about 17 Firecrawl credits.
- **The voices.** `node eval/record.ts` says how many ready-written lines still need recording, and `--go --prod` records them and files them on the live site. It needs ffmpeg and Whisper on your computer. Without the recordings, each line's made the first time it's said.

Run anything with `--prod` from a folder linked to the live project, or it'll talk to the practice copy.

## 5. Check it's really working
Do these by hand after a big change. A tick here would go out of date, so there aren't any.
- [ ] Answer the door on a phone, out loud, and hear them answer
- [ ] Say a name, get a card, and share it
- [ ] Two real phones: send a friend the link and play it through
- [ ] Paste a link into a chat: the picture and the words show
- [ ] All three people speak, in their own voices
- [ ] The day's small talk has arrived
- [ ] A test error turns up in Sentry with nobody's words in it
- [ ] Convex, Firecrawl, AssemblyAI, ElevenLabs, Supermemory and Anthropic usage look sensible

## 6. Before entering
- [ ] README wording approved
- [ ] Repo made public, after one last secret scan
- [ ] Video and gallery picture
- [ ] Kashif Nazir submits on buildbreak.sh. Week 2 closes Monday 28 December, 07:59 UK
