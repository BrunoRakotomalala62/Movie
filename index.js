const axios = require('axios');
const cheerio = require('cheerio');
const express = require('express');

const app = express();
const PORT = 5000;

function parseNuxtData(html) {
  const match = html.match(/__NUXT_DATA__">\[([\s\S]*?)\]<\/script>/);
  if (!match) return null;
  
  try {
    const jsonStr = '[' + match[1] + ']';
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error('Erreur parsing NUXT:', e.message);
    return null;
  }
}

function resolveValue(nuxtData, value) {
  if (typeof value === 'number' && nuxtData[value] !== undefined) {
    return resolveValue(nuxtData, nuxtData[value]);
  }
  if (typeof value === 'object' && value !== null) {
    const resolved = {};
    for (const key in value) {
      resolved[key] = resolveValue(nuxtData, value[key]);
    }
    return resolved;
  }
  return value;
}

function extractMoviesFromNuxtData(nuxtData) {
  if (!nuxtData || !Array.isArray(nuxtData)) return [];
  
  const movies = [];
  
  for (let i = 0; i < nuxtData.length; i++) {
    const item = nuxtData[i];
    if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
      if (item.title !== undefined && item.cover !== undefined && item.detailPath !== undefined && item.subjectId !== undefined) {
        const title = resolveValue(nuxtData, item.title);
        const coverData = resolveValue(nuxtData, item.cover);
        const detailPath = resolveValue(nuxtData, item.detailPath);
        const rating = resolveValue(nuxtData, item.imdbRatingValue);
        const releaseDate = resolveValue(nuxtData, item.releaseDate);
        const genre = resolveValue(nuxtData, item.genre);
        const subjectId = resolveValue(nuxtData, item.subjectId);
        
        if (typeof title === 'string' && title.length > 0) {
          const coverUrl = typeof coverData === 'object' && coverData?.url ? coverData.url : null;
          
          let year = null;
          if (releaseDate && typeof releaseDate === 'string') {
            year = releaseDate.split('-')[0];
          }
          
          movies.push({
            title: title,
            image: coverUrl,
            detailPath: detailPath,
            rating: rating || null,
            year: year,
            genre: genre || null,
            subjectId: subjectId || null
          });
        }
      }
    }
  }
  
  return movies;
}

function extractMp4FromHtml(html) {
  const mp4Matches = html.match(/https:\/\/macdn\.aoneroom\.com\/[^"'\s]+\.mp4/g);
  if (mp4Matches && mp4Matches.length > 0) {
    return mp4Matches[0];
  }
  return null;
}

async function searchMovies(keyword) {
  const searchUrl = `https://moviebox.ph/fr/web/searchResult?keyword=${encodeURIComponent(keyword)}`;
  
  console.log(`Recherche de: ${keyword}`);
  console.log(`URL: ${searchUrl}`);
  
  const response = await axios.get(searchUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7'
    }
  });
  
  const nuxtData = parseNuxtData(response.data);
  if (!nuxtData) {
    console.log('Impossible de parser les données NUXT');
    return [];
  }
  
  const movies = extractMoviesFromNuxtData(nuxtData);
  console.log(`${movies.length} films trouvés`);
  
  return movies;
}

async function getMovieDetails(detailPath, subjectId) {
  const detailUrl = `https://moviebox.ph/fr/detail/${detailPath}?id=${subjectId}&scene=&page_from=search_detail&type=/movie/detail`;
  
  console.log(`Récupération des détails: ${detailUrl}`);
  
  try {
    const response = await axios.get(detailUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7'
      }
    });
    
    const mp4Url = extractMp4FromHtml(response.data);
    return { mp4Url };
  } catch (error) {
    console.error(`Erreur lors de la récupération des détails: ${error.message}`);
    return { mp4Url: null };
  }
}

