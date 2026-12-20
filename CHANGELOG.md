# Arcade changelog

## [Unreleased]

- Align builds, downloads and package checks with this SDK's ZX01 container and revisions 1 and 2; reject obsolete image formats.
- Check the Android arm64 runtime and optionally compare signing identity and version against a recovered installed-package record.

- Refresh the README with a concise product introduction and links to technical documentation.

- Build and load only ZX01 games. Verify each image header, size and SHA-256 digest before opening it.
- Move the Arcade console to Ziran, keeping the painted covers, game IDs and private saves.
- Bundle the Shovey player and editor. Check downloadable game images against the signed catalog.

## Previous SDK (unreleased)

- Author Arcade's collection, profile and startup UI in maintained Kryon TSX components.

- Download standalone Wurm from its own releases; Arcade keeps its catalog and game archive.

- Open the full Arcade catalog in Breeze and keep Choano progress available in the hosted game.

- Build maintained TSX components on the locked Ziran and Kryon graph. Game
  exports are checked by `build/zx-metadata` without running the bundle.
  Add-ons carry their game's code, so collections no longer mark `shared_code`
  and `apps.json` no longer accepts `shared_code` or `library_entries`.
  The unused game module-path helper is removed, and the Profile bundle
  comes from Entity's own `native-profile` artifact.

- `arcade --check` opens the collection beside the binary without a window.
  `make`, `make test` and the install run it, so a binary is never left next
  to a collection it refuses; Arcade had closed right after opening from
  Harmony's Apps when its build folder held a binary and a collection from
  two different toolchains.
- Close Profile directly from its X button while keeping Back navigation through account pages.
- Use a neutral profile icon instead of the Shovey portrait.
- Remember completed account backups when reopening Arcade or using the same desktop account in another app.

- Runs games built for the latest Inner Breeze.

## 0.7.120

- Library covers show their original painted artwork again.
- Landscape uses the same cover carousel as portrait, on a scenic background.
- Clicking or tapping a cover beside the centre selects it; the centre cover starts the game.
- Missing games download on their cover with a progress bar while you keep browsing.
- Updating Arcade no longer brings back an older saved library with the wrong artwork.
- Shovey opens its proper title with the daily chest, profile and swipeable covers.

## 0.7.119

- Browse an artwork-led console shelf in portrait or landscape, with painted profile and Dew controls.
- Download games from their launch screens and return Home with progress saved; editors and drafts stay inside their games.
- Improve account sign-in, password entry and Android chest reminders.
- Preserve installed games and saves across library, host and Breeze updates.

## 0.7.117

- Ask before connecting to the node for Arcade's signed app library and compressed previews, with an offline choice and a connection control.
- Refresh library membership and game versions independently of the APK, keeping downloaded apps and saved progress available offline.
- Recover library thumbnails after failed requests and keep the native host release version separate from catalog releases.

## 0.7.116

- Android Arcade downloads games and library thumbnails on demand instead of bundling the entire game library; installed games remain playable offline with saved progress.

- Filter account-key imports to key files and related backup types on Android.

## 0.7.115

- Arcade opens correctly on Android instead of closing during startup.
- Bundled offline games open with the full library installed.
- The Android launcher icon fills its launcher shape with a larger gamepad.

## 0.7.114

- Apfelwurm Editor uses its painted logo cover in the library.
- Tall library previews keep their titles visible in small, compressed cards.

## 0.7.113

- Choano 0.1.3 loads its artwork and sound from the paths the game requests.

## 0.7.112

- Every library cover shows its declared app title, including Apfelwurm Editor.
- Choano appears in Arcade and launches from its own game package.
- Apfelwurm and Apfelwurm Editor open correctly in standalone Arcade.

## 0.7.111

