# Movie Scraper

## Overview
A Node.js web scraper that fetches HTML content from MovieBox website for movie searches.

## Project Structure
- `index.js` - Main scraper script using axios
- `web.html` - Output file containing scraped HTML content
- `package.json` - Node.js dependencies

## How it Works
The script uses axios to make HTTP GET requests to MovieBox's search page and saves the resulting HTML to a file.

## Dependencies
- axios - HTTP client for making requests
- fs - Node.js built-in file system module

## Running the Script
Run the workflow "Movie Scraper" or execute:
```bash
node index.js
```

## Recent Changes
- November 26, 2025: Initial setup with axios web scraper for MovieBox
