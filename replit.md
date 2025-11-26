# Movie Scraper API

## Overview
API Node.js qui scrape MovieBox pour rechercher des films et récupérer les URLs des vidéos MP4.

## Endpoint

### GET /recherche?video=<keyword>

Recherche des films par mot-clé et retourne :
- Titre du film
- URL de l'image (poster)
- URL de la vidéo MP4
- Note IMDB
- Année de sortie
- Genre

**Exemple de requête :**
```
GET /recherche?video=cyborg
```

**Exemple de réponse :**
```json
{
  "keyword": "cyborg",
  "count": 10,
  "results": [
    {
      "title": "Cyborg",
      "image": "https://pbcdnw.aoneroom.com/image/.../xxx.jpg",
      "mp4Url": "https://macdn.aoneroom.com/media/.../xxx.mp4",
      "rating": "5.0",
      "year": "1989",
      "genre": "Action,Science-Fiction,Thriller"
    }
  ]
}
```

## Technologies
- Node.js
- Express.js
- Axios (requêtes HTTP)
- Cheerio (parsing HTML)

## Structure
- `index.js` - Serveur Express avec l'API de scraping
- `package.json` - Dépendances Node.js

## Démarrage
```bash
node index.js
```

Le serveur démarre sur le port 5000.

## Recent Changes
- November 26, 2025: Création de l'API avec route GET /recherche
