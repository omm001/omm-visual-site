# Omm Prakash Sahoo

[View the portfolio](https://omm001.github.io/omm-visual-site/)

A static graphic design portfolio built with HTML, CSS and JavaScript. All artwork, fonts and scripts are included. Visitors can browse the site without signing in.

## Updating the site

The Publish portfolio workflow builds the site from main. Published content and uploaded images are public in Git history. Never commit credentials.

For direct edits, open [content/portfolio.json](content/portfolio.json) and use the pencil to edit the relevant description or price. To add an image, upload a WebP file to [public/art](public/art), set the image path to a value such as `/art/supra.webp`, and add the image width, height and description. Commit to main to rebuild GitHub Pages.

The next new edition replaces the content snapshot. For long-term GitHub-only editing, disable the scheduled import. Keep credentials and unpublished work out of this repository.

## Development

Use Node.js 24. Run `npm test` and `npm run build`. The generated `site/` directory contains the entire visitor website. No packages, database or application server are needed at runtime.

The map and font licenses are in their respective asset directories.
