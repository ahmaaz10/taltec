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
# Web page with AI

## Objective

Use an AI-powered code editor to adapt an existing multi-page web template into your own customized website — without any manual code editing.

## Instructions

Take any ready-made web page template that contains **at lease two separate HTML pages**, such as Tidy, Boldo, Orbitor, Mini finance, or any other. If you fall in love with a single-page one, you can add pages yourself. There are lots of free HTML templates on HTMLrev, templatemo, Tooplate. 

Make sure your template is HTML/CSS/JS based, not WordPress, React or something that requires an additional framework installation.

Change the background, pictures, fonts, animations, add pages, remove excess pages (don’t leave broken links!). Add links to your social network profiles, such as Linkedin.

The important condition is that all modifications must be done entirely using **AI tools**. Do not manually type or edit the code — all changes must be generated by AI responses. I can suggest Cursor or Windsurf, both give 2 weeks trial of Pro version, but the choice is up to you.

### Do the following

1. Download the zip-file with with your chosen template and unzip it.
2. Import the folder as a project into your AI code editor.
3. Open `index.html` in your browser to view the site.
4. Prompt for modifications in the editor and refresh the browser page to see the changes.
5. Repeat until completely satisfied

P. S. A friendly advice: use version control or make intermediate copies of your project folder as a backup, it might happen that you will need to backtrack.

## Submission

In Moodle submit two files:

1. An MS Word .docx file containing the following items
- Your full name
- The level of your web programming knowledge on a scale of 0 (”none whatsoever”) to 5 (“work as a developer, can make such template myself”).
- A link to the template that you chose
- URL of the final version that you created
- Brief list of major modifications that you made (e.g. “changed logo”, removed background”, “added background music”).
- Name of the AI tool that you used (Copilot, Windsurf, Cursor or any other). If you started with one, but then changed your mind - mark it as well along with the reason why you decided to switch
- Numbered list of the prompts that you used to modify the template. Include the **full text** of each prompt so your process can be reproduced.
- Your reflections: what did you find  the most challenging or interesting about using AI as an editor. Describe your overall experience, was AI an asset or an obstacle? Did you learn something?
1. A zip-file with the final version of your project that includes all related files and resources, so that your web page can be fully replicated.

You can download Microsoft Word template for your submission here.

aleksei_talisainen.docx

## Grading

**10 points** - proper multipage site with a clear purpose and logical structure (scripts in ‘scripts’ directory, HTML file names illustrate the context), no broken links. Works on different screen sizes, visually creative, consistent, and functional. Process properly documented, detailed report submitted according to the assignment requirements. 

**5 points** - broken animation, layout issues, inconsistent fonts, primitive single-page structure, minimal visual edits compared to the original, incomplete list of prompts.

**0 points** - assignment not submitted or submitted without documentation. Major errors, manual edits, page not properly scaling, primitive layout with no scripts, components animations, styles.second assigment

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

## 19.

```
okay next steps?
```

**Change:** Replaced the summary of prompt 15 with its full pasted text; no code changes. Listed the remaining steps before submission.

## 20.

```
what about the name change and stuff are we done with those tasks also?
```

**Change:** No code changes; checked every file for leftover old names and confirmed which renaming tasks are finished.

## 21.

```
https://www.linkedin.com/in/ismayil-ahmadov-2172562a7/ my linkedin
https://github.com/ahmaaz10 github .
```

**Change:** Replaced the placeholder social links in the footer of all seven pages with the real GitHub and LinkedIn profiles (opening in a new tab) and removed the Instagram placeholder.

## 22.

```
Change to Ahmadov
```

**Change:** Changed the surname from "Ahmedov" to "Ahmadov" everywhere it appears on the seven pages (account menu, card, profile, settings, footer and page details).

## 23.

```
github or vercel
```

**Change:** No code changes; compared GitHub Pages and Vercel for hosting the site and recommended GitHub Pages.

## 24.

```
okay publish it. make no mistakes.
```

**Change:** Added `README.md`, published the project as the public GitHub repository `ahmaaz10/taltec` and turned on GitHub Pages, so the site is live at https://ahmaaz10.github.io/taltec/.

## 25.

```
Yes, prepare both
```

**Change:** No site changes; wrote the Word report (`submission/ismayil_ahmadov.docx`) and built the project zip (`submission/taltec.zip`). The `submission` folder is kept out of the repository and the zip.

## 26.

```
I don’t find working with ai challanengin I Have built customer and production code with ai working 20 hours a day on my source code. I spent 6 days 20 hours a day to vibecode Kotlin native android tv app for the company I work for. From ui/ux design to every little technical detail and optimisation. It is insanely interesting to use ai to make your imagenation come to life in matter of hours even minutes. At night before I went to sleep I got the idea to build myself a study buddy where he would study with me for the exams as more as study his home would grow. And I would get more achievements In the site I build. In matter of 2 hours I got a full working pixel art sprite the music control radio control and task management website live on vercel all just made for me by me for my liking. What a time to be alive.

 my reflection
```

**Change:** No site changes; put this reflection into the Word report with spelling and punctuation corrected, and rebuilt the report and the zip.

## 27.

```
what are the other questions
```

**Change:** No site changes; listed the reflection questions from the assignment that the report does not answer yet, and rebuilt the report and the zip so their prompt lists stay complete.

## 28.

```
this assigment was nice i learned that even simple templates with my imagination and using ai as a tool i can make beatiful interactive stuff
```

**Change:** No site changes; added this as the closing paragraph of the reflection in the Word report (spelling and punctuation corrected) and rebuilt the report and the zip.

## 29.

```
should i send it
```

**Change:** No site changes; ran a final check of the live site, the report and the zip, and rebuilt the report and the zip so their prompt lists stay complete.

## 30.

```
check th word file again
```

**Change:** No site changes; re-checked the Word report (content, structure, all 30 prompts, the reflection), put its text-formatting tags in the order Word's file format specifies, and rebuilt the report and the zip.