- Apfelwurm 0.2.27: Earn coins for every level you clear and spend them on new skins.
- Apfelwurm 0.2.27: Claim a daily reward from the chest on the title: 30 days of coins, two new skins and rare Dew on days 10 and 25.
- Apfelwurm 0.2.27: The title has painted Shop, Profile, Leaderboard and Settings icons, with your coins and Dew beside the Shop.
- Apfelwurm 0.2.27: The Shop has Skins, Coins and Dew tabs: buy coin packs with Dew and top up Dew without leaving it.
- Apfelwurm 0.2.27: Browse thirteen skins with slimmer bodies, closer segments, clean edges and matching leaderboard pictures.
- Apfelwurm 0.2.27: Open the level editor directly from the title. Settings previews both touch control styles, or shows the steering keys on a computer.
- Apfelwurm 0.2.27: The level editor has its own title screen. Start a **New level** in any landscape you have reached, or copy one **From a level**.
- Apfelwurm 0.2.27: Keep your levels in **My levels**, in collections you can name and reorder. They stay private to you.
- Apfelwurm 0.2.27: Share a collection with your friends or everyone, and find other players' collections in **Community**. Added collections become your own private copies.
- Apfelwurm 0.2.27: Campaign levels you changed before still play as you made them; **Campaign changes** lists them so you can reset each one.
- Apfelwurm 0.2.27: Open the editor as its own **Apfelwurm Editor** app in Arcade.
- Apfelwurm 0.2.27: Play local desktop rounds with two to four players, separate bottom entrances and four keyboard control sets.
- Apfelwurm 0.2.27: Name each local player and pick their skin; start local rounds from Settings. Each open entrance has rock posts beside it.
- Apfelwurm 0.2.27: Play every level in the same layout in portrait and landscape, shaped after the portrait, with roomier portrait boards.
- Apfelwurm 0.2.27: Your own portrait level now also shapes its landscape until you save a landscape of your own.
- Apfelwurm 0.2.27: On a computer, play starts without asking how to steer, also inside Breeze and Arcade, and the keyboard steers without an on-screen pad.
- Apfelwurm 0.2.27: Level 19 is roomier: every side passage is wide enough to turn and come back out.

## 0.7.110

- Arcade is available as an Android app that plays every game offline, in normal, F-Droid and Google Play editions.
- On arcade.waozi.xyz the game covers appear sooner, as smaller WebP pictures from the site itself.
- Editors can share level collections through Arcade's signed-in Entity account.
- Shovey 0.6.163: Keep named collections in the Editor, share them with friends or everyone, and add new private collections from Explore.
- Shovey 0.6.163: Mirror and laser names and the level heading display correctly in every language.

## 0.7.109

- On a computer, games start without asking how to move, also inside Breeze.
- Shovey 0.6.162: Coloured pits have new artwork.
- Shovey 0.6.162: On a computer, play starts without asking how to move.

## 0.7.108

- Every game runs in Inner Breeze 2.1.61's smaller app format.
- Shovey 0.6.160, Editor 0.2.145 and Island 0.4.8, and Apfelwurm 0.2.26 with newly painted skins that have calm, plain bodies.

## 0.7.107

- Apfelwurm 0.2.24: Keep the entrance area free of enemies: none start there or wander in, so nothing vanishes when you lose a life.
- Apfelwurm 0.2.24: Restart Profile and Leaderboard by themselves if they stop, or say why instead of showing an empty page.

## 0.7.106

- Apfelwurm 0.2.23: Move a little faster throughout the campaign, with a consistent pace across Meadow.

## 0.7.105

- Apfelwurm 0.2.22: Keep the leaderboard visible when you or a friend uses a special Wurm skin.

## 0.7.104

- Apfelwurm 0.2.12: Download the Google Play edition as a separate `-gplay.apk`. The standard and F-Droid APKs exclude Google libraries and keep Monero top-ups.

## 0.7.103

- Apfelwurm 0.2.11: Buy a small 10 Dew pack in the Google Play edition and see each larger pack’s savings per Dew.

## 0.7.102

- Update Apfelwurm and Shovey with a small 10 Dew pack and visible larger-pack savings in their Google Play editions.

## 0.7.101

- Apfelwurm 0.2.10: Keep signed-in progress and unfinished runs after closing or updating Apfelwurm inside Arcade and Breeze.
- Apfelwurm 0.2.10: Restore earned unlocks from older account saves without changing completed levels or the current run.
- Apfelwurm 0.2.10: Give Apfelwurm its own Android launcher icon.

## 0.7.100

