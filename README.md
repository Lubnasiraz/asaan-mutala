# Asaan Mutala – PDF to Roman Urdu Reader
Understand. Learn. Reflect.

## Run on your computer
Unzip, open a terminal in this folder, run `python -m http.server 8000`, then visit http://localhost:8000.
Internet is needed for PDF.js, Tesseract.js and JSZip.

## How to use
1. Upload or drop a PDF.
2. Read, zoom, search and bookmark. For scanned pages press **OCR this page**.
3. Press **Translate page**. Without a server you get DEMO output only.
4. Export TXT or DOCX, or use **Print / Save PDF** and choose "Save as PDF".

## Publish free on GitHub Pages
1. Create an account at github.com.
2. Press **+ > New repository**, name it `asaan-mutala`, choose **Public**, create it.
3. Press **uploading an existing file**, drag in everything INSIDE this folder (index.html must be at the top level), then **Commit changes**.
4. Open **Settings > Pages**. Source: **Deploy from a branch**. Branch: `main`, folder `/ (root)`. Save.
5. Wait a few minutes, then open `https://YOUR-USERNAME.github.io/asaan-mutala/`.

## Real AI translation (secure backend)
Never put an API key in the website files. The Worker keeps it secret.
The AI API is billed per use; set a spending limit.
1. Create an API key at platform.claude.com.
2. In dash.cloudflare.com open **Workers & Pages**, create a Worker, paste `backend/worker.js`, deploy.
3. In the Worker **Settings > Variables and Secrets** add secrets `ANTHROPIC_API_KEY` and `ACCESS_CODE` (a long password you invent), and the variable `ALLOWED_ORIGIN` = `https://YOUR-USERNAME.github.io` (no slash or path). Deploy.
4. On the website open **Translation settings**, enter the Worker address and access code, save.

Share the access code only with people you trust: they can spend your credit.

## Limits
- AI translation and OCR can make mistakes. Check Quran, Hadith and references against the original book; a teacher or scholar should confirm meaning.
- PDF layout (columns, coloured boxes) may change the reading order of extracted text.
- The library lives in one browser. Clearing browser data deletes it.
- Your PDF stays in the browser, but with a server set, page text is sent to it and to the AI service.