app.get('/recherche', async (req, res) => {
  const keyword = req.query.video;
  const baseUrl = `https://${req.get('host')}`;
  
  if (!keyword) {
    return res.status(400).json({
      error: 'Le paramètre "video" est requis',
      exemple: '/recherche?video=cyborg'
    });
  }
  
  try {
    const movies = await searchMovies(keyword);
    
    if (movies.length === 0) {
      return res.json({
        keyword,
        count: 0,
        results: [],
        message: 'Aucun résultat trouvé'
      });
    }
    
    const resultsWithMp4 = await Promise.all(
      movies.map(async (movie) => {
        if (movie.detailPath && movie.subjectId) {
          const details = await getMovieDetails(movie.detailPath, movie.subjectId);
          const mp4Url = details.mp4Url;
          
          const videoBase64 = mp4Url ? Buffer.from(mp4Url).toString('base64') : null;
          
          return {
            title: movie.title,
            image: movie.image,
            mp4Url: mp4Url,
            downloadUrl: mp4Url ? {
              '360p': `${baseUrl}/download?video=${videoBase64}&qualite=360p`,
              '480p': `${baseUrl}/download?video=${videoBase64}&qualite=480p`,
              '720p': `${baseUrl}/download?video=${videoBase64}&qualite=720p`,
              '1080p': `${baseUrl}/download?video=${videoBase64}&qualite=1080p`
            } : null,
            rating: movie.rating,
            year: movie.year,
            genre: movie.genre
          };
        }
        return {
          title: movie.title,
          image: movie.image,
          mp4Url: null,
          downloadUrl: null,
          rating: movie.rating,
          year: movie.year,
          genre: movie.genre
        };
      })
    );
    
    res.json({
      keyword,
      count: resultsWithMp4.length,
      results: resultsWithMp4
    });
    
  } catch (error) {
    console.error('Erreur:', error.message);
    res.status(500).json({
      error: 'Une erreur est survenue lors de la recherche',
      message: error.message
    });
  }
});

app.get('/download', async (req, res) => {
  const videoUrlBase64 = req.query.video;
  const qualite = req.query.qualite || '360p';
  
  if (!videoUrlBase64) {
    return res.status(400).json({
      error: 'Le paramètre "video" est requis',
      exemple: '/download?video=URL_VIDEO_BASE64&qualite=360p',
      qualites_disponibles: ['360p', '480p', '720p', '1080p']
    });
  }
  
  try {
    const videoUrl = Buffer.from(videoUrlBase64, 'base64').toString('utf-8');
    let finalUrl = videoUrl;
    
    const qualityMap = {
      '360p': '-sd',
      '480p': '-sd',
      '720p': '-hd',
      '1080p': '-fhd'
    };
    
    const qualitySuffix = qualityMap[qualite] || '-sd';
    
    if (videoUrl.includes('-sd.mp4')) {
      finalUrl = videoUrl.replace('-sd.mp4', `${qualitySuffix}.mp4`);
    } else if (videoUrl.includes('-hd.mp4')) {
      finalUrl = videoUrl.replace('-hd.mp4', `${qualitySuffix}.mp4`);
    } else if (videoUrl.includes('-fhd.mp4')) {
      finalUrl = videoUrl.replace('-fhd.mp4', `${qualitySuffix}.mp4`);
    }
    
    console.log(`Téléchargement: ${finalUrl} (qualité: ${qualite})`);
    
    const filename = `video_${Date.now()}_${qualite}.mp4`;
    
    const response = await axios({
      method: 'GET',
      url: finalUrl,
      responseType: 'stream',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Referer': 'https://moviebox.ph/'
      }
    });
    
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    if (response.headers['content-length']) {
      res.setHeader('Content-Length', response.headers['content-length']);
    }
    
    response.data.pipe(res);
    
  } catch (error) {
    console.error('Erreur téléchargement:', error.message);
    res.status(500).json({
      error: 'Erreur lors du téléchargement',
      message: error.message
    });
  }
});

app.get('/', (req, res) => {
  const baseUrl = `https://${req.get('host')}`;
  
  res.json({
    message: 'API Movie Scraper',
    endpoints: {
      recherche: {
        url: `${baseUrl}/recherche?video=<keyword>`,
        description: 'Rechercher des films par mot-clé',
        exemple: `${baseUrl}/recherche?video=cyborg`
      },
      download: {
        url: `${baseUrl}/download?video=<URL_VIDEO>&qualite=<QUALITE>`,
        description: 'Télécharger une vidéo MP4',
        qualites: ['360p', '480p', '720p', '1080p'],
        exemple: `${baseUrl}/download?video=https://macdn.aoneroom.com/...mp4&qualite=720p`
      }
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur démarré sur http://0.0.0.0:${PORT}`);
  console.log(`Endpoint: GET /recherche?video=<keyword>`);
});