- Apfelwurm 0.2.9: More portal rooms in the mountains: five more boards have a walled corner room whose doorway closes, so a ring is the only way in, and boards there that bring portals use their room. Seven of the last twenty boards now have a portal room.

## 0.7.99

- Shovey 0.6.158: In the Google Play version, buy Dew in Profile through Google Play.
- Shovey 0.6.158: Pip explains wooden doors when Shovey walks up to one, rather than when the level starts.
- Apfelwurm 0.2.8: After the meadow, a new idea arrives every few dozen levels and keeps coming back: squirrels that dash and sit from level 45, hedgehogs that curl into a spiky ball as you come close from 85, keys that open a gate from 101, frogs that hop two tiles from 125, switch stones that open and close a gate from 141, rolling stones from 165 and portal rooms, reached only through a ring, from 181.
- Apfelwurm 0.2.8: Each new idea takes every other board for ten levels. After that, the ideas you have met take turns, with no more than two plain boards in a row.
- Apfelwurm 0.2.8: A gate closes a doorway up to four tiles wide. Its key opens it for good and is worth 2 points; a switch stone flips it each time you arrive on it. Boards with a gate or a portal room score more.
- Apfelwurm 0.2.8: New pictures for the squirrel, hedgehog, frog, rolling stone, key, switch stone and gate.

## 0.7.98

- Shovey 0.6.158: In the Google Play version, buy Dew in Profile through Google Play.
- Shovey 0.6.158: Pip explains wooden doors when Shovey walks up to one, rather than when the level starts.

## 0.7.97

- Apfelwurm 0.2.6: Glowing portals arrive from level 61: first on a few boards, then more often, with two pairs late in the mountains. Steer into one ring to come out of its partner, keeping your direction. Each ring stands in open ground, so you can always go around it.
- Apfelwurm 0.2.6: See your best run on the Profile leaderboard: the furthest level you reached and your highest score, as separate Level and Score columns ranked against your friends.
- Apfelwurm 0.2.6: Sign in once for every waozi.xyz site: a profile signed in on Arcade, Dew or here is used by the others in the same browser.
- Apfelwurm 0.2.6: Buy Dew inside the Google Play version through Google Play, priced in your own currency. The direct download and F-Droid versions keep buying Dew with Monero.
- Apfelwurm 0.2.6: The privacy page explains Google Play purchases and how to delete your account.

## 0.7.96

- Shovey 0.6.157: Pip's tips keep what he points at in view: his card moves under the top bar when it would cover it, such as the home in level 1.
- Apfelwurm 0.2.4: Play on the whole page at wurm.waozi.xyz, without a title bar above the game.

## 0.7.95

- Shovey 0.6.157: Pip's tips keep what he points at in view: his card moves under the top bar when it would cover it, such as the home in level 1.

## 0.7.94

- The library's game covers download about four times faster.

## 0.7.93

- Shovey 0.6.156: Finishing all 175 levels opens a reward window: press Claim to get your Dew. The first 10 players to finish get 100 Dew, the next 20 get 50, players up to the 100th get 20, and everyone after gets 5.

## 0.7.92

- Shovey 0.6.156: Finishing all 175 levels opens a reward window: press Claim to get your Dew. The first 10 players to finish get 100 Dew, the next 20 get 50, players up to the 100th get 20, and everyone after gets 5.

## 0.7.91

- Shovey 0.6.155: Set an account alias with capitals, an @ or spaces; a taken alias now says so.
- Apfelwurm 0.2.2: Set an account alias with capitals, an @ or spaces; a taken alias now says so.

## 0.7.90

- Set an account alias with capitals, an @ or spaces; a taken alias now says so.
- Shovey 0.6.155: Set an account alias with capitals, an @ or spaces; a taken alias now says so.

## 0.7.89

- Apfelwurm 0.2.1: Use Arcade or Inner Breeze's Profile, Dew and navigation when playing inside them, without duplicate title controls or an extra Back button.
- Apfelwurm 0.2.1: Open the shared Profile reliably from the skin shop's sign-in button.

## 0.7.88

