# Omm Prakash Sahoo

[View the portfolio](https://omm001.github.io/omm-visual-site/)

A static graphic design portfolio built with HTML, CSS and JavaScript. All artwork, fonts and scripts are included. Visitors can browse the site without signing in.

## Updating the site

The Publish portfolio workflow builds the site from main. Published content and uploaded images are public in Git history. Never commit credentials.

For direct edits, open [content/portfolio.json](content/portfolio.json) and use the pencil to edit the relevant description or price. To add an image, upload a WebP file to [public/art](public/art), set the image path to a value such as `/art/supra.webp`, and add the image width, height and description. Commit to main to rebuild GitHub Pages.

The workflow deploys only after validation and browser checks pass. If a build fails, check the Actions log. The previous deployment stays live. Keep unpublished work and credentials out of this repository.

## Development

Use Node.js 24 and run `npm ci --ignore-scripts`, `npm test`, `npm run build` and `npm run test:browser`. Browser checks use a local Chrome or Chromium executable. Set `CHROME_PATH` for a custom installation. These tests simulate GitHub responses and use no live credentials. The generated `site/` directory runs on GitHub Pages without a separate server.

The map and font licenses are in their respective asset directories.
