# Prompts

A word-for-word log of every prompt given to the AI while adapting the Tooplate "Mini Finance" template, each followed by a one-line summary of what was changed.

## 1.

```
This project is a university assignment: I'm adapting the Tooplate "Mini Finance" template using only AI, with no manual code edits. I will give you design instructions one by one. Follow these rules for every change, for the whole session:

1. Plain HTML, CSS and JavaScript only. Keep using the included Bootstrap and jQuery. No React, Vue, npm packages or build steps. Extra libraries (fonts, Three.js etc.) load from a CDN.
2. The site must work by double-clicking index.html (opened from disk, no server). If you use ES modules, load them from a CDN with an import map and keep the code working from disk. Warn me if something would only work on a server.
3. Folder structure: all JS in /scripts, CSS in /css, images and media in /images, fonts in /fonts. Page file names must describe their content.
4. When you add, rename or remove a page, update every link and nav menu on every page. Never leave broken links, missing images or references to deleted files. Delete template files that are no longer used.
5. Every page must be responsive (mobile, tablet, desktop). Check that the sidebar, menus, charts and animations work on small screens.
6. Keep fonts, colors and spacing consistent across all pages.
7. The footer or sidebar on every page must link to my social profiles (I'll give you the URLs; use placeholders until then and remind me).
8. I am not allowed to edit code manually, so always make complete, working changes yourself.
9. Keep a file called PROMPTS.md in the project root. After each of my messages, append my prompt word for word as a numbered item, followed by one line summarizing what you changed. Include this first prompt as number 1.
10. After each change, make a git commit with a short message describing it.

First task, cleanup only, don't change the design yet:
- Rename the js folder to scripts and update every reference.
- Rename transation-detail.html to transaction-detail.html and setting.html to settings.html, and update every link.
- Delete js/.DS_Store and "ABOUT THIS TEMPLATE.txt".
- Check every page for broken links and missing files, and report what you found and fixed.
```

**Change:** Renamed `js/` to `scripts/`, `transation-detail.html` to `transaction-detail.html` and `setting.html` to `settings.html`, updated every script tag and link on all six pages, deleted `js/.DS_Store` and `ABOUT THIS TEMPLATE.txt`, verified that every local link, image, stylesheet, script and font reference resolves, and initialised the git repository.

## 2.

```
make your agents fix them opus or sonnet ur the head master
```

**Change:** Delegated to a Sonnet agent, then reviewed its diff: corrected the "Transation" misspelling to "Transaction" in the visible headings and link text on `index.html`, `wallet.html` and `transaction-detail.html`, and renamed the matching CSS classes in the HTML and `css/tooplate-mini-finance.css`.

## 3.

```
how many pages this project has
```

**Change:** No code changes; answered that the project has six pages.

## 4.

```
what is possible with three.js I want to improve the design improve the performance overall create wonders
```

**Change:** No code changes; explained what Three.js can add to this site, its limits when opened from disk, its performance cost, and recommended a first feature.

## 5.

```
okay first run a quick planning session. we will improve the design with the skills we have cleaner more premium wise revolut like design ask me questions
```

**Change:** No code changes; ran a planning session with questions about theme, accent colour, navigation and 3D scope for the redesign.

## 6.

```
go with taltec a fintech company
```

**Change:** Started the Taltec redesign: added the design system (`css/taltec.css`), theme, page, chart and Three.js scripts (`scripts/theme.js`, `app.js`, `charts.js`, `scenes.js`), and rebuilt `index.html` with dark and light themes, a sidebar, a phone tab bar, the 3D card, the currency globe and the animated header backdrop.

## 7.

```
use design skills impecabble apple design and etc
```

**Change:** Loaded the frontend-design, impeccable and apple-design skills and applied their guidance to the dashboard (typography, spacing, press feedback, spring motion, translucent top bar, reduced-motion and contrast fallbacks).

## 8.

```
wait i will review the dashboard first then agents start
```

**Change:** Paused after the dashboard: the other five pages keep the old template design until the dashboard is approved.

## 9.

```
when going up and down from the currency list the globe animation looks cheap and it glitches, add better candle charts total balance hide and show gets a better and more cinematic transition. the 3d card gets a better flip and gets more features
```

**Change:** On the dashboard: the globe now glides between currencies on springs, redraws the active route and names it in a caption; added a candlestick market chart with currency and time-range controls; the balance hides and shows with a staggered blur-and-tip transition; the 3D card lifts and leans as it flips, can be dragged and thrown to spin, and gained show details, freeze and three colours.

## 10.

```
(screenshot of the dashboard in dark theme, sent without text: the three card colour buttons show as small grey rectangles and the backdrop light ends in a hard edge beside the sidebar)
```

**Change:** Added version tags to the Taltec stylesheet and script links in `index.html` so the browser cannot keep showing an older copy, reset the native look of the colour buttons, and faded the backdrop light out toward both sides.

## 11.

```
Yes, fixed
```

**Change:** No code changes; confirmed the card colour buttons now show correctly.

## 12.

```
send money profile hover or new hover is bugged other than that u can start other pages with agents
```

**Change:** Fixed the clipped hover ring on the send money contacts and the "New" button; five agents rebuilt `wallet.html`, `transaction-detail.html`, `profile.html`, `settings.html` and `help-center.html` in the Taltec design (with a working FAQ search and in-page form confirmation); deleted the old stylesheet, `scripts/custom.js` and the unused images; raised two text contrast values after a design check.

## 13.

```
Keep placeholders
```

**Change:** No code changes; the footer social links stay as placeholders until the real URLs are provided.

## 14.

```
now improve the taltec logo and we are done
```

**Change:** Redrew the Taltec logo as a hooked "t" on a gradient tile with a light sheen, saved it as `images/taltec-mark.svg`, and used that one file for the sidebar and top bar logo on all six pages, as the browser tab icon, and drawn beside the wordmark on the 3D card.

## 15.

```
(pasted the full text of the course assignment "Web page with AI": objective, instructions, submission requirements and grading, ending with the words "second assigment")

 does this satisfy the assigment
```

**Change:** No code changes; compared the project with the assignment and listed what is still missing (real social links, a public URL, the Word report and the zip file).

## 16.

```
okay what page we can add
```

**Change:** No code changes; proposed four pages that could be added (sign-in, currency exchange, cards, spending insights) with a recommendation.

## 17.

```
lets add the currency exchange page with outstanding design first lets plan the design give me ideas
```

**Change:** No code changes; proposed three design directions for the new exchange page, its sections and signature interactions.

## 18.

```
okay lets do that the converter also gets the same design treatment.
```

**Change:** Added `exchange.html`: a currency converter (two-way amounts, currency menus, animated swap, balance check, in-place confirmation) beside a large globe that draws the route between the two chosen currencies, a candlestick chart for the chosen pair, a rates list, recent exchanges and a rate alert; rates load live from European Central Bank data with built-in fallback (`scripts/rates.js`, `scripts/exchange.js`). Added Exchange to the sidebar and tab bar on every page, and replaced the dashboard's globe and chart with a short rates list linking to the new page.