- Apfelwurm 0.2.0: Play with softer Dusk, Forest and Sage themes, with saved sound and control settings.
- Apfelwurm 0.2.0: See a continuous painted meadow instead of a repeating grass grid, and clear Profile and Dew icons on the title.
- Apfelwurm 0.2.0: Sign in through the shared Profile to sync completed levels, playtime, settings and your chosen character across devices.
- Apfelwurm 0.2.0: Browse the skin shop from the title beside Profile and your Dew balance. Mint, Berry and Rose cost 10, 20 and 30 Dew, with confirmation before buying.
- Apfelwurm 0.2.0: Earn Night owl after five hours of active play, Golden apple by reaching level 40, and Explorer by visiting waozi.xyz. Purchased skins belong to your account.
- Apfelwurm 0.2.0: Unlock all 200 levels by playing. The mobile selector shows large previews for unlocked levels and only a lock for later ones. Dew is used for optional cosmetics.

## 0.7.87

- Open the game library faster with smaller cached cover thumbnails for every game.
- Keep covers sharp and logos transparent while downloading much less artwork.

## 0.7.86

- Shovey 0.6.154: Keep opened chests open across restarts and account sync; show the blue Dew diamond only while their reward is unclaimed.
- Shovey 0.6.154: Show an empty open chest after its Dew is claimed.
- Shovey 0.6.154: Use corrected campaign boards after an update, including level 29 when an older campaign was cached offline.

## 0.7.85

- Shovey keeps opened and claimed chests synchronized, with a blue diamond only for an unclaimed reward.
- Shovey uses corrected boards after an update instead of an older cached campaign.
- Apfelwurm shows level previews only after they are unlocked.

## 0.7.84

- Complete automatic reward recovery for older Shovey saves.

## 0.7.83

- Preserve earned Shovey reward eligibility when upgrading older synced saves.

## 0.7.82

- Apfelwurm 0.1.6: Try again after game over starts the furthest unlocked level with three lives and a fresh score.
- Apfelwurm 0.1.6: Choose level from the title to browse all five landscapes, preview each board and replay any unlocked level. Future levels remain locked until you reach them.
- Apfelwurm 0.1.6: Use Escape to pause or go back in the browser without stopping the game.

## 0.7.81

- Update Shovey to the approved campaign and solve puzzles using wooden crates as water bridges.
- Shovey Editor recognizes device unlocks, returns to the title, accepts right-click movement and shows a clearer object palette.

## 0.7.80

- Keep games covered until their first board is ready and keep complete pictures visible while animation sprites load.
- Shovey’s secret chest reopens for unclaimed Dew and shows an empty chest after a confirmed claim.

## 0.7.79

- On phones the library shows small covers, two or three in a row.

## 0.7.78

- Download Arcade itself in under one megabyte: it lists the games, and their covers and each game arrive separately when you need them.
- Covers show only the game art; the download dialog shows the size.
- Shovey Editor downloads as a small add-on that reuses Shovey’s game.

## 0.7.77

- Apfelwurm 0.1.4: Press Play and go straight into the game: no stage or level select. Play every level in order through all five landscapes, earning lives as your score grows; a game over starts again from level 1.
- Apfelwurm 0.1.4: Continue your run from the start of the level you reached; existing stage progress continues from your first uncleared level.

## 0.7.76

- Install Shovey Editor as an add-on and reuse Shovey’s art and sounds.
- Review every required download and its total size before installing.
- Download each game from the server before playing, including Apfelwurm.
- Use clean title-screen covers without repeated game names underneath.
- Recognize Shovey Editor by its matching Editor title logo.
- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.75

- See each game’s download size under its cover until it is installed.
- Read secondary profile labels clearly in the dark theme.
- Browse a dark Arcade library with large rounded title covers; click a cover to play or download its game.
- Download games individually, including Apfelwurm, and keep downloaded games available offline.
- Return from Shovey levels with the fixed Back control while retaining existing progress.

## 0.7.74

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.73

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.72

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.71

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.70

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.69

- Arcade downloads each selected game separately, keeping its initial download smaller.
- Shovey keeps movement and unfinished puzzles on each device.
- Completed puzzles share unlocks without moving a player already in a level.

## 0.7.68

