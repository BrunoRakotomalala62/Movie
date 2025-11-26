const axios = require('axios');
const fs = require('fs');

// URLs du site à scraper
const url = 'https://moviebox.ph/fr/web/searchResult?keyword=cyborg';
const url2 = 'https://moviebox.ph/fr/detail/cyborg-version-francaise-0kqkmSkvNY?id=823034213808097216&scene=&page_from=search_detail&type=/movie/detail';

// Fonction asynchrone pour récupérer et sauvegarder le HTML
async function scrapeWebsite() {
  try {
    // Envoyer une requête GET à la première URL
    console.log('Récupération du contenu HTML (web.html)...');
    const response = await axios.get(url);
    
    // Récupérer le contenu HTML
    const htmlContent = response.data;
    
    // Enregistrer le contenu dans un fichier
    console.log('Enregistrement du HTML dans web.html...');
    fs.writeFileSync('web.html', htmlContent);
    
    console.log('Le contenu HTML a été enregistré avec succès dans web.html');

    // Envoyer une requête GET à la deuxième URL
    console.log('Récupération du contenu HTML (web2.html)...');
    const response2 = await axios.get(url2);
    
    // Récupérer le contenu HTML
    const htmlContent2 = response2.data;
    
    // Enregistrer le contenu dans un fichier
    console.log('Enregistrement du HTML dans web2.html...');
    fs.writeFileSync('web2.html', htmlContent2);
    
    console.log('Le contenu HTML a été enregistré avec succès dans web2.html');
  } catch (error) {
    console.error('Une erreur est survenue:', error.message);
  }
}

// Exécuter la fonction
scrapeWebsite();