- Shovey includes approved Classic levels 1–175.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.67

- Shovey includes approved Classic levels 1–144.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.66

- Shovey includes approved Classic levels 1–143.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.65

- Shovey includes approved Classic levels 1–143.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.64

- Shovey includes approved Classic levels 1–143.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.63

- Shovey includes approved Classic levels 1–143.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.62

- Shovey includes approved Classic levels 1–143.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.61

- Shovey includes approved Classic levels 1–133.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.60

- Shovey includes approved Classic levels 1–133.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.59

- Shovey includes approved Classic levels 1–133.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.58

- Shovey includes approved Classic levels 1–131.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.57

- Shovey includes approved Classic levels 1–130.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.56

- Shovey includes approved Classic levels 1–130.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.55

- Shovey includes approved Classic levels 1–127.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.54

- Shovey includes approved Classic levels 1–126.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.53

- Shovey includes approved Classic levels 1–122.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.52

- Shovey includes approved Classic levels 1–121.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.51

- Shovey includes approved Classic levels 1–118.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.50

- Shovey includes approved Classic levels 1–117.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.49

- Shovey includes approved Classic levels 1–117.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.48

- Shovey includes approved Classic levels 1–117.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.47

- Shovey includes approved Classic levels 1–111.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.46

- Shovey includes approved Classic levels 1–111.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.45

- Shovey includes approved Classic levels 1–111.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.44

- Shovey includes approved Classic levels 1–110.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.43

- Shovey includes approved Classic levels 1–105.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.42

- Shovey includes approved Classic levels 1–105.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.41

- Shovey includes approved Classic levels 1–105.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.40

- Shovey includes approved Classic levels 1–103.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.39

- Shovey includes approved Classic levels 1–100.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.38

- Shovey's profile has simpler account screens, key import on Android, scrolling pages and clear text on Android 9 and older.
## 0.7.37

- Shovey shows a glow and sparks when the first lightning touch grants a charge.
- Shovey downloads include the approved Classic campaign through level 100.

## 0.7.36

- Shovey includes approved Classic levels 1–100.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.35

- Shovey includes approved Classic levels 1–91.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.34

- Shovey includes approved Classic levels 1–90.
- Shovey asks for swipe or a movement pad before the first level.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.

## 0.7.32

- Shovey includes approved Classic levels 1–88.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.31

- Shovey includes approved Classic levels 1–85.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.30

- Shovey includes approved Classic levels 1–81.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.29

- Shovey includes approved Classic levels 1–80.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.28

- Shovey includes approved Classic levels 1–78.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.27

- Shovey includes approved Classic levels 1–75.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.26

- Shovey includes approved Classic levels 1–71.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.25

- Shovey includes approved Classic levels 1–70.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.24

- Shovey includes approved Classic levels 1–61.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.23

- Shovey includes approved Classic levels 1–60.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.22

- Shovey includes approved Classic levels 1–59.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.21

- Shovey includes approved Classic levels 1–58.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.20

- Shovey includes approved Classic levels 1–57.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.19

- Shovey includes approved Classic levels 1–56.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.18

- Shovey includes approved Classic levels 1–55.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.17

- Shovey includes approved Classic levels 1–51.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.16

- Shovey includes approved Classic levels 1–50.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.15

- Shovey includes approved Classic levels 1–50.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.14

- Shovey includes approved Classic levels 1–48.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.13

- Shovey includes approved Classic levels 1–47.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.12

- Shovey includes approved Classic levels 1–46.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.11

- Shovey includes approved Classic levels 1–45.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.10

- Shovey includes approved Classic levels 1–39.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.9

- Shovey includes approved Classic levels 1–38.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.8

- Shovey includes approved Classic levels 1–37.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.7

- Shovey includes approved Classic levels 1–36.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.6

- Shovey includes approved Classic levels 1–36.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.5

- Shovey includes approved Classic levels 1–35.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.7.4

- Show Dew balance inside the shared Profile and remove the separate Dew shortcut.
- Identify Shovey players by username or public ID without Name and Intention fields.
- Restore Dew requests for connected standalone accounts.

## 0.7.3

- Place Shovey’s title controls over the full-screen artwork, with Levels, Help and sound at the top.
- Open Help in the existing header and show every Classic object and terrain tile.
- Open Dew from connected accounts and use the shared profile’s intention field.
- Remove the duplicate Settings shortcut.

## 0.7.2

- Open Profile and account settings from the top right of standalone Arcade and Shovey.
- Keep these controls available while browsing games or playing.

## 0.7.1

- Scroll Shovey’s level list with the wheel, by swiping over cards, or by dragging the scrollbar.
- Keep the level selector’s Back and Continue controls visible while browsing.

## 0.7.0

- Browse games with full-screen covers, swipe or arrow navigation, and a clear Play or Open button.
- Open Shovey Classic and the level editor directly from Arcade.
- Temporarily hide Chess while keeping existing saved games.

## 0.6.74

- Shovey includes approved Classic levels 1–34.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.73

- Shovey includes approved Classic levels 1–33.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.72

- Shovey includes approved Classic levels 1–33.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.71

- Shovey includes approved Classic levels 1–33.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.70

- Shovey includes approved Classic levels 1–33.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.69

- Shovey includes approved Classic levels 1–32.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.68

- Shovey includes approved Classic levels 1–32.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.67

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.66

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.65

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.64

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.63

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.62

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.61

- Shovey includes approved Classic levels 1–31.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.60

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.59

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.58

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.57

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.56

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.55

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.54

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.53

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.52

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.51

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.50

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.49

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.48

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.47

- Shovey includes approved Classic levels 1–30.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.46

- Shovey includes approved Classic levels 1–29.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.45

- Shovey includes approved Classic levels 1–29.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.44

- Shovey includes approved Classic levels 1–29.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.43

- Shovey includes approved Classic levels 1–29.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.42

- Shovey includes approved Classic levels 1–29.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.41

- Shovey includes approved Classic levels 1–28.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.40

- Shovey’s connected abyss openings stay dark without pale tile seams on mobile.
- Play updated Classic puzzles with checked winning routes; existing progress is retained.

## 0.6.39

- Shovey’s integrated editor follows screen orientation while editing and testing levels.
- Existing levels, drafts and progress are retained.
## 0.6.38

- Shovey includes approved Classic levels 1–28.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.37

- Shovey includes approved Classic levels 1–28.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.36

- Shovey includes approved Classic levels 1–27.
- All objects stop at the abyss and leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.35

- Shovey includes approved Classic levels 1–27.
- Balls stop at the abyss; falling objects leave it open.
- Existing Shovey saves and completed levels are retained.
## 0.6.34

- Shovey includes approved Classic levels 1–27.
- Animals and fish choose independent movement directions, including their first step.
- Existing Shovey saves and completed levels are retained.
## 0.6.33

- Shovey includes approved Classic levels 1–27.
- Animals and fish choose independent movement directions, including their first step.
- Existing Shovey saves and completed levels are retained.
## 0.6.32

- Shovey includes approved Classic levels 1–27.
- Animals and fish choose independent movement directions, including their first step.
- Existing Shovey saves and completed levels are retained.
## 0.6.31

- Shovey includes approved Classic levels 1–27.
- Animals and fish choose independent movement directions, including their first step.
- Existing Shovey saves and completed levels are retained.
## 0.6.30

- Shovey includes approved Classic levels 1–26.
- Animals and fish choose independent movement directions, including their first step.
- Existing Shovey saves and completed levels are retained.
## 0.6.29

- Shovey includes approved Classic levels 1–26 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.28

- Shovey includes approved Classic levels 1–25 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.27

- Shovey includes approved Classic levels 1–24 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.26

- Shovey includes approved Classic levels 1–23 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.25

- Shovey includes approved Classic levels 1–23 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.24

- Shovey includes approved Classic levels 1–20 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.23

- Shovey includes approved Classic levels 1–20 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.22

- Shovey includes approved Classic levels 1–20 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.21

- Shovey includes approved Classic levels 1–20 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.20

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.19

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.18

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.17

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.16

- Shovey restores textured grey stone and fish swimming without sprite animation.
- Add an easy-opening door and a solid floor lantern.
- Keep the approved Classic campaign and existing saves.
## 0.6.15

- Shovey has cleaner stone walls and matching floors for every wall material.
- Includes approved Classic levels 1–19 and preserves existing saves.
## 0.6.14

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.13

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.12

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.11

- Shovey has working Back navigation with updated and older Inner Breeze versions.
- Includes the approved Classic campaign through level 19; Island stays unavailable.
## 0.6.10

- Shovey has a visible Back button on its board and level selector.
- Includes the approved Classic campaign through level 19; Island stays unavailable.
## 0.6.8

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.7

- Shovey includes approved Classic levels 1–19 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.6

- Shovey includes approved Classic levels 1–18 with updated artwork and portal travel.
- Island stays unavailable while its levels are being edited.
- Existing Shovey saves and completed levels are retained.
## 0.6.5

- Shovey Classic and Shovey Island share your solved levels with friends on Inner Breeze's Leaderboard.

## 0.6.4

- Hold a press or touch on a Shovey board to keep walking.

## 0.6.3

- Shovey Island uses Classic's original round green player.
- Inner Breeze's bottom navigation stays visible while playing Shovey or testing an editor level.

## 0.6.2

- Shovey keeps its own slate, stone and green look on every screen, not the app's theme.
- Needs Inner Breeze 2.1.37 or later.

## 0.6.1

- Swipe anywhere on Shovey's screen to move, not only on the board.
- Shovey's top bar uses icons, so the level's name fits on a phone.

## 0.6.0

- Pushy is now Shovey, with Classic, Island and a level Editor.
- Choose joystick or swipe controls; the joystick shows on touch screens.
- Level 121 is new, upside down, with a fresh route.

## 0.5.2

- No lines between Pushy's tiles in Inner Breeze, and new layouts for levels 2, 4 and 5.

## 0.5.1

- Pushy Classic in pixel art like the original, with Pushy seen from above.
- Soft sound effects in Pushy on desktop.
- Restart always restarts the puzzle you see; no move counters.
- Arcade opens in Inner Breeze again and shows a gamepad icon.

## 0.5.0

- Pushy has new artwork and new puzzle layouts in both Classic and Island,
  and every island has a new name.
- Opening Pushy Classic or Island goes straight to your newest unlocked level.

## 0.4.0

- Choose Pushy Classic or Pushy Island from Pushy, including the standalone desktop app.
- View whole-board previews for unlocked puzzles, with clear lock and completion icons.
- Open games through the shared Apps preview cards and vertical options menu.
- Keep existing Chess and Classic saves while moving between the library and games.

## 0.3.1

- Pushy automatically continues after a win and starts selected puzzles from the beginning.
- Continue recovers saves left at a completed puzzle.
- Pushy shadow puzzles and several board interactions now work correctly.

## 0.3.0

- Import a PGN game or FEN position into Chess study, with player details and the correct starting move number.
- Review and analyze imported positions, then copy them back to other chess tools.
- Keep an imported study while switching between Chess tabs, with clear feedback for invalid input.

## 0.2.1

- Pushy adds Continue and a level selector with completion marks.
- Completing a Pushy puzzle unlocks the next one and keeps progress across restarts.

## 0.2.0

- Chess adds hints, turn takebacks, an Expert opponent, board coordinates and flipping.
- Study a game move by move, try variations, analyze positions and copy PGN or FEN.
- Game updates retain their translated text across compatible Arcade and Inner Breeze hosts.

## 0.1.2

- Open Pushy from the game library with keyboard and on-screen controls,
  restart, and an object guide.
- Continue the same Pushy position after leaving the game or restarting.
- The two shadow puzzles at 165–166 can be viewed but remain paused while
  their rules are being verified.

## 0.1.1

- Choose games from a grid of cards with real game previews.
- Return to the library with the top Back button and continue the same game.
- Chess uses one game package across Arcade and Inner Breeze, with its own
  translations and compatibility checks that preserve existing games.

## 0.1.0

- Open Chess from Arcade and play the computer at three difficulty levels.
- Continue a saved local game after closing and reopening Arcade.
- Chess remains available in Inner Breeze for thoughtful play.
